import { endpoint, type Config } from './config';
export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }
export interface CompletionRequest { messages: ChatMessage[]; timeoutMs?: number }
export class LlmError extends Error {}
export async function complete(config: Config, request: CompletionRequest): Promise<string> {
  if (!config.apiKey) throw new LlmError('请先填写 API Key。');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs ?? 20000);
  try {
    const response = await fetch(endpoint(config.baseUrl), {
      method: 'POST', signal: controller.signal, redirect: 'error', credentials: 'omit',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model, messages: request.messages, stream: false }),
    });
    if (!response.ok) {
      const messages: Record<number, string> = {
        401: 'API Key 无效或已过期，请检查密钥。', 403: '服务拒绝访问，请检查账号或模型权限。',
        429: '请求过于频繁或额度不足，请检查余额并稍后重试。',
        400: '请求被拒绝，请检查模型名称及服务兼容性。', 404: '接口或模型不存在，请检查 Base URL 和模型名称。',
      };
      throw new LlmError(response.status >= 500 ? '模型服务暂时异常，请稍后重试。' : messages[response.status] ?? `请求失败（HTTP ${response.status}），请检查服务配置。`);
    }
    let data;
    try { data = await response.json(); } catch { throw new LlmError('服务返回了无效的 JSON。'); }
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw new LlmError('服务未返回有效文本，请确认支持 Chat Completions 接口。');
    return content;
  } catch (error) {
    if (error instanceof LlmError) throw error;
    throw new LlmError(controller.signal.aborted ? '请求超时，请检查网络或稍后重试。' : '无法连接模型服务，请检查网络、地址和域名授权；接口不能重定向。');
  } finally { clearTimeout(timer); }
}
// Future batch translation can consume this contract; no translation is implemented in Phase 2.
export interface BatchTranslationRequest { items: { id: string; text: string }[]; targetLanguage: string }
export interface BatchTranslationResult { id: string; text?: string; error?: string }
export const TEST_MESSAGES: ChatMessage[] = [{ role: 'user', content: 'Reply with OK. This is a LingoFlow connection test.' }];
