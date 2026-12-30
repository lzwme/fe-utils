import { exec } from 'node:child_process';
import type { MockedFunction } from 'vitest';
import { execFilePromisfy, execSync } from './exec';
import { listProcesses, tryKillProcess } from './ps';

vi.mock('node:child_process', async importOriginal => {
  const actual = await importOriginal<typeof import('node:child_process')>();
  return { ...actual, exec: vi.fn() };
});
vi.mock('./exec');

const originalPlatform = Object.getOwnPropertyDescriptor(process, 'platform');

describe('node/ps', () => {
  afterEach(() => {
    if (originalPlatform) Object.defineProperty(process, 'platform', originalPlatform);
    vi.resetAllMocks();
  });

  it('parses Windows process list via PowerShell', async () => {
    Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
    const ef = execFilePromisfy as MockedFunction<any>;
    ef.mockResolvedValue({
      error: null,
      code: 0,
      stderr: '',
      stdout: JSON.stringify([
        {
          ProcessId: 10,
          ParentProcessId: 1,
          Name: 'node.exe',
          CommandLine: '"\\\\?\\C:\\app\\node.exe" app.js',
          WorkingSetSize: 1024,
          Load: 3.5,
        },
        { ProcessId: 11, ParentProcessId: 10, Name: 'child.exe', CommandLine: 'child.exe --type=renderer', WorkingSetSize: 512, Load: 1.2 },
      ]),
    });

    const root = await listProcesses(10);
    expect(root.pid).toBe(10);
    expect(root.cmd).toBe('"C:\\app\\node.exe" app.js');
    expect(root.load).toBe(3.5);
    expect(root.mem).toBe(1024);
    expect(root.children?.map(c => c.pid)).toEqual([11]);
    expect(root.children?.[0].name).toBe('window');
  });

  it('builds process tree from ps output on unix', async () => {
    Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });
    const e = exec as MockedFunction<any>;
    e.mockImplementation((cmd: string, _opts: any, cb: any) => {
      if (cmd === 'which ps') return cb(null, '/bin/ps\n', '');
      return cb(null, ' 10  1  0.5  1.0 /usr/bin/node app.js\n 11 10  0.2  0.5 node child.js\n', '');
    });

    const root = await listProcesses(10);
    expect(root.pid).toBe(10);
    expect(root.children?.map(c => c.pid)).toEqual([11]);
  });

  it('rejects unsafe name', async () => {
    const ef = execFilePromisfy as MockedFunction<typeof execFilePromisfy>;

    await tryKillProcess({ name: 'bad;rm -rf /' });

    expect(ef).not.toHaveBeenCalled();
  });

  it('uses pgrep and kill on unix', async () => {
    if (process.platform === 'win32') return; // skip on windows
    const ef = execFilePromisfy as MockedFunction<any>;
    ef.mockImplementation(async (cmd: string) => {
      if (cmd === 'pgrep') return { error: null, stdout: '123\n', stderr: '', code: 0 };
      return { error: null, stdout: '', stderr: '', code: 0 };
    });

    await tryKillProcess({ name: 'safe-name.exe' });

    expect(ef).toHaveBeenCalled();
    expect(ef.mock.calls[0][0]).toBe('pgrep');
    expect(ef.mock.calls[0][1]).toEqual(['-f', 'safe-name']);
    // a subsequent call to kill should be made
    expect(ef.mock.calls.some((c: any) => c[0] === 'kill')).toBe(true);
  });

  it('uses taskkill on windows', async () => {
    if (process.platform !== 'win32') return; // skip on non-windows
    const es = execSync as MockedFunction<any>;
    es.mockReturnValue({ stdout: 'notepad.exe' });
    const ef = execFilePromisfy as MockedFunction<any>;
    ef.mockResolvedValue({ error: null, stdout: '', stderr: '', code: 0 });

    await tryKillProcess({ name: 'notepad.exe' });

    expect(es).toHaveBeenCalledWith('tasklist');
    expect(ef).toHaveBeenCalledWith('taskkill', ['/F', '/T', '/IM', 'notepad.exe'], true);
  });
});
