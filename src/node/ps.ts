import { type ChildProcess, exec } from 'node:child_process';
import { color } from 'console-log-colors';
import { execFilePromisfy, execPromisfy, execSync } from './exec';
import { getLogger } from './get-logger';

export interface ProcessItem {
  name: string;
  cmd: string;
  pid: number;
  ppid: number;
  /** cpu 使用率 */
  load: number;
  /** 内存占用 */
  mem: number;
  children?: ProcessItem[];
}

function findName(cmd: string, formatName?: (cmd: string) => string): string {
  if (typeof formatName === 'function') {
    const cname = formatName(cmd);
    if (cname) return cname;
  }
  const SHARED_PROCESS_HINT = /-window-kind=shared-process/;
  const ISSUE_REPORTER_HINT = /-window-kind=issue-reporter/;
  const PROCESS_EXPLORER_HINT = /-window-kind=process-explorer/;
  const UTILITY_NETWORK_HINT = /--utility-sub-type=network/;
  const WINDOWS_CRASH_REPORTER = /--crashes-directory/;
  const WINDOWS_PTY = /\\pipe\\winpty-control/;
  const WINDOWS_CONSOLE_HOST = /conhost\.exe/;
  const TYPE = /--type=([A-Za-z-]+)/;

  // find windows crash reporter
  if (WINDOWS_CRASH_REPORTER.test(cmd)) {
    return 'electron-crash-reporter';
  }

  // find windows pty process
  if (WINDOWS_PTY.test(cmd)) {
    return 'winpty-process';
  }

  //find windows console host process
  if (WINDOWS_CONSOLE_HOST.test(cmd)) {
    return 'console-window-host (Windows internal process)';
  }

  let matches = TYPE.exec(cmd);
  if (matches && matches.length === 2) {
    if (matches[1] === 'renderer') {
      if (SHARED_PROCESS_HINT.test(cmd)) {
        return 'shared-process';
      }

      if (ISSUE_REPORTER_HINT.test(cmd)) {
        return 'issue-reporter';
      }

      if (PROCESS_EXPLORER_HINT.test(cmd)) {
        return 'process-explorer';
      }

      return `window`;
    } else if (matches[1] === 'utility') {
      if (UTILITY_NETWORK_HINT.test(cmd)) {
        return 'utility-network-service';
      }
    }
    return matches[1];
  }

  // find all xxxx.js
  const JS = /[A-Za-z-]+\.js/g;
  let result = '';
  do {
    matches = JS.exec(cmd);
    if (matches) {
      result += matches[0] + ' ';
    }
  } while (matches);

  if (result) {
    if (!cmd.includes('node ') && !cmd.includes('node.exe')) {
      return `electron_node ${result}`;
    }
  }
  return cmd;
}

function cleanUNCPrefix(value: string): string {
  if (value.indexOf('\\\\?\\') === 0) {
    return value.slice(4);
  }
  if (value.indexOf('\\??\\') === 0) {
    return value.slice(4);
  }
  if (value.indexOf('"\\\\?\\') === 0) {
    return '"' + value.slice(5);
  }
  if (value.indexOf('"\\??\\') === 0) {
    return '"' + value.slice(5);
  }

  return value;
}

function buildProcessTree(items: ProcessItem[], rootPid: number): ProcessItem | undefined {
  const map = new Map<number, ProcessItem>();
  for (const item of items) map.set(item.pid, item);

  for (const item of items) {
    const parent = map.get(item.ppid);
    if (!parent || parent === item) continue;
    if (!parent.children) parent.children = [];
    parent.children.push(item);
  }

  for (const item of map.values()) {
    if (item.children) item.children.sort((a, b) => a.pid - b.pid);
  }
  return map.get(rootPid);
}

interface Win32ProcessInfo {
  ProcessId: number;
  ParentProcessId: number;
  Name?: string | null;
  CommandLine?: string | null;
  WorkingSetSize?: number | null;
  Load?: number | null;
}

/** 通过 PowerShell 获取 Windows 进程列表（含命令行、内存与平均 CPU 使用率） */
const WINDOWS_PS_SCRIPT = [
  '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8;',
  '$now = Get-Date;',
  '@(Get-CimInstance Win32_Process | ForEach-Object {',
  '  $elapsed = if ($_.CreationDate) { ($now - $_.CreationDate).TotalSeconds } else { 0 };',
  '  $load = if ($elapsed -gt 0) { [math]::Round((($_.KernelModeTime + $_.UserModeTime) / 10000000) / $elapsed * 100, 2) } else { 0 };',
  '  [PSCustomObject]@{',
  '    ProcessId = $_.ProcessId;',
  '    ParentProcessId = $_.ParentProcessId;',
  '    Name = $_.Name;',
  '    CommandLine = $_.CommandLine;',
  '    WorkingSetSize = $_.WorkingSetSize;',
  '    Load = $load',
  '  }',
  '}) | ConvertTo-Json -Compress',
].join('\n');

