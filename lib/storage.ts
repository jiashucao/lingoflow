import { browser } from 'wxt/browser';
import { DEFAULT_CONFIG, validateConfig, type Config } from './config';
const KEY = 'lingoflow.config.v1';
export async function restrictStorage() {
  await browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
}
export async function readConfig(): Promise<Config> {
  const data = await browser.storage.local.get(KEY);
  return data[KEY] ? validateConfig(data[KEY]) : { ...DEFAULT_CONFIG };
}
export async function saveConfig(config: unknown) {
  await browser.storage.local.set({ [KEY]: validateConfig(config) });
}
