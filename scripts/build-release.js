'use strict';
/**
 * v1.1.3 发布构建（仅本地产出 dist-gh，不上传 / 不发布）：
 *   npm run build:release
 * 产物固定为 ASCII 命名（GitHub releases/latest/download 直链才不 404）：
 *   dist-gh/SkyWeather-Setup-<version>.exe
 *   dist-gh/SkyWeather-Setup-<version>.exe.blockmap
 *   dist-gh/latest.yml  （url/path/sha512/size 与安装包一致）
 * 安全闸：正式发布要求环境变量 CSC_LINK / CSC_KEY_PASSWORD（代码签名证书）与 SKY_PUBLISHER_NAME
 * （证书主题 CN 或完整 DN；会写入 app-update.yml 的 publish[0].publisherName，供运行时强制验签）。
 * 本地仅验证打包链路可加 --allow-unsigned（产物标记为不可发布，不应用于 Release）。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');
const { validateLatestYml } = require('../lib/ota-guard.js');

const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const allowUnsigned = process.argv.includes('--allow-unsigned');
const outDir = path.join(root, 'dist-gh');
const publisher = String(process.env.SKY_PUBLISHER_NAME || '').trim();

function die(msg) { console.error('[release] ERROR:', msg); process.exit(1); }

if (!allowUnsigned) {
  if (!process.env.CSC_LINK) die('缺少代码签名证书环境变量 CSC_LINK（正式发布必须签名；本地验证可加 --allow-unsigned）');
  if (!publisher) die('缺少 SKY_PUBLISHER_NAME（证书 CN 或完整 DN，用于 app-update.yml 的 publisherName 运行时验签）');
}

async function authenticode(file) {
  try {
    // 清掉从 PowerShell 7 继承的 PSModulePath，Windows PowerShell 5.1 才能自动加载 Security 模块
    const sysMod = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'Modules');
    const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      `Import-Module Microsoft.PowerShell.Security; $s = Get-AuthenticodeSignature -LiteralPath '${file.replace(/'/g, "''")}'; [pscustomobject]@{Status=$s.Status.ToString();Subject=$s.SignerCertificate.Subject} | ConvertTo-Json -Compress`
    ], { encoding: 'utf8', timeout: 30000, env: { ...process.env, PSModulePath: sysMod } }).trim();
    return JSON.parse(out);
  } catch (e) { return { Status: 'Unknown', Subject: '' }; }
}

async function main() {
  if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  const artifactName = `SkyWeather-Setup-${pkg.version}.\${ext}`;
  const config = {
    ...pkg.build,
    directories: { ...pkg.build.directories, output: outDir, buildResources: path.join(root, pkg.build.directories.buildResources) },
    nsis: { ...pkg.build.nsis, artifactName },
    // electron-builder 25 的 publish.publisherName 是 string[]（不是字符串）
    publish: [{ ...pkg.build.publish[0], ...(publisher ? { publisherName: [publisher] } : {}) }]
  };
  console.log('[release] electron-builder target=nsis x64 version=' + pkg.version + ' out=' + outDir);
  // 用 CLI + 临时完整配置（--publish never）：避免 JS API 与 package.json build 字段合并时的 schema 差异
  const tmpConfig = path.join(os.tmpdir(), `sky-release-config-${process.pid}.json`);
  fs.writeFileSync(tmpConfig, JSON.stringify(config, null, 2), 'utf8');
  const cli = require.resolve('electron-builder/cli.js');
  const r = spawnSync(process.execPath, [cli, '--win', 'nsis', '--x64', '--publish', 'never', '--config', tmpConfig], {
    cwd: root, stdio: 'inherit', env: process.env
  });
  try { fs.unlinkSync(tmpConfig); } catch (e) { }
  if (r.status !== 0) die('electron-builder 失败，退出码 ' + r.status);

  const exeName = `SkyWeather-Setup-${pkg.version}.exe`;
  const exePath = path.join(outDir, exeName);
  if (!fs.existsSync(exePath)) die('安装包不存在: ' + exePath);
  const ymlPath = path.join(outDir, 'latest.yml');
  if (!fs.existsSync(ymlPath)) die('latest.yml 不存在');
  const yml = fs.readFileSync(ymlPath, 'utf8');
  const check = validateLatestYml(yml, { expectedVersion: pkg.version, dir: outDir, fs, path, crypto });
  if (!check.ok) die('latest.yml 与安装包不一致:\n - ' + check.errors.join('\n - '));
  const blockmap = exePath + '.blockmap';
  if (!fs.existsSync(blockmap)) console.warn('[release] WARN: 缺少 blockmap（差分更新将回退全量下载）: ' + blockmap);

  const sig = await authenticode(exePath);
  console.log('[release] authenticode:', JSON.stringify(sig));
  if (!allowUnsigned) {
    if (sig.Status !== 'Valid') die('安装包签名无效: ' + sig.Status);
    if (publisher && !String(sig.Subject || '').includes(publisher)) die('签名主题与 SKY_PUBLISHER_NAME 不一致: ' + sig.Subject);
    const appUpdate = path.join(outDir, 'win-unpacked', 'resources', 'app-update.yml');
    if (!fs.existsSync(appUpdate)) die('缺少 app-update.yml（无法向客户端下发 publisherName）');
    const auTxt = fs.readFileSync(appUpdate, 'utf8');
    if (!/publisherName\s*:/.test(auTxt)) die('app-update.yml 未写入 publisherName，运行时将拒绝更新');
  } else {
    console.warn('[release] WARN: --allow-unsigned 本地验证构建：未签名产物不可用于 Release / OTA！');
  }
  console.log('[release] OK:', exeName);
  console.log('[release] latest.yml 校验通过（version / ASCII 文件名 / path / sha512 / size 一致）');
  console.log('[release] 三件套位于 dist-gh/（本脚本不上传、不创建 Release）');
}
main().catch(e => die(String((e && e.stack) || e)));
