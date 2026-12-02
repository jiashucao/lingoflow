export interface Config {
  baseUrl: string;
  apiKey: string;
  model: string;
  targetLanguage: string;
  prompt: string;
}
export const DEFAULT_CONFIG: Config = {
  baseUrl: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-4o-mini',
  targetLanguage: '简体中文',
  prompt: '请将以下文本翻译为{{targetLanguage}}。保持原意与格式，只输出译文。\n\n{{text}}',
};
export function endpoint(base: string): URL {
  let url: URL;
  try { url = new URL(base.trim()); } catch { throw new Error('请输入有效的 API Base URL。'); }
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash)
    throw new Error('API 地址须使用 HTTPS（本机可用 HTTP），且不能包含账号、查询参数或片段。');
  const path = url.pathname.replace(/\/+$/, '');
  url.pathname = path.endsWith('/chat/completions') ? path : path + '/chat/completions';
  return url;
}
export function originPermission(base: string): string { return `${endpoint(base).origin}/*`; }
export function validateConfig(value: unknown): Config {
  if (!value || typeof value !== 'object') throw new Error('配置格式无效。');
  const c = value as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    if (typeof c[key] !== 'string' || (c[key] as string).length > 20000) throw new Error('配置字段无效或过长。');
  }
  const config: Config = { baseUrl: (c.baseUrl as string).trim(), apiKey: (c.apiKey as string).trim(),
    model: (c.model as string).trim(), targetLanguage: (c.targetLanguage as string).trim(), prompt: c.prompt as string };
  endpoint(config.baseUrl);
  if (!config.model || !config.targetLanguage || !config.prompt.trim()) throw new Error('请填写模型、目标语言和翻译 Prompt。');
  return config;
}
