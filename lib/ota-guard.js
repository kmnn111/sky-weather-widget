'use strict';
/**
 * OTA 校验（发布者签名 + latest.yml 一致性）
 * electron-updater 在 app-update.yml 缺少 publisherName 时会静默跳过 Authenticode 校验；
 * 这里在打包运行态强制要求发布者指纹并交给原校验器，开发/自检态不拦截假更新源。
 */
const yaml = require('js-yaml');

function parsePublisherNames(yamlText) {
  try {
    const o = yaml.load(String(yamlText || ''));
    const p = o && o.publisherName;
    if (Array.isArray(p)) return p.map(x => String(x || '').trim()).filter(Boolean);
    if (typeof p === 'string' && p.trim()) return [p.trim()];
  } catch (e) { /* 损坏配置按未配置发布者处理（拒绝更新） */ }
  return [];
}

/** 给 autoUpdater 安装强校验包装；返回是否启用（仅打包且非自检/测试态） */
function installSignatureEnforcement({ autoUpdater, isPackaged, isTestMode, readPublisherNames, verify, log }) {
  if (!autoUpdater || !isPackaged || isTestMode) return false;
  const orig = typeof autoUpdater.verifySignature === 'function' ? autoUpdater.verifySignature.bind(autoUpdater) : null;
  autoUpdater.verifySignature = async function (file) {
    let names = [];
    try { names = typeof readPublisherNames === 'function' ? readPublisherNames() : []; } catch (e) { names = []; }
    if (!Array.isArray(names) || !names.length) {
      return '未配置发布者签名指纹（app-update.yml 缺少 publisherName），已拒绝安装未验证的更新';
    }
    if (typeof verify === 'function') return verify(names, file);
    if (orig) return orig(file);
    return '缺少安装包签名校验器，已拒绝安装未验证的更新';
  };
  if (typeof log === 'function') log('signature enforcement enabled');
  return true;
}

/**
 * 校验 latest.yml 与同目录安装包一致：
 * - 版本等于 package.json
 * - URL/路径为 ASCII 文件名且一致、无目录穿越
 * - 文件存在、size/sha512 匹配
 * 返回 { ok, errors, manifest }（不抛异常，方便构建脚本与测试）
 */
function validateLatestYml(ymlText, { expectedVersion, dir, fs, path, crypto }) {
  const errors = [];
  let doc = null;
  try { doc = yaml.load(String(ymlText || '')); } catch (e) { errors.push('latest.yml YAML 解析失败: ' + e.message); }
  if (!doc || typeof doc !== 'object') { errors.push('latest.yml 内容为空或非对象'); return { ok: false, errors, manifest: null }; }
  if (expectedVersion && String(doc.version) !== String(expectedVersion)) errors.push(`version 不一致: ${doc.version} != ${expectedVersion}`);
  if (!Array.isArray(doc.files) || !doc.files.length) { errors.push('files 缺失'); return { ok: false, errors, manifest: doc }; }
  const f0 = doc.files[0];
  const safeName = n => typeof n === 'string' && /^[\x20-\x7e]+$/.test(n) && !/[\\/]/.test(n) && n !== '.' && n !== '..';
  if (!f0 || !safeName(f0.url)) errors.push('files[0].url 必须是 ASCII 文件名且不能含路径');
  if (doc.path !== f0.url) errors.push('path 与 files[0].url 不一致');
  if (doc.sha512 !== f0.sha512) errors.push('顶层 sha512 与 files[0].sha512 不一致');
  for (let i = 0; i < doc.files.length; i++) {
    const f = doc.files[i];
    if (!f || !safeName(f.url)) { errors.push(`files[${i}].url 非法`); continue; }
    const full = path.join(dir, f.url);
    if (!fs.existsSync(full)) { errors.push('安装包不存在: ' + f.url); continue; }
    const buf = fs.readFileSync(full);
    if (Number(f.size) !== buf.length) errors.push(`size 不一致: ${f.size} != ${buf.length}`);
    const sha = crypto.createHash('sha512').update(buf).digest('base64');
    if (sha !== f.sha512) errors.push('sha512 不一致: ' + f.url);
  }
  return { ok: errors.length === 0, errors, manifest: doc };
}

module.exports = { parsePublisherNames, installSignatureEnforcement, validateLatestYml };
