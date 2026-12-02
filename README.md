# LingoFlow

开源、无需独立后端的 AI 网页翻译扩展。当前为 **Phase 2：模型配置与调用**，尚未实现网页翻译、划词翻译、缓存或自动翻译。

## 开发与安装

需要 Node.js 22+、npm 与 Chrome 102+。

```sh
npm ci
npm run dev
npm run compile
npm test
npm run build
```

在 Chrome 的 `chrome://extensions` 打开开发者模式，选择「加载已解压的扩展程序」，加载 `.output/chrome-mv3`。点击扩展图标打开配置界面；主题跟随系统。

## 配置

填写 API Base URL、API Key 和模型名称，选择目标语言并编辑翻译 Prompt，然后保存。默认语言为简体中文。Prompt 预留 `{{targetLanguage}}` 和 `{{text}}`，本阶段不会执行翻译。

| 服务 | Base URL 示例 | 模型示例 |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| Qwen | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |

模型与地址须以账号所属区域和服务商实际支持情况为准。自动补全 `/chat/completions`，也接受完整接口地址，不会擅自添加 `/v1`。仅允许 HTTPS，localhost 和 127.0.0.1 可使用 HTTP；不接受查询参数、内嵌账号和片段。

「测试连接」使用当前表单，按需申请该 API 域名权限；仅发送固定英文测试文本，验证模型返回非空文本，不使用翻译 Prompt、不读取网页、不自动保存。测试可能产生少量费用。关闭 popup 会丢弃未保存修改。恢复默认会清空已保存密钥与自定义配置。

## 架构与安全

- `components/ConfigFields.tsx`：可复用配置字段和密钥显示开关。
- `entrypoints/popup`：配置 UI、操作状态与域名授权。
- `lib/config.ts`：配置类型、默认值、运行时校验、URL 规范化。
- `lib/messages.ts`：类型化消息协议。
- `lib/storage.ts`：`chrome.storage.local` 存取与 `TRUSTED_CONTEXTS` 隔离。
- `entrypoints/background.ts`：仅接受本扩展 popup 发起的配置和测试请求；存储隔离成功后才处理请求。
- `lib/llm.ts`：统一 Chat Completions Client，默认 20 秒超时，处理鉴权、限流、服务异常、网络错误和无效响应；预留批量翻译请求/结果类型，尚未实现批处理。
- `tests/llm.test.mjs`：用 TypeScript 编译器在内存加载源码并 mock fetch，无新增测试依赖，也不访问真实 API。

安装仅需 `storage` 权限。optional host permissions 声明可申请的 HTTPS 服务范围，本机 HTTP 为开发用途；测试时仅申请具体域名，已授权域名可在 Chrome 扩展设置撤销。Chrome 域名权限不隔离同源路径和端口。

API Key 保存在本机 Chrome 配置中，**不是加密保险库**；不会同步、写日志或进入网页上下文。请求只由 Background 发起，禁止重定向，避免 Authorization 被转发。服务端错误正文和模型输出不会展示在配置页。请勿将真实密钥写入源码、截图、测试或提交 Git。本地私密配置应使用 `.env` 或 `*.local.json` 等被忽略的文件。

本阶段没有注册网页 Content Script；`entrypoints/content.ts` 为停用占位。默认 React/WXT 示例页面与示例日志已替换，未使用的 `assets/react.svg`、`public/wxt.svg` 根据工作区删除确认规则暂时保留；默认图标暂未重绘。

## 验证边界

自动化测试覆盖 URL 拼接与校验、固定测试载荷、成功响应、401/403/429/5xx、网络失败、无效 JSON/文本、超时。真实服务连接、Chrome 权限弹窗交互和视觉效果需加载扩展手动验证；仓库不含真实密钥。未实现自动重试，避免额外请求与计费。
