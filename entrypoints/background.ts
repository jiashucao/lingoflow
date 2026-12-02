import { browser } from 'wxt/browser';
import { DEFAULT_CONFIG, originPermission, validateConfig } from '../lib/config';
import { readConfig, restrictStorage, saveConfig } from '../lib/storage';
import { complete, LlmError, TEST_MESSAGES } from '../lib/llm';
export default defineBackground(() => {
  const ready = restrictStorage().then(() => true, () => false);
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Only this extension's configuration page may access credentials or issue requests.
    if (sender.id !== browser.runtime.id || sender.url !== browser.runtime.getURL('/popup.html') || sender.tab) return false;
    void (async () => {
      if (!await ready) throw new Error('无法限制配置存储访问，请升级 Chrome 并重新加载插件。');
      switch (message?.type) {
        case 'config:get': return { ok: true, config: await readConfig() };
        case 'config:save': await saveConfig(message.config); return { ok: true };
        case 'config:reset': await saveConfig(DEFAULT_CONFIG); return { ok: true, config: { ...DEFAULT_CONFIG } };
        case 'api:test': {
          const config = validateConfig(message.config);
          if (!await browser.permissions.contains({ origins: [originPermission(config.baseUrl)] })) throw new Error('请先授权访问此 API 服务域名。');
          await complete(config, { messages: TEST_MESSAGES });
          return { ok: true };
        }
        default: throw new Error('不支持的请求。');
      }
    })().then(sendResponse, error => sendResponse({ ok: false, error: error instanceof LlmError ? error.message : error instanceof Error && !/storage|quota/i.test(error.message) ? error.message : '配置操作失败，请重新加载插件后重试。' }));
    return true;
  });
});
