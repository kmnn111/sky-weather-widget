'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const yaml = require('js-yaml');
const guard = require('../../lib/ota-guard.js');
const { validateLatestYml } = guard;

test('无签名模式：ota-guard 不导出发布者验签逻辑，发布配置与构建脚本不写入 publisherName', () => {
  assert.equal(guard.parsePublisherNames, undefined);
  assert.equal(guard.installSignatureEnforcement, undefined);
  const root = path.join(__dirname, '..', '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  for (const p of pkg.build.publish || []) assert.equal(p.publisherName, undefined);
  const mainSrc = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.equal(/installSignatureEnforcement|parsePublisherNames/.test(mainSrc), false, 'main.js 不应再引用发布者验签');
  const releaseSrc = fs.readFileSync(path.join(root, 'scripts', 'build-release.js'), 'utf8');
  assert.equal(/provideSigning|SKY_PUBLISHER_NAME|CSC_KEY_PASSWORD/.test(releaseSrc.replace(/for \(const k of \[[^\]]*\]\)/s, '')), false);
  assert.match(releaseSrc, /publisherName: _ignored/, '构建脚本应显式剥离历史 publisherName 字段');
});

function makeFixture(version = '1.1.4') {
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
  const ok = validateLatestYml(fx.yml, { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto });
  assert.equal(ok.ok, true, ok.errors.join('; '));
  assert.equal(validateLatestYml(fx.yml, { expectedVersion: '1.1.5', dir: fx.dir, fs, path, crypto }).ok, false);
  const cn = yaml.load(fx.yml); cn.files[0].url = '云上晴雨天气台-Setup-1.1.4.exe'; cn.path = cn.files[0].url;
  assert.equal(validateLatestYml(yaml.dump(cn), { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto }).ok, false);
  const trav = yaml.load(fx.yml); trav.files[0].url = '../evil.exe'; trav.path = '../evil.exe';
  assert.equal(validateLatestYml(yaml.dump(trav), { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto }).ok, false);
  const badSha = yaml.load(fx.yml); badSha.files[0].sha512 = 'AAAA';
  assert.equal(validateLatestYml(yaml.dump(badSha), { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto }).ok, false);
  const badSize = yaml.load(fx.yml); badSize.files[0].size = 1;
  assert.equal(validateLatestYml(yaml.dump(badSize), { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto }).ok, false);
  const badTop = yaml.load(fx.yml); badTop.sha512 = 'BBBB';
  assert.equal(validateLatestYml(yaml.dump(badTop), { expectedVersion: '1.1.4', dir: fx.dir, fs, path, crypto }).ok, false);
  fs.rmSync(fx.dir, { recursive: true, force: true });
});
