'use strict';
/**
 * OTA 元数据一致性校验（不涉及代码签名）：
 * 仅校验 latest.yml 与安装包的版本、ASCII 文件名、路径、大小与 SHA-512 一致。
 * 按项目要求：不做代码签名、不写 publisherName、运行时不做 Authenticode 验签。
 */
const yaml = require('js-yaml');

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

module.exports = { validateLatestYml };