function getWindowsProcessList(formatName?: (cmd: string) => string): Promise<ProcessItem[]> {
  return execFilePromisfy('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', WINDOWS_PS_SCRIPT], false).then(
    ({ error, stdout, stderr, code }) => {
      if (error || code !== 0) throw error || new Error(`powershell Get-CimInstance failed: ${stderr || code}`);
      if (!stdout.trim()) return [];
      const parsed = JSON.parse(stdout.trim()) as Win32ProcessInfo | Win32ProcessInfo[];
      const list = Array.isArray(parsed) ? parsed : [parsed];
      return list.map(p => {
        const cmd = cleanUNCPrefix(p.CommandLine || p.Name || '');
        return {
          name: findName(cmd, formatName),
          cmd,
          pid: Number(p.ProcessId),
          ppid: Number(p.ParentProcessId),
          load: Number(p.Load) || 0,
          mem: Number(p.WorkingSetSize) || 0,
        };
      });
    }
  );
}

export function listProcesses(rootPid: number, formatName?: (cmd: string) => string): Promise<ProcessItem> {
  return new Promise((resolve, reject) => {
    const finish = (items: ProcessItem[]) => {
      const rootItem = buildProcessTree(items, rootPid);
      return rootItem ? resolve(rootItem) : reject(new Error(`Root process ${rootPid} not found`));
    };

    if (process.platform === 'win32') {
      getWindowsProcessList(formatName).then(finish, reject);
    } else {
      // OS X & Linux
      exec('which ps', {}, (err, stdout, stderr) => {
        if (err || stderr) {
          return reject(err || new Error(stderr.toString()));
        }
        const ps = stdout.toString().trim();
        const args = '-ax -o pid=,ppid=,pcpu=,pmem=,command=';

        // Set numeric locale to ensure '.' is used as the decimal separator
        exec(`${ps} ${args}`, { maxBuffer: 1000 * 1024, env: { LC_NUMERIC: 'en_US.UTF-8' } }, (err, stdout, stderr) => {
          // Silently ignoring the screen size is bogus error. See https://github.com/microsoft/vscode/issues/98590
          if (err || (stderr && !stderr.includes('screen size is bogus'))) {
            return reject(err || new Error(stderr.toString()));
          }
          finish(parsePsOutput(stdout, formatName));
        });
      });
    }
  });
}

function parsePsOutput(stdout: string, formatName?: (cmd: string) => string): ProcessItem[] {
  const PID_CMD = /^\s*(\d+)\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(.+)$/;
  const lines = stdout.toString().split('\n');
  const items: ProcessItem[] = [];
  for (const line of lines) {
    const matches = PID_CMD.exec(line.trim());
    if (matches && matches.length === 6) {
      const cmd = matches[5];
      items.push({
        pid: Number.parseInt(matches[1], 10),
        ppid: Number.parseInt(matches[2], 10),
        load: Number.parseFloat(matches[3]),
        mem: Number.parseFloat(matches[4]),
        cmd,
        name: findName(cmd, formatName),
      });
    }
  }
  return items;
}

/** 按进程实例或程序进程名称杀死进程 */
export async function tryKillProcess(params: { proc?: ChildProcess; name?: string }) {
  const logger = getLogger();

  try {
    if (params.proc) {
      logger.log(`try kill by pid: ${params.proc.pid}`);
      params.proc.removeAllListeners();
      if (params.proc.pid) process.kill(params.proc.pid);
      if (!params.proc.killed) params.proc.kill('SIGKILL');
    }

    if (params.name) {
      const name = params.name;
      logger.log(`kill by program name: ${color.green(name)}`);

      // validate name: allow alnum, ., -, _, optional .exe suffix
      if (!/^[A-Za-z0-9_.-]+(?:\.exe)?$/.test(name)) {
        logger.warn(`[tryKillProcess] rejected unsafe name: ${name}`);
        return;
      }

      if (process.platform === 'win32') {
        const taskList = execSync('tasklist').stdout;
        if (taskList.includes(name)) await execFilePromisfy('taskkill', ['/F', '/T', '/IM', name], true);
      } else {
        const simpleName = name.replace(/\.exe$/i, '');
        // prefer pgrep -f if available
        const pgrep = await execFilePromisfy('pgrep', ['-f', simpleName], true);
        let pidList: string[] = [];
        if (!pgrep.error && pgrep.stdout) {
          pidList = pgrep.stdout
            .split('\n')
            .map(d => String(d).trim())
            .filter(Boolean);
        } else {
          // fallback: get ps -ef and filter safely in JS
          const psOut = execPromisfy('ps -ef', true);
          const stdout = (await psOut).stdout;
          pidList = stdout
            .split('\n')
            .map(l => l.trim())
            .filter(Boolean)
            .filter(l => l.includes(simpleName))
            .map(l => {
              const m = /^\s*(\d+)\s+/.exec(l);
              return m ? m[1] : '';
            })
            .filter(Boolean);
        }

        if (pidList.length > 0) {
          const killTaskList = pidList.map(pid => execFilePromisfy('kill', ['-9', pid], true));
          await Promise.all(killTaskList);
        }
      }
    }
  } catch (error) {
    logger.error('[tryKillProcess][error]\n', error);
  }
}

// if (module === require.main) listProcesses(process.ppid).then(d => console.log(JSON.stringify(d, null, 2)));
