import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64');
const configUrl = moduleUrl(readFileSync(new URL('../lib/config.ts', import.meta.url), 'utf8'));
const { endpoint, DEFAULT_CONFIG, validateConfig } = await import(configUrl);
const { complete, TEST_MESSAGES } = await import(moduleUrl(readFileSync(new URL('../lib/llm.ts', import.meta.url), 'utf8').replace("'./config'", JSON.stringify(configUrl))));
const config = { ...DEFAULT_CONFIG, apiKey: 'test-placeholder' };
test('URL normalization and validation', () => {
  for (const suffix of ['', '/', '///', '/chat/completions', '/chat/completions/'])
    assert.equal(endpoint('https://example.com/v1' + suffix).href, 'https://example.com/v1/chat/completions');
  assert.equal(endpoint('https://api.deepseek.com').pathname, '/chat/completions');
  assert.equal(endpoint('https://example.com/compatible-mode/v1').pathname, '/compatible-mode/v1/chat/completions');
  for (const url of ['http://example.com', 'https://user:pass@example.com', 'https://example.com?key=secret', 'invalid']) assert.throws(() => endpoint(url));
  assert.doesNotThrow(() => endpoint('http://localhost:1234/v1'));
  assert.throws(() => validateConfig({ ...config, model: '' }));
});
test('client behavior with mocked fetch', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  await t.test('fixed test payload and safe fetch settings', async () => {
    globalThis.fetch = async (url, options) => {
      assert.equal(url.href, 'https://api.openai.com/v1/chat/completions');
      assert.equal(options.redirect, 'error'); assert.equal(options.credentials, 'omit');
      assert.deepEqual(JSON.parse(options.body).messages, TEST_MESSAGES);
      return Response.json({ choices: [{ message: { content: 'OK' } }] });
    };
    assert.equal(await complete(config, { messages: TEST_MESSAGES }), 'OK');
  });
  for (const status of [401, 403, 429, 500, 503, 400, 404]) await t.test(`HTTP ${status}`, async () => {
    globalThis.fetch = async () => new Response('sensitive server response', { status });
    await assert.rejects(complete(config, { messages: TEST_MESSAGES }), e => !e.message.includes('sensitive') && !e.message.includes(config.apiKey));
  });
  await t.test('network failure, malformed response, timeout', async () => {
    globalThis.fetch = async () => { throw new Error('sensitive network detail'); };
    await assert.rejects(complete(config, { messages: TEST_MESSAGES }), /无法连接/);
    globalThis.fetch = async () => Response.json({ choices: [] });
    await assert.rejects(complete(config, { messages: TEST_MESSAGES }), /有效文本/);
    globalThis.fetch = async () => new Response('not json');
    await assert.rejects(complete(config, { messages: TEST_MESSAGES }), /JSON/);
    globalThis.fetch = async (_, options) => new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted'))));
    await assert.rejects(complete(config, { messages: TEST_MESSAGES, timeoutMs: 5 }), /超时/);
  });
});
