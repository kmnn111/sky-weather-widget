'use strict';
/**
 * 统一测试入口（v1.1.3）：
 *   npm test                        全部：单元 + 现有 probe + Electron 回归/自检
 *   npm run test:unit               仅 node:test 单元（离线、秒级）
 *   npm run test:probes             现有 probe-cn/geo/net/ext
 *   npm run test:e2e                probe-regression + --shot-security + --shot/globe/dock/update
 * 参数直传：node scripts/run-tests.js [unit|probes|e2e|all] [--offline] [--no-dock]
 * --offline 仅跑不依赖网络与桌面手势的用例；--no-dock 跳过会操作桌面的 --shot-dock。
 */
const { spawnSync, spawn } = require('child_process');
const path = require('path');
const os = require('os');
const root = path.resolve(__dirname, '..');
const electronPath = require('electron'); // 在 Node 中 require('electron') 返回可执行文件路径

const raw = process.argv.slice(2);
const flags = new Set(raw.filter(a => a.startsWith('--')));
const modes = raw.filter(a => !a.startsWith('--'));
const want = s => !modes.length || modes.includes('all') || modes.includes(s);
const offline = flags.has('--offline');
const noDock = flags.has('--no-dock') || offline;
const results = [];

function run(name, cmd, args, opts = {}) {
  console.log(`\n===== ${name} =====`);
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, ...(opts.env || {}) }, timeout: opts.timeout || 300000 });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  const text = String(r.stdout || '') + '\n' + String(r.stderr || '');
  // 应用自检模式即使断言 FAIL 也以 app.exit(0) 收尾，必须同时检查输出里的 FAIL 行（不靠退出码假绿）
  // probe-net 末尾说明行含「FAIL=可达但形状坏」字样，排除 FAILE= 这种说明文本，只匹配真正的断言 FAIL
  const hasFail = /\bFAIL\b(?!\s*=)/.test(text);
  const ok = r.status === 0 && !hasFail && !r.error;
  results.push({ name, ok, code: r.status, signal: r.signal, hasFail });
  if (r.error && !ok) console.error(`[runner] ${name} error:`, r.error.message);
  return ok;
}
const runNode = (name, file, extra = []) => run(name, process.execPath, [file, ...extra]);
const runElectronScript = (name, file, extra = [], opts) => run(name, electronPath, [file, ...extra], opts);
const runApp = (name, extra = [], opts) => run(name, electronPath, ['.', ...extra], opts);

function startFakeOta(port) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'fake-ota-server.js'), String(port)], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', done = false;
    const onData = d => {
      out += String(d);
      if (!done && /serving on/.test(out)) { done = true; resolve(child); }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', code => { if (!done) reject(new Error('fake ota server exited ' + code + ': ' + out.slice(0, 200))); });
    setTimeout(() => { if (!done) { try { child.kill(); } catch (e) { } reject(new Error('fake ota server timeout')); } }, 8000);
  });
}

(async () => {
  if (want('unit')) run('unit (node:test)', process.execPath, ['--test', 'tests/unit/*.test.js']);

  if (want('probes')) {
    if (offline) console.log('\n[runner] --offline：跳过需要真实网络的 probe-cn / probe-geo / probe-net / probe-ext');
    else {
      runNode('probe-cn', 'probe-cn.js');
      runNode('probe-geo', 'probe-geo.js');
      runNode('probe-net', 'probe-net.js');
      runElectronScript('probe-ext', 'probe-ext.js');
    }
  }

  if (want('e2e')) {
    runElectronScript('probe-regression (offline fixture UI)', 'probe-regression.js');
    runApp('--shot-security (IPC trust/validation/rate-limit)', ['--shot-security']);
    if (!offline) {
      runApp('--shot (main UI self-test)', ['--shot']);
      runApp('--shot-globe (globe interaction)', ['--shot-globe']);
      if (noDock) console.log('\n[runner] 跳过 --shot-dock（--no-dock / --offline）');
      else runApp('--shot-dock (desktop dock / multi-display / Win+D)', ['--shot-dock']);
      const port = 17321;
      try {
        const srv = await startFakeOta(port);
        runApp('--shot-update (fake OTA end-to-end)', ['--shot-update', `--update-url=http://127.0.0.1:${port}`, `--ota-log=${path.join(os.tmpdir(), 'sky-ota-test.log')}`]);
        try { srv.kill(); } catch (e) { }
      } catch (e) {
        console.error('[runner] fake OTA server failed:', e.message);
        results.push({ name: '--shot-update (fake OTA end-to-end)', ok: false, code: -1 });
      }
    }
  }

  console.log('\n================ TEST SUMMARY ================');
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : `  (exit=${r.code}${r.hasFail ? ' output-FAIL' : ''}${r.signal ? ' signal=' + r.signal : ''})`}`);
  const failed = results.filter(r => !r.ok).length;
  console.log(`TOTAL ${results.length}  PASS ${results.length - failed}  FAIL ${failed}`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('[runner] fatal', e); process.exit(1); });
