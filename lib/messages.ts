import { browser } from 'wxt/browser';
import type { Config } from './config';
export type Request = { type: 'config:get' } | { type: 'config:save'; config: Config } | { type: 'config:reset' } | { type: 'api:test'; config: Config };
export type Response = { ok: true; config?: Config } | { ok: false; error: string };
export async function send(request: Request): Promise<Extract<Response, {ok: true}>> {
  const result = await browser.runtime.sendMessage(request) as Response;
  if (!result || !result.ok) throw new Error(result && !result.ok ? result.error : '后台未响应，请重新打开插件。');
  return result;
}
