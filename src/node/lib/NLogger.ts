/*
 * @Author: lzw
 * @Date: 2022-04-08 10:30:02
 * @LastEditors: renxia
 * @LastEditTime: 2025-11-01 22:44:11
 * @Description:
 */

import type { WriteStream } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { clearScreenDown, cursorTo } from 'node:readline';
import { color } from 'console-log-colors';
import { Logger, type LoggerOptions } from '../../common/lib/Logger';
import { fs } from '../fs-system';

/** 用于 Node.js 中的 logger 模块 */
export class NLogger extends Logger {
  private logDate = '';
  private logFsStream: WriteStream | null = null;
  public static map: { [tag: string]: NLogger } = {};

  constructor(tag: string, options: LoggerOptions = {}) {
    if (!options.color) options.color = color;
    super(tag, options);
  }
  private closeStream(immediately = false) {
    const stream = this.logFsStream;
    this.logFsStream = null;
    if (stream) {
      if (immediately) stream.destroy();
      else stream.close();
    }
  }
  public override setLogDir(logDir: string) {
    if (!logDir || !fs?.createWriteStream) {
      this.closeStream();
      this.logDir = '';
      this.logPath = '';
      this.logDate = '';
      return;
    }

    let logPath = logDir;

    if (logDir.endsWith('.log')) {
      logDir = dirname(logDir);
    } else {
      const curTime = new Date().toISOString().slice(0, 10).replace(/\D/g, '');
      logPath = resolve(logDir, `${this.tag.replace(/[^\dA-Za-z]/g, '')}_${curTime}.log`);
      this.logDate = curTime;
    }

    if (logPath === this.logPath) return;

    this.closeStream();

    this.logDir = logDir;
    this.logPath = logPath;

    try {
      if (this.logPath && !fs.existsSync(logPath)) this.cleanup(this.options.validityDays);
    } catch (error) {
      this.log((error as Error).message);
    }
  }
  /** 历史日志清理 */
  cleanup(validityDays?: number, logDir?: string): number {
    let count = 0;
    if (!logDir && this.options.logDir) logDir = this.options.logDir;
    if (logDir && logDir.endsWith('.log')) logDir = dirname(logDir);
    if (validityDays == null) validityDays = 7;
    if (validityDays < 1 || !logDir || !fs.existsSync(logDir)) return count;

    const shelfLifeMs = validityDays * 86_400_000; // 24 * 60 * 60 * 1000;
    const now = Date.now();
    const cleanDir = (dir: string) => {
      const list = fs.readdirSync(dir);

      for (let filepath of list) {
        filepath = resolve(dir, filepath);
        const stats = fs.statSync(filepath);
        if (stats.isDirectory()) cleanDir(filepath);
        else if (filepath.endsWith('.log') && stats.isFile() && now > stats.mtimeMs + shelfLifeMs) {
          fs.unlinkSync(filepath);
          count++;
        }
      }
    };
    try {
      cleanDir(logDir);
    } catch (error) {
      console.warn('[NLogger] cleanup log failed:', (error as Error).message);
    }

    if (count > 0) this.info(`log cleanup:`, count);

    return count;
  }
  /**
   * 写入到日志文件
   * @todo 增加分包支持
   */
  protected override writeToFile(msg: string) {
    if (!this.logPath) return;
    // 检测日志文件路径是否需要更新
    if (this.logDate && this.logDate !== new Date().toISOString().slice(0, 10).replace(/\D/g, '')) {
      this.setLogDir(this.logDir);
      if (!this.logPath) return;
    }

    const logPath = this.logPath;
    try {
      if (!this.logFsStream || this.logFsStream.destroyed) {
        if (!fs.existsSync(this.logDir)) fs.mkdirSync(this.logDir, { recursive: true });
        const stream = fs.createWriteStream(logPath, { encoding: 'utf8', flags: 'a' });
        stream.on('error', error => {
          if (this.logFsStream === stream) this.logFsStream = null;
          stream.destroy();
          if (this.logPath === logPath) this.logPath = '';
          console.warn('[NLogger] write log file failed:', error.message);
        });
        this.logFsStream = stream;
      }
      this.logFsStream.write(msg.replace(/\u001B\[\d+m/g, ''), 'utf8');
    } catch (error) {
      this.closeStream(true);
      this.logPath = '';
      console.warn('[NLogger] write log file failed:', (error as Error).message);
    }
  }
  public logInline(msg: string, start = 0) {
    cursorTo(process.stdout as never, start);
    clearScreenDown(process.stdout as never);
    process.stdout.write(msg, 'utf8');
  }
  public static getLogger(tag?: string, options?: LoggerOptions): NLogger {
    if (!tag) tag = '[general]';
    if (!NLogger.map[tag]) NLogger.map[tag] = new NLogger(tag, options);
    else if (options) NLogger.map[tag].updateOptions(options);
    return NLogger.map[tag];
  }
}
