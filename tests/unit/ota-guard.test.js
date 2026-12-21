'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const yaml = require('js-yaml');
const { parsePublisherNames, installSignatureEnforcement, validateLatestYml } = require('../../lib/ota-guard.js');

test('parsePublisherNames：标量/数组/缺失/坏 YAML', () => {
  assert.deepEqual(parsePublisherNames("provider: generic\npublisherName: 'CN=SkyWeather Studio, O=SkyWeather'\n"), ['CN=SkyWeather Studio, O=SkyWeather']);
  assert.deepEqual(parsePublisherNames('publisherName:\n  - CN=A\n  - CN=B\n'), ['CN=A', 'CN=B']);
  assert.deepEqual(parsePublisherNames('provider: generic\n'), []);
  assert.deepEqual(parsePublisherNames(':::bad yaml'), []);
  assert.deepEqual(parsePublisherNames('publisherName: []'), []);
});

test('installSignatureEnforcement：打包态缺 publisherName 拒绝，有指纹才调用校验器；开发/自检不启用', async () => {
  const mk = () => ({ verifySignature: async () => null });
  let au = mk();
  assert.equal(installSignatureEnforcement({ autoUpdater: au, isPackaged: false, isTestMode: false, readPublisherNames: () => [] }), false);
  assert.equal(installSignatureEnforcement({ autoUpdater: au, isPackaged: true, isTestMode: true, readPublisherNames: () => [] }), false);
  // 打包正式态：缺发布者 → 返回错误字符串（electron-updater 会抛 ERR_UPDATER_INVALID_SIGNATURE）
  assert.equal(installSignatureEnforcement({ autoUpdater: au, isPackaged: true, isTestMode: false, readPublisherNames: () => [] }), true);
  const msg1 = await au.verifySignature('C:\\tmp\\update.exe');
  assert.match(msg1, /publisherName/);
  // 有发布者 → 交给注入校验器
  au = mk();
  let called = null;
  installSignatureEnforcement({
    autoUpdater: au, isPackaged: true, isTestMode: false,
    readPublisherNames: () => ['CN=SkyWeather'],
    verify: async (names, file) => { called = [names, file]; return null; }
  });
  assert.equal(await au.verifySignature('C:\\tmp\\ok.exe'), null);
  assert.deepEqual(called, [['CN=SkyWeather'], 'C:\\tmp\\ok.exe']);
  // 校验器返回错误字符串原样透传
  au = mk();
  installSignatureEnforcement({ autoUpdater: au, isPackaged: true, isTestMode: false, readPublisherNames: () => ['CN=SkyWeather'], verify: async () => 'signature mismatch' });
  assert.equal(await au.verifySignature('C:\\tmp\\bad.exe'), 'signature mismatch');
});

function makeFixture(version = '1.1.3') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-ota-'));
  const fileName = `SkyWeather-Setup-${version}.exe`;
  const blob = Buffer.from('fake-installer-bytes-' + version);
  fs.writeFileSync(path.join(dir, fileName), blob);
  const sha = crypto.createHash('sha512').update(blob).digest('base64');
  const doc = {
    version,
    files: [{ url: fileName, sha512: sha, size: blob.length }],
    path: fileName, sha512: sha, releaseDate: '2026-12-21T00:00:00.000Z'
  };
  return { dir, fileName, blob, sha, yml: yaml.dump(doc) };
}

test('validateLatestYml：版本/ASCII 文件名/path/sha512/size 全一致才通过', () => {
  const fx = makeFixture();
  const ok = validateLatestYml(fx.yml, { expectedVersion: '1.1.3', dir: fx.dir, fs, path, crypto });
  assert.equal(ok.ok, true, ok.errors.join('; '));
  // 版本不一致
  assert.equal(validateLatestYml(fx.yml, { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto }).ok, false);
  // 中文文件名（GitHub latest/download 会 404 的历史坑）
  const cn = yaml.load(fx.yml); cn.files[0].url = '云上晴雨天气台-Setup-1.1.3.exe'; cn.path = cn.files[0].url;
  assert.equal(validateLatestYml(yaml.dump(cn), { expectedVersion: '1.1.3', dir: fx.dir, fs, path, crypto }).ok, false);
  // 目录穿越
  const trav = yaml.load(fx.yml); trav.files[0].url = '../evil.exe'; trav.path = '../evil.exe';
  assert.equal(validateLatestYml(yaml.dump(trav), { expectedVersion: '1.1.3', dir: fx.dir, fs, path, crypto }).ok, false);
  // sha512 不一致
  const badSha = yaml.load(fx.yml); badSha.files[0].sha512 = 'AAAA'; 
  assert.equal(validateLatestYml(yaml.dump(badSha), { expectedVersion: '1.1.3', dir: fx.dir, fs, path, crypto }).ok, false);
  // size 不一致
  const badSize = yaml.load(fx.yml); badSize.files[0].size = 1;
  assert.equal(validateLatestYml(yaml.dump(badSize), { expectedVersion: '1.1.3', dir: fx.dir, fs, path, crypto }).ok, false);
  // 顶层 sha512 与 files[0] 不一致
  const badTop = yaml.load(fx.yml); badTop.sha512 = 'BBBB';
  assert.equal(validateLatestYml(yaml.dump(badTop), { expectedVersion: '1.1.3', dir: fx.dir, fs, path, crypto }).ok, false);
  fs.rmSync(fx.dir, { recursive: true, force: true });
});
