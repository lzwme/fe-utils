import http, { type IncomingHttpHeaders, type IncomingMessage, type OutgoingHttpHeaders } from 'node:http';
import https, { type RequestOptions } from 'node:https';
import { URL } from 'node:url';
import zlib from 'node:zlib';
import { ReqBase, type ReqConfig } from '../../common/lib/ReqFetch';
import { urlFormat } from '../../common/url';
import type { AnyObject } from '../../types';

const MAX_REDIRECT_COUNT = 10;

/**
 * 基于 Node.js `http`/`https` 的请求封装，提供统一的请求配置、自动重定向、响应解压与 JSON 解析能力。
 *
 * 可通过 `baseURL`、`cookie`、`headers`、`reqOptions` 设置默认请求参数；默认最多自动跟随 10 次重定向，
 * 跨主机重定向会移除 `cookie` 和 `authorization`。响应体为 `gzip`/`deflate` 时会自动解压，
 * 内容类型为 JSON 时会尝试解析为对象。
 *
 * @example
 * ```ts
 * import { Request } from '@lzwme/fe-utils';
 *
 * const request = new Request({ baseURL: 'https://example.com' });
 * const { data } = await request.get('/api/user', { id: 1 });
 * console.log(data);
 * ```
 */
export class Request extends ReqBase {
  /** 单例实例，由 `getInstance()` 延迟创建。 */
  static instance: Request;

  /**
   * 获取 `Request` 单例，避免重复创建相同配置的实例。
   *
   * @returns 共享的 `Request` 实例。
   */
  static getInstance() {
    if (!this.instance) this.instance = new Request();
    return this.instance;
  }

