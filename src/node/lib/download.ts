import type { ClientRequest, IncomingMessage, OutgoingHttpHeaders } from 'node:http';
import type { RequestOptions } from 'node:https';
import { cpus, tmpdir } from 'node:os';
import { basename, dirname, resolve } from 'node:path';
import { concurrency } from '../../common/async';
import type { AnyObject } from '../../types';
import { md5 } from '../crypto';
import { fs } from '../fs-system';
import { NLogger } from './NLogger';
import { Request } from './request';

/** 解析 content-disposition 中的文件名，优先 filename*（RFC 5987），再回退 filename= */
function parseContentDispositionFilename(disposition?: string | string[]): string | undefined {
  const value = Array.isArray(disposition) ? disposition[0] : disposition;
  if (!value) return undefined;

  let raw: string | undefined;
  const star = /filename\*\s*=\s*(?:UTF-8''|utf-8'')?([^;]*)/i.exec(value);
  if (star?.[1]) {
    raw = star[1];
  } else {
    const plain = /filename\s*=\s*([^;]*)/i.exec(value);
    raw = plain?.[1];
  }

  if (!raw) return undefined;

  const name = raw.trim().replace(/^['"]|['"]$/g, '');
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

export interface DownloadOptions {
  url: string;
  /** 文件保存路径 */
  filepath?: string;
  params?: AnyObject;
  requestOptions?: RequestOptions;
  /** 用于主动中断下载的 AbortSignal。中断行为与 onProgress 返回 false 一致 */
  signal?: AbortSignal;
  /** 文件已存在时是否仍强制继续下载。默认 flase */
  force?: boolean;
  /** 大文件分段下载时，分段的大小。单位 kB，应不小于 10 */
  segmentSize?: number;
  /** 大文件分段下载时，并行任务数。默认为 cpu 核数 */
  paralelism?: number;
  /** 下载进度回调。若返回 false 则取消下载 */
  onProgress?:
    | boolean
    | ((info: {
        size: number;
        downloaded: number;
        percent: number;
        /** bytes/s */
        speed: number;
        errmsg: string;
      }) => void | boolean);
}

export interface DownloadResult {
  /** 文件总大小 */
  size: number;
  /** 文件下载保存的路径 */
  filepath: string;
  /** 文件是否已存在（没有从网络下载） */
  isExist: boolean;
  /** 下载失败原因 */
  errmsg?: string;
}

/**
 * 文件下载。支持大文件并发分段下载
 *
 * @example
 * ```ts
 *  download({
 *    url: 'https://vscode.download.prss.microsoft.com/dbazure/download/stable/19e0f9e681ecb8e5c09d8784acaa601316ca4571/VSCodeUserSetup-x64-1.100.0.exe',
 *    onProgress(d) {
 *      NLogger.getLogger().logInline(`${d.size} ${d.downloaded} ${d.percent.toFixed(2)}% ${(d.speed / 1024 / 1024).toFixed(2)}MB/S`);
 *    },
 *  }).then(d => console.log(d));
 * ```
 */
export async function download(options: DownloadOptions): Promise<DownloadResult> {
  if (typeof options === 'string') options = { url: options };
  const request = new Request('', options.requestOptions?.headers as OutgoingHttpHeaders);
  const signal = options.signal;
  const result: DownloadResult = {
    filepath: resolve(options.filepath || basename(options.url.split('?')[0])),
    size: 0,
    isExist: false,
  };

  let isCanceled = false;
  const markCanceled = () => {
    if (isCanceled) return;
    isCanceled = true;
    if (!result.errmsg) result.errmsg = '用户取消下载';
  };
  if (signal) {
    if (signal.aborted) markCanceled();
    else signal.addEventListener('abort', markCanceled, { once: true });
  }

  try {
    if (isCanceled) return result;

    let head: { req: ClientRequest; res: IncomingMessage };
    try {
      head = await request.req(options.url, options.params, { ...options.requestOptions, method: 'HEAD', signal });
    } catch (error) {
      if (isCanceled) return result;
      throw error;
    }
    const { req, res } = head;
    const headStatus = res.statusCode ?? 0;
    res.destroy();

    if (isCanceled) {
      result.filepath = resolve(options.filepath || basename(req.path.split('?')[0]));
      return result;
    }

    // 非 2xx 响应不能当作成功下载，避免把错误页写入目标文件
    if (headStatus < 200 || headStatus > 299) {
      return {
        filepath: resolve(options.filepath || basename(req.path.split('?')[0])),
        size: Number(res.headers['content-length']) || 0,
        isExist: false,
        errmsg: `下载失败: HTTP ${headStatus}`,
      };
    }

    if (!options.filepath) {
      options.filepath = parseContentDispositionFilename(res.headers['content-disposition']) || basename(req.path.split('?')[0]);
    }

    const filepath = resolve(options.filepath);
    const segmentSize = Math.max(Number(options.segmentSize) || 512, 10) * 1024;
    const isSupportRange = !req.getHeader('range') && res.headers['accept-ranges'] === 'bytes';
    const startTime = Date.now();
    let contentLength = Number(res.headers['content-length']) || 0;
    let downloadedLen = 0;
    let cachedLen = 0;
    result.filepath = filepath;
    result.size = contentLength;
    const onProgress = (errmsg = '') => {
      if (options.onProgress) {
        if (typeof options.onProgress === 'boolean') {
          options.onProgress = d => {
            NLogger.getLogger().logInline(`${d.size} ${d.downloaded} ${d.percent.toFixed(2)}% ${(d.speed / 1024 / 1024).toFixed(2)}MB/S`);
          };
        }

        const r = options.onProgress({
          size: contentLength,
          downloaded: downloadedLen + cachedLen,
          percent: contentLength ? Number((100 * (downloadedLen + cachedLen)) / contentLength) : -1,
          speed: (1000 * downloadedLen) / (Date.now() - startTime),
          errmsg,
        });

        if (r === false) markCanceled();
      }
    };

    if (fs.existsSync(filepath)) {
      const stats = fs.statSync(filepath);

      if (!options.force && stats.isFile() && stats.size === contentLength) {
        result.isExist = true;
        return result;
      }
    }

    if (!fs.existsSync(dirname(filepath))) fs.mkdirSync(dirname(filepath), { recursive: true });

    if (isSupportRange && contentLength > segmentSize * 2) {
      const segments = Math.ceil(contentLength / segmentSize);
      const tasks: (() => Promise<typeof result>)[] = [];
      const tmpDir = resolve(tmpdir(), `fe-utils-tmp`);
      const segmentMd5 = md5(options.url + segmentSize);

      for (let i = 0; i < segments; i++) {
        const start = segmentSize * i;
        const end = i + 1 === segments ? contentLength : (i + 1) * segmentSize - 1;
        const option: DownloadOptions = {
          ...options,
          requestOptions: {
            ...options.requestOptions,
            headers: {
              ...options.requestOptions?.headers,
              range: `bytes=${start}-${end}`,
            },
          },
          filepath: resolve(tmpDir, `${segmentMd5}-${i}`),
          onProgress: false,
        };

        tasks.push(() => {
          if (isCanceled) return Promise.resolve(result);
          return download(option).then(d => {
            if (d.isExist) cachedLen += end - start + 1;
            else downloadedLen += end - start + 1;
            onProgress();
            return d;
          });
        });
      }

      const r = await concurrency(tasks, Number(options.paralelism) || cpus().length);
      if (isCanceled) return result;

      // 分段失败可能表现为 reject（d.error）或正常结束但 result.errmsg 非空（如连接提前关闭），两者都要视为失败
      const failItem = r.find(d => d.error || d.result?.errmsg);
      if (failItem) {
        const message = failItem.error instanceof Error ? failItem.error.message : failItem.result?.errmsg;
        result.errmsg = `分段下载失败: ${message || 'unknown error'}`;
        if (fs.existsSync(filepath)) fs.rmSync(filepath, { force: true });
        return result;
      }

      const tmpFiles = r.map(d => d.result.filepath);
      const writeStream = fs.createWriteStream(filepath);

      try {
        for (const fp of tmpFiles) {
          await new Promise((rs, rj) => {
            const readStream = fs.createReadStream(fp);
            readStream.pipe(writeStream, { end: false });
            readStream.on('end', () => {
              fs.rm(fp, err => err && console.error('[download]删除临时文件失败', err));
              rs(true);
            });
            readStream.on('error', error => rj(error));
          });
        }
        writeStream.end();
      } catch (error) {
        writeStream.destroy();
        if (fs.existsSync(filepath)) fs.rmSync(filepath, { force: true });
        throw error;
      }

      if (fs.existsSync(filepath)) result.size = fs.statSync(filepath).size;
    } else {
      let getRes: { req: ClientRequest; res: IncomingMessage };
      try {
        getRes = await request.req(options.url, options.params, { ...options.requestOptions, signal });
      } catch (error) {
        if (isCanceled) return result;
        throw error;
      }
      const { res } = getRes;

      // 实际 GET 的状态可能不同于 HEAD（例如鉴权后 403），写盘前必须再次校验
      const getStatus = res.statusCode ?? 0;
      if (isCanceled) {
        res.destroy();
        return result;
      }
      if (getStatus < 200 || getStatus > 299) {
        res.destroy();
        return {
          ...result,
          errmsg: `下载失败: HTTP ${getStatus}`,
        };
      }

      const chunks: Buffer[] = [];
      contentLength = Number(res.headers['content-length']) || 0;
      await new Promise<void>(rs => {
        let completed = false;
        res.on('data', (buf: Buffer) => {
          if (isCanceled) return;
          downloadedLen += buf.byteLength;
          chunks.push(buf);
          onProgress();
          if (isCanceled) {
            res.destroy();
            rs();
          }
        });
        res.on('end', () => {
          completed = true;
          rs();
        });
        res.on('error', error => {
          if (!isCanceled) {
            console.error('[download]下载失败', error);
            result.errmsg = error.message;
          }
          rs();
        });
        // close 在正常结束时也会触发；只有在「未正常结束」时才标记为不完整，避免写出截断文件
        res.on('close', () => {
          if (!completed && !result.errmsg && !isCanceled) result.errmsg = '连接提前关闭，下载不完整';
          rs();
        });
      });
      if (!result.errmsg && !isCanceled) fs.writeFileSync(filepath, Buffer.concat(chunks));
      result.size = downloadedLen;
    }

    return result;
  } finally {
    if (signal) signal.removeEventListener('abort', markCanceled);
  }
}
