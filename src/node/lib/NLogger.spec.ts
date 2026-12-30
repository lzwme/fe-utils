import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NLogger } from './NLogger';

describe('NLogger', () => {
  let baseDir: string;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    NLogger.map = {};
    baseDir = mkdtempSync(join(tmpdir(), 'nlogger-spec-'));
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => void 0);
  });

  afterEach(() => {
    warnSpy.mockRestore();
    rmSync(baseDir, { recursive: true, force: true });
  });

  it('does not write to file when logDir is empty', () => {
    const logger = new NLogger('empty-dir', { logDir: '' });
    logger.info('hello');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('can disable file logging dynamically via logDir=""', async () => {
    const logDir = join(baseDir, 'logs');
    const logger = new NLogger('dynamic-dir', { logDir });
    logger.info('first');

    const logPath = join(logDir, 'dynamicdir_' + new Date().toISOString().slice(0, 10).replace(/\D/g, '') + '.log');
    await vi.waitFor(() => expect(readFileSync(logPath, 'utf8')).toContain('first'));

    logger.updateOptions({ logDir: '' });
    logger.info('second');
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(readFileSync(logPath, 'utf8')).not.toContain('second');
  });

  it('does not crash when mkdirSync fails', () => {
    const blocker = join(baseDir, 'blocker');
    writeFileSync(blocker, 'x');

    const logger = new NLogger('mkdir-fail', { logDir: join(blocker, 'logs') });
    expect(() => logger.info('hello')).not.toThrow();
    logger.info('again');
    expect(warnSpy).toHaveBeenCalled();
  });

  it('does not crash when the write stream emits an error', async () => {
    const blocker = join(baseDir, 'blocker');
    writeFileSync(blocker, 'x');

    const logger = new NLogger('stream-fail', { logDir: blocker });
    expect(() => logger.info('hello')).not.toThrow();
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(() => logger.info('again')).not.toThrow();
    expect(warnSpy).toHaveBeenCalled();
  });

  it('isolates log streams between logger instances', async () => {
    const dirA = join(baseDir, 'a');
    const dirB = join(baseDir, 'b');
    const loggerA = new NLogger('instance-a', { logDir: dirA });
    const loggerB = new NLogger('instance-b', { logDir: dirB });
    loggerA.info('a1');
    loggerB.info('b1');

    const date = new Date().toISOString().slice(0, 10).replace(/\D/g, '');
    const pathA = join(dirA, `instancea_${date}.log`);
    const pathB = join(dirB, `instanceb_${date}.log`);
    await vi.waitFor(() => expect(readFileSync(pathA, 'utf8')).toContain('a1'));
    await vi.waitFor(() => expect(readFileSync(pathB, 'utf8')).toContain('b1'));

    loggerA.updateOptions({ logDir: '' });
    loggerB.info('b2');
    await vi.waitFor(() => expect(readFileSync(pathB, 'utf8')).toContain('b2'));
    expect(readFileSync(pathA, 'utf8')).not.toContain('b2');
  });

  it('writes normally to a valid directory', async () => {
    const logDir = join(baseDir, 'valid');
    mkdirSync(logDir, { recursive: true });
    const logger = new NLogger('valid-dir', { logDir });
    logger.info('normal');

    const logPath = join(logDir, 'validdir_' + new Date().toISOString().slice(0, 10).replace(/\D/g, '') + '.log');
    await vi.waitFor(() => expect(readFileSync(logPath, 'utf8')).toContain('normal'));
  });
});