  /**
   * 创建请求实例。
   *
   * @param cookie Cookie 字符串，或包含 `baseURL`、`cookie`、`headers`、`reqOptions` 的请求配置。
   * @param headers 默认请求头；传入时覆盖配置中的 `headers`，并最终合并到实例默认请求头中。
   */
  constructor(cookie?: string | (Omit<ReqConfig, 'reqOptions'> & { reqOptions?: RequestOptions }), headers?: OutgoingHttpHeaders) {
    super(cookie, headers);
  }
  /**
   * 发起底层 HTTP/HTTPS 请求，返回原始 `ClientRequest` 与 `IncomingMessage`，不读取响应体。
   *
   * GET/HEAD 请求的参数会拼接进 URL；其他方法的参数会按 `content-type` 序列化为 JSON 或表单请求体。
   * `autoRedirect` 为 `true` 时自动跟随 30x 重定向，最多 10 次；跨主机重定向会移除凭据头。
   *
   * @param url 请求地址；相对路径需先通过构造函数配置 `baseURL`。
   * @param parameters 查询参数或请求体参数。
   * @param options Node.js `https.RequestOptions`，可设置 `method`、`headers`、`timeout` 等。
   * @param autoRedirect 是否自动跟随重定向。
   * @param _redirectCount 内部递归计数，调用方无需传入。
   * @returns 包含 `req` 和 `res` 的对象，可自行读取响应流。
   * @throws 请求出错、超时或重定向次数超过 10 次时抛出错误。
   *
   * @example
   * ```ts
   * const { res } = await request.req('https://example.com', {}, { method: 'HEAD' });
   * console.log(res.statusCode);
   * res.destroy();
   * ```
   */
  req(url: string | URL, parameters?: AnyObject, options: RequestOptions = {}, autoRedirect = true, _redirectCount = 0) {
    url = this.formatUrl(url);
    const method = String(options.method || 'GET').toUpperCase();
    // GET/HEAD 的参数需要拼进 URL，否则下载 HEAD 探测会丢失 query，导致探测到错误的资源
    if ((method === 'GET' || method === 'HEAD') && parameters) url = urlFormat(url.toString(), parameters);

    let postBody = '';
    const { protocol, port } = url;
    const headers = this.getHeaders(url, options.headers as OutgoingHttpHeaders);
    options = {
      ...(this.config.reqOptions as RequestOptions),
      ...options,
      hostname: url.hostname,
      port,
      path: url.pathname + url.search,
      headers,
    };

    if (parameters && method !== 'GET' && method !== 'HEAD') {
      postBody = String(headers!['content-type']).includes('application/json')
        ? JSON.stringify(parameters)
        : new URLSearchParams(parameters as Record<string, string>).toString();
      headers!['content-length'] = Buffer.byteLength(postBody).toString();
    }

    return new Promise<{ req: http.ClientRequest; res: IncomingMessage }>((resolve, reject) => {
      const h = protocol === 'http:' ? http : https;
      let timer: NodeJS.Timeout;
      const req: http.ClientRequest = h.request(options, res => {
        globalThis.clearTimeout(timer);
        if (autoRedirect && String(res.statusCode).startsWith('30') && res.headers['location']) {
          // 消费掉重定向响应体，释放连接
          res.resume();

          if (_redirectCount >= MAX_REDIRECT_COUNT) {
            req.destroy();
            reject(new Error(`重定向次数过多（超过 ${MAX_REDIRECT_COUNT} 次）`));
            return;
          }

          let rurl: URL;
          try {
            // 相对 Location 必须基于当前 URL 解析，响应头中的 host 并不可靠
            rurl = new URL(res.headers['location'], url);
          } catch (error) {
            req.destroy();
            reject(error);
            return;
          }

          const headers: OutgoingHttpHeaders = { ...(options.headers as OutgoingHttpHeaders) };
          // 仅当主机确实变化时才丢弃 host/origin，保留同主机重定向下用户显式设置的值
          if (headers.host && headers.host !== rurl.host) delete headers.host;
          if (headers.origin && headers.origin !== rurl.origin) delete headers.origin;
          // 跨主机重定向不能沿用上一次的凭据，避免 cookie/authorization 泄露给第三方主机
          if (rurl.host !== url.host) {
            headers.cookie = undefined;
            headers.authorization = undefined;
          }

          // Location 已是完整 URL，GET/HEAD 不再重复拼接 parameters
          const nextParams = method === 'GET' || method === 'HEAD' ? undefined : parameters;
          this.req(rurl, nextParams, { ...options, headers }, true, _redirectCount + 1).then(resolve, reject);
        } else resolve({ req, res });
      });

      req.on('error', error => {
        clearTimeout(timer);
        reject(error);
      });

      if (options.timeout) {
        timer = setTimeout(() => {
          req.destroy();
          reject(new Error('timeout', { cause: `timeout: ${options.timeout}` }));
        }, options.timeout);
      }

      if (postBody) req.write(postBody);
      req.end();
    });
  }
  /**
   * 发起请求，并读取、解压响应体。
   *
   * 响应体为 `gzip`/`deflate` 时会自动解压；当请求或响应的 `content-type` 包含 `json` 时，
   * 会尝试将文本解析为对象，解析失败时保留原始字符串并输出警告。
   *
   * @typeParam T 响应体解析后的数据类型。
   * @param method HTTP 请求方法。
   * @param url 请求地址；相对路径需先通过构造函数配置 `baseURL`。
   * @param parameters 查询参数或请求体参数。
   * @param options Node.js `https.RequestOptions`，可设置 `headers`、`timeout` 等。
   * @param autoRedirect 是否自动跟随重定向。
   * @returns 包含解析后的 `data`、原始 `buffer`、响应头 `headers` 和 `response` 的对象。
   *
   * @example
   * ```ts
   * const { data } = await request.request<{ name: string }>('GET', 'https://example.com/api/user');
   * console.log(data.name);
   * ```
   */
  async request<T = AnyObject>(method: string, url: string | URL, parameters?: AnyObject, options?: RequestOptions, autoRedirect = true) {
    const { res: response, req } = await this.req(url, parameters, { ...options, method }, autoRedirect);

    return new Promise<{ data: T; buffer: Buffer; headers: IncomingHttpHeaders; response: IncomingMessage }>((resolve, reject) => {
      const chunks: Buffer[] = [];
      response.on('error', reject);
      response.on('data', data => chunks.push(data));
      response.on('end', () => {
        const buffer = Buffer.concat(chunks);
        const encoding = response.headers['content-encoding'];
        const shouldToJson = [req.getHeader('content-type'), response.headers['content-type']].some(d => String(d).includes('json'));
        const resolveData = (body: string | Buffer) => {
          const result = { data: body as never as T, buffer, headers: response.headers, response };

          try {
            if (typeof body === 'string' && shouldToJson) result.data = JSON.parse(body);
            resolve(result);
          } catch (error) {
            console.warn((error as Error).message, url);
            resolve(result);
          }
        };

        if (encoding === 'gzip') {
          zlib.gunzip(buffer, (_error, decoded) => {
            if (_error) return reject(_error);
            resolveData(decoded.toString());
          });
        } else if (encoding === 'deflate') {
          zlib.inflate(buffer, (_error, decoded) => {
            if (_error) return reject(_error);
            resolveData(decoded.toString());
          });
        } else {
          resolveData(buffer.toString());
        }
      });
    });
  }
  /**
   * 发起 GET 请求并读取响应体，参数会拼接进 URL。
   *
   * @typeParam T 响应体解析后的数据类型。
   * @param url 请求地址；相对路径需先通过构造函数配置 `baseURL`。
   * @param parameters 查询参数。
   * @param headers 本次请求的请求头，优先级高于 `options.headers`。
   * @param options 额外的请求选项，如 `timeout`。
   * @returns 同 `request()` 的响应结果。
   *
   * @example
   * ```ts
   * const { data } = await request.get<string[]>('https://example.com/api/list', { page: 1 });
   * ```
   */
  get<T = AnyObject>(url: string, parameters?: AnyObject, headers?: OutgoingHttpHeaders, options?: RequestOptions) {
    return this.request<T>('GET', url, parameters, { ...options, headers: { ...options?.headers, ...headers } });
  }
  /**
   * 发起 POST 请求并读取响应体。
   *
   * 参数会按 `content-type` 序列化为 JSON 或表单请求体。
   *
   * @typeParam T 响应体解析后的数据类型。
   * @param url 请求地址；相对路径需先通过构造函数配置 `baseURL`。
   * @param parameters 请求体参数。
   * @param headers 本次请求的请求头，优先级高于 `options.headers`。
   * @param options 额外的请求选项，如 `timeout`。
   * @returns 同 `request()` 的响应结果。
   *
   * @example
   * ```ts
   * const { data } = await request.post<{ id: number }>(
   *   'https://example.com/api/user',
   *   { name: 'test' },
   *   { 'content-type': 'application/json' },
   * );
   * ```
   */
  post<T = AnyObject>(url: string, parameters: AnyObject, headers?: OutgoingHttpHeaders, options?: RequestOptions) {
    return this.request<T>('POST', url, parameters, { ...options, headers: { ...options?.headers, ...headers } });
  }
}

// new Request({ baseURL: 'https://www.baidu.com' })
//   .get('s?wd=pinphp')
//   .then(d => console.log('title:', String(d.data).match(/title>([^<]+)</)?.[1]));
