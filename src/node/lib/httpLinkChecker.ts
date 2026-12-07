import type { RequestOptions } from 'https';
import { assign } from '../../common/objects';
import { Request } from './request';

/**
 * 检查 HTTP/HTTPS 链接是否可访问。
 *
 * 默认使用 HEAD 请求，不自动跟随重定向；传入 `verify` 时会改用 GET 请求读取响应体，
 * 并将响应体交给 `verify` 校验。返回结果的 `code` 为 `0` 表示链接有效：
 * 请求异常时为错误码或 `-1`，HTTP 非 2xx 时为状态码，校验失败时为 `-1`。
 * 当响应为 30x 且结果 URL 与传入 URL 不一致时，`redirected` 为 `true`，
 * `url` 为 `Location` 指向的目标地址；该函数不会继续递归检查重定向目标。
 *
 * @param url 待检查的 HTTP/HTTPS 链接。
 * @param options 检查选项。
 * @param options.reqOptions 透传给底层请求的 `https.RequestOptions`，默认超时为 5000ms。
 * @param options.verify 响应体校验函数；传入后使用 GET 请求读取响应体，返回 `false` 视为校验失败。
 * @returns 检查结果，包含 `code`、`errmsg`、`statusCode`、`url`、`redirected` 和 `body`；
 * `body` 仅在传入 `verify` 时包含实际响应内容。
 *
 * @example
 * ```ts
 * import { httpLinkChecker } from '@lzwme/fe-utils';
 *
 * // 默认使用 HEAD 请求检查链接状态
 * const result = await httpLinkChecker('https://example.com');
 * if (result.code !== 0) {
 *   console.error(result.statusCode, result.errmsg);
 * }
 *
 * // 使用 GET 请求并校验响应内容
 * const checked = await httpLinkChecker('https://example.com', {
 *   reqOptions: { timeout: 10000 },
 *   verify: body => body.includes('Example Domain'),
 * });
 * console.log(checked.redirected, checked.url);
 * ```
 */
export async function httpLinkChecker(url: string, options: { reqOptions?: RequestOptions; verify?: (body: string) => boolean } = {}) {
  const request = new Request();
  let r: Awaited<ReturnType<Request['get']>> & { data: string };

  options.reqOptions = assign<RequestOptions>(
    { method: 'get', timeout: 5000, headers: { 'content-type': 'text/html' } },
    options.reqOptions!
  );

  try {
    if (options.verify) {
      r = await request.request<string>(options.reqOptions.method!, url, {}, options.reqOptions, false);
    } else {
      const { res } = await request.req(url, {}, { ...options.reqOptions, method: 'HEAD' }, false);
      r = { response: res, headers: res.headers, data: '', buffer: Buffer.from('') };
      res.destroy();
    }
  } catch (error) {
    const err = error as Error & { code?: number | string };
    return {
      code: err.code || -1,
      errmsg: String(err.message || (err.cause as string) || err.stack),
      statusCode: Number(err.code) || -1,
      url: url.replace(/\/$/, ''),
      redirected: false,
      body: '',
    };
  }

  const result = {
    code: 0,
    errmsg: r.response.errored?.message || r.response.statusMessage || '',
    statusCode: r.response.statusCode ?? 0,
    url: (r.response.headers['location'] || url).replace(/\/$/, ''),
    redirected: false,
    body: r.data,
  };

  if (String(result.statusCode).startsWith('30') && url !== result.url) {
    result.redirected = true;
  } else if (result.statusCode < 200 || result.statusCode > 299) {
    result.code = result.statusCode;
    if (!result.errmsg) result.errmsg = `HTTP_${result.statusCode}`;
  } else if (r.data && options.verify && !options.verify(r.data)) {
    result.code = -1;
    result.errmsg = r.data;
  }

  return result;
}
