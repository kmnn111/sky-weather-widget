'use strict';
/**
 * 发布构建（仅本地产出 dist-gh，不上传 / 不发布）：
 *   npm run build:release
 * 产物固定为 ASCII 命名（GitHub releases/latest/download 直链才不 404）：
 *   dist-gh/SkyWeather-Setup-<version>.exe
 *   dist-gh/SkyWeather-Setup-<version>.exe.blockmap
 *   dist-gh/latest.yml  （url/path/sha512/size 与安装包一致）
 * 按项目要求：不做代码签名（不读取/不写入 publisherName，不配置任何签名证书），
 * 因此 app-update.yml 不含 publisherName，客户端也不做 Authenticode 强制验签；
 * 仅保留 latest.yml 的 SHA-512 / 大小一致性校验。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { validateLatestYml } = require('../lib/ota-guard.js');

const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const outDir = path.join(root, 'dist-gh');

function die(msg) { console.error('[release] ERROR:', msg); process.exit(1); }

async function main() {
  if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  const artifactName = `SkyWeather-Setup-${pkg.version}.\${ext}`;
  const cleanPublish = (pkg.build.publish || []).map(p => {
    const { publisherName: _ignored, ...rest } = p || {}; // 明确忽略任何历史 publisherName 字段
    return rest;
  });
  const config = {
    appId: pkg.build.appId,
    productName: pkg.build.productName,
    copyright: pkg.build.copyright,
    directories: { ...pkg.build.directories, output: outDir, buildResources: path.join(root, pkg.build.directories.buildResources) },
    files: pkg.build.files,
    publish: cleanPublish,
    win: { icon: pkg.build.win.icon, target: pkg.build.win.target },
    nsis: { ...pkg.build.nsis, artifactName }
  };
  console.log('[release] electron-builder target=nsis x64 version=' + pkg.version + ' out=' + outDir + ' (unsigned)');
  // 用 CLI + 临时完整配置（--publish never）：避免 JS API 与 package.json build 字段合并时的 schema 差异
  const tmpConfig = path.join(os.tmpdir(), `sky-release-config-${process.pid}.json`);
  fs.writeFileSync(tmpConfig, JSON.stringify(config, null, 2), 'utf8');
  const cli = require.resolve('electron-builder/cli.js');
  // 清除签名相关环境变量，确保任何情况下都不会意外签名或写入 publisherName
  const env = { ...process.env };
  for (const k of ['CSC_LINK', 'CSC_KEY_PASSWORD', 'WIN_CSC_LINK', 'WIN_CSC_KEY_PASSWORD', 'CSC_NAME', 'SKY_PUBLISHER_NAME', 'SKY_CERT_SUBJECT', 'SKY_CERT_SHA1', 'SKY_AZURE_ENDPOINT', 'SKY_AZURE_ACCOUNT', 'SKY_AZURE_PROFILE']) delete env[k];
  env.CSC_IDENTITY_AUTO_DISCOVERY = 'false';
  const r = spawnSync(process.execPath, [cli, '--win', 'nsis', '--x64', '--publish', 'never', '--config', tmpConfig], {
    cwd: root, stdio: 'inherit', env
  });
  try { fs.unlinkSync(tmpConfig); } catch (e) { }
  if (r.status !== 0) die('electron-builder 失败，退出码 ' + r.status);

  const exeName = `SkyWeather-Setup-${pkg.version}.exe`;
  const exePath = path.join(outDir, exeName);
  if (!fs.existsSync(exePath)) die('安装包不存在: ' + exePath);
  const ymlPath = path.join(outDir, 'latest.yml');
  if (!fs.existsSync(ymlPath)) die('latest.yml 不存在');
  const yml = fs.readFileSync(ymlPath, 'utf8');
  if (/publisherName\s*:/.test(yml)) die('latest.yml 不应包含 publisherName');
  const check = validateLatestYml(yml, { expectedVersion: pkg.version, dir: outDir, fs, path, crypto });
  if (!check.ok) die('latest.yml 与安装包不一致:\n - ' + check.errors.join('\n - '));
  const blockmap = exePath + '.blockmap';
  if (!fs.existsSync(blockmap)) console.warn('[release] WARN: 缺少 blockmap（差分更新将回退全量下载）: ' + blockmap);
  const appUpdate = path.join(outDir, 'win-unpacked', 'resources', 'app-update.yml');
  if (fs.existsSync(appUpdate) && /publisherName\s*:/.test(fs.readFileSync(appUpdate, 'utf8'))) {
    die('app-update.yml 不应包含 publisherName（本项目按无签名模式发布）');
  }
  console.log('[release] OK:', exeName, '（无代码签名；SHA-512 校验生效）');
  console.log('[release] latest.yml 校验通过（version / ASCII 文件名 / path / sha512 / size 一致）');
  console.log('[release] 三件套位于 dist-gh/（本脚本不上传、不创建 Release）');
}
main().catch(e => die(String((e && e.stack) || e)));
