import { useState } from 'react';
import type { Config } from '../lib/config';
export function ConfigFields({ config, onChange, disabled }: { config: Config; onChange: (config: Config) => void; disabled: boolean }) {
  const [visible, setVisible] = useState(false);
  const field = (key: keyof Config, value: string) => onChange({ ...config, [key]: value });
  return <fieldset disabled={disabled}>
    <label>API Base URL<input type="url" value={config.baseUrl} onChange={e => field('baseUrl', e.target.value)} placeholder="https://api.openai.com/v1" spellCheck={false} /></label>
    <p className="hint">填写服务商提供的 API 前缀；自动补全 /chat/completions。</p>
    <label>API Key<div className="secret"><input type={visible ? 'text' : 'password'} value={config.apiKey} onChange={e => field('apiKey', e.target.value)} autoComplete="off" spellCheck={false} /><button type="button" aria-label={visible ? '隐藏 API Key' : '显示 API Key'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? '隐藏' : '显示'}</button></div></label>
    <label>Model Name<input value={config.model} onChange={e => field('model', e.target.value)} placeholder="gpt-4o-mini / deepseek-chat / qwen-plus" spellCheck={false} /></label>
    <label>目标语言<input value={config.targetLanguage} onChange={e => field('targetLanguage', e.target.value)} list="languages" /><datalist id="languages">{['简体中文', '繁體中文', 'English', '日本語', '한국어'].map(l => <option key={l} value={l} />)}</datalist></label>
    <label>自定义翻译 Prompt<textarea rows={4} value={config.prompt} onChange={e => field('prompt', e.target.value)} /></label>
    <p className="hint">支持 {'{{targetLanguage}}'} 与 {'{{text}}'} 占位符，供后续翻译功能使用。</p>
  </fieldset>;
}
