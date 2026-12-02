import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { DEFAULT_CONFIG, originPermission, validateConfig, type Config } from '../../lib/config';
import { send } from '../../lib/messages';
import { ConfigFields } from '../../components/ConfigFields';
import './App.css';
export default function App() {
  const [config, setConfig] = useState<Config>({ ...DEFAULT_CONFIG });
  const [busy, setBusy] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState('正在读取配置…');
  const [failed, setFailed] = useState(false);
  useEffect(() => { send({ type: 'config:get' }).then(r => { setConfig(r.config!); setLoaded(true); setStatus('配置仅保存在当前浏览器。'); }).catch(() => { setFailed(true); setStatus('无法读取配置，请重新打开插件。'); }).finally(() => setBusy(false)); }, []);
  async function action(kind: 'save' | 'reset' | 'test') {
    setBusy(true); setFailed(false); setStatus(kind === 'test' ? '正在测试连接…' : '正在保存…');
    try {
      if (kind === 'reset') {
        const r = await send({ type: 'config:reset' }); setConfig(r.config!); setDirty(false); setStatus('已恢复默认配置，API Key 已清空。');
      } else {
        const c = validateConfig(config);
        if (kind === 'test') {
          if (!c.apiKey) throw new Error('请先填写 API Key。');
          // Keep permission request in the click gesture, before any asynchronous operation.
          const granted = await browser.permissions.request({ origins: [originPermission(c.baseUrl)] });
          if (!granted) throw new Error('未获得域名访问权限，无法测试连接。');
          await send({ type: 'api:test', config: c }); setStatus('连接成功，模型已返回有效文本。测试配置未自动保存。');
        } else { await send({ type: 'config:save', config: c }); setConfig(c); setDirty(false); setStatus('配置已保存。'); }
      }
    } catch (error) { setFailed(true); setStatus(error instanceof Error ? error.message : '操作失败，请重试。'); }
    finally { setBusy(false); }
  }
  return <main><header><div className="brand">L<span>F</span></div><div><h1>LingoFlow</h1><p>你的模型，你的语言。</p></div><span className="badge">配置</span></header>
    <section><h2>连接模型 <span>{dirty ? '未保存' : '本地配置'}</span></h2><p className="intro">接入 OpenAI、DeepSeek、Qwen 或其他兼容服务。</p>
      <ConfigFields config={config} disabled={busy || !loaded} onChange={c => { setConfig(c); setDirty(true); }} />
      <div className="actions"><button className="primary" disabled={busy || !loaded} onClick={() => action('save')}>保存配置</button><button disabled={busy || !loaded} onClick={() => action('test')}>测试连接</button><button className="subtle" disabled={busy || !loaded} onClick={() => { if (window.confirm('恢复默认配置将清空已保存的 API Key 和自定义设置，是否继续？')) void action('reset'); }}>恢复默认</button></div>
      <p className={failed ? 'status error' : 'status'} role={failed ? 'alert' : 'status'}>{status}</p>
    </section><footer>密钥仅用于后台请求 · 测试只发送固定文本<br />本阶段尚未启用网页翻译。测试可能产生少量 API 费用。</footer></main>;
}
