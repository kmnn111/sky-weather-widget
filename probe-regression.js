'use strict';
/**
 * v1.1.3 回归探针（Electron 真实渲染 + 离线 fixture，无需网络）：
 * - preload 事件解绑函数幂等有效
 * - 真实 0 / null / undefined / NaN 区分（UI 展示层）
 * - 动效 system 档：系统减少动态效果时仅关装饰，雷达帧轮播保留
 * - 跨时区 / 极昼极夜地球面板（墙钟对齐 + 倒计时 + 残留清理）
 * - 首屏文字不溢出、夜色关键文本对比度、滚屏关模糊
 * 运行：electron . --probe-regression 或 node scripts/run-tests.js e2e
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
app.commandLine.appendSwitch('force-prefers-reduced-motion');

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log(`[reg-test] ${name}: PASS`); }
  else { fail++; console.log(`[reg-test] ${name}: FAIL ${extra !== undefined ? JSON.stringify(extra) : ''}`); }
};
const pad = n => String(n).padStart(2, '0');
const ymdLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function buildFixture() {
  const now = new Date();
  const day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const hourIso = d => `${ymdLocal(d)}T${pad(d.getHours())}:00`;
  const hTime = [];
  for (let i = 0; i < 72; i++) hTime.push(hourIso(new Date(day0.getFullYear(), day0.getMonth(), day0.getDate(), i)));
  const nowIdx = now.getHours();
  const hTemp = hTime.map((_, i) => 8 + Math.sin(i / 5) * 5);
  hTemp[nowIdx + 1] = null; // 缺测 ≠ 0°C：曲线必须插值而不是掉到 0°C
  const hPop = hTime.map(() => 0);
  hPop[nowIdx + 1] = null;  // 缺测 ≠ 0%：不得标 0%
  const dTime = [], sr = [], ss = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + i);
    const ymd = ymdLocal(d);
    dTime.push(ymd);
    sr.push(ymd + 'T06:30');
    ss.push(ymd + 'T18:30');
  }
  const mTime = [];
  const mBase = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), Math.floor(now.getMinutes() / 15) * 15);
  for (let i = 0; i < 12; i++) mTime.push(`${ymdLocal(new Date(mBase.getTime() + i * 900000))}T${pad(new Date(mBase.getTime() + i * 900000).getHours())}:${pad(new Date(mBase.getTime() + i * 900000).getMinutes())}`);
  const weather = {
    utc_offset_seconds: -now.getTimezoneOffset() * 60,
    current: {
      temperature_2m: 0, apparent_temperature: 0, relative_humidity_2m: 56,
      weather_code: 0, is_day: 1, precipitation: 0, cloud_cover: 0,
      pressure_msl: 1013, wind_speed_10m: 0, wind_direction_10m: 0, wind_gusts_10m: 0,
      visibility: 0 // 真实零值：0m 强浓雾（旧代码 `|| 10000` 会显示 10km 视野开阔）
    },
    hourly: {
      time: hTime, temperature_2m: hTemp, apparent_temperature: hTemp, relative_humidity_2m: hTime.map(() => 56),
      precipitation_probability: hPop, precipitation: hTime.map(() => 0), weather_code: hTime.map(() => 0),
      is_day: hTime.map((_, i) => (i % 24 >= 6 && i % 24 < 18) ? 1 : 0), uv_index: hTime.map(() => 0),
      wind_speed_10m: hTime.map(() => 0), wind_direction_10m: hTime.map(() => 0), visibility: hTime.map(() => 0),
      cloud_cover_low: hTime.map(() => 0), cloud_cover_mid: hTime.map(() => 0), cloud_cover_high: hTime.map(() => 0),
      pressure_msl: hTime.map(() => 1013)
    },
    minutely_15: { time: mTime, precipitation: mTime.map(() => 0), weather_code: mTime.map(() => 0) },
    daily: {
      time: dTime, weather_code: dTime.map(() => 0),
      temperature_2m_max: dTime.map(() => 12), temperature_2m_min: dTime.map(() => 0),
      apparent_temperature_max: dTime.map(() => 12), apparent_temperature_min: dTime.map(() => 0),
      sunrise: sr, sunset: ss, uv_index_max: dTime.map(() => 8),
      precipitation_sum: dTime.map(() => 0), precipitation_probability_max: dTime.map(() => 0),
      wind_speed_10m_max: dTime.map(() => 0)
    }
  };
  const air = {
    current: { pm2_5: 0, pm10: 0, ozone: 0, nitrogen_dioxide: 0, sulphur_dioxide: 0, carbon_monoxide: 0, us_aqi: 0, european_aqi: 0 },
    hourly: { time: hTime, birch_pollen: hTime.map(() => 0), grass_pollen: hTime.map(() => 0), ragweed_pollen: hTime.map(() => 0) }
  };
  const framesBase = Math.floor(Date.now() / 600000) * 600;
  const meta = {
    host: 'https://tilecache.rainviewer.com',
    past: Array.from({ length: 8 }, (_, i) => ({ time: framesBase - (7 - i) * 600, path: '/v2/radar/' + (framesBase - (7 - i) * 600) })),
    nowcast: Array.from({ length: 3 }, (_, i) => ({ time: framesBase + (i + 1) * 600, path: '/v2/radar/' + (framesBase + (i + 1) * 600) }))
  };
  return { weather, air, meta };
}

function contrast(rgb1, rgb2) {
  const lum = c => {
    const s = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
  };
  const a = lum(rgb1), b = lum(rgb2);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const fx = buildFixture();
const settingsDb = {
  locations: [{ id: 'loc_reg', name: '测试城', parent: '', admin1: '', detail: '', display: '测试省 · 测试城', lat: 30.17, lon: 121.26, code: '' }],
  activeId: 'loc_reg', autoLocate: false, refreshMinutes: 10, alwaysOnTop: false, autoLaunch: false,
  edgeDock: false, trayTemp: false, brief: false, weatherPush: false, unit: 'c', windUnit: 'level',
  motion: 'on', modules: {}, modulesOrder: [], cities: [], alerts: [], updateUrl: '', updSha512: '',
  docked: false, winPos: null, winSize: { w: 480, h: 920 }
};

app.whenReady().then(async () => {
  ipcMain.handle('settings:get', () => settingsDb);
  ipcMain.handle('settings:update', (_e, patch) => Object.assign(settingsDb, patch || {}));
  ipcMain.handle('weather:get', () => ({ weather: fx.weather, air: fx.air, fetchedAt: Date.now(),
    sources: { current: '中国天气网', daily: 'itboy 聚合', air: 'itboy 聚合 + Open-Meteo', hourly: 'Open-Meteo', minutely: 'Open-Meteo', alerts: '中国天气网', cnCity: '测试城', cnCode: '101210403' }, cnAlerts: [], cnZs: null }));
  ipcMain.handle('weather:archive', () => null);
  ipcMain.handle('radar:frames', () => fx.meta);
  ipcMain.handle('city:current', () => null);
  ipcMain.handle('png:save', () => null);
  ipcMain.handle('png:copy', () => false);
  ipcMain.handle('geo:search', () => []);
  ipcMain.handle('geo:reverse', () => null);
  ipcMain.handle('geo:iplocate', () => null);
  ipcMain.handle('win:action', () => null);
  ipcMain.handle('app:version', () => '1.1.3-probe');
  ipcMain.handle('update:check', () => true);
  ipcMain.handle('update:download', () => true);
  ipcMain.handle('update:install', () => true);
  ipcMain.handle('update:state', () => null);
  ipcMain.handle('ext:open', () => true);
  ipcMain.on('tray:temp', () => { });
  ipcMain.on('tray:info', () => { });
  ipcMain.on('notify', () => { });
  ipcMain.on('dock:hover', () => { });
  ipcMain.on('win:drag', () => { });
  ipcMain.on('win:drag-end', () => { });

  const win = new BrowserWindow({
    width: 480, height: 920, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false
    }
  });
  const w = win.webContents;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const js = code => w.executeJavaScript(code);
  try {
    await win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    let booted = false;
    for (let i = 0; i < 40; i++) { await wait(250); if (await js('!!window.__extraWeather && !!window.__extraWeather.current')) { booted = true; break; } }
    check('boot', booted);
    if (!booted) { console.log(`[reg-test] summary pass=${pass} fail=${fail}`); return app.exit(1); }
    await wait(700);

    /* 1. 安全隔离 + preload 解绑 */
    const iso = JSON.parse(await js(`JSON.stringify({ req: typeof window.require, proc: typeof window.process, ipc: typeof window.ipcRenderer })`));
    check('context-isolation', iso.req === 'undefined' && iso.proc === 'undefined' && iso.ipc === 'undefined', iso);
    const sub = JSON.parse(await js(`(() => {
      window.__evt = { u: 0, d: 0, t: 0 };
      window.__offU = sky.onUpdateState(() => window.__evt.u++);
      window.__offD = sky.onDockState(() => window.__evt.d++);
      window.__offT = sky.onTrayAction(() => window.__evt.t++);
      return JSON.stringify({ u: typeof window.__offU, d: typeof window.__offD, t: typeof window.__offT });
    })()`));
    check('preload-unsubscribe-returns-fn', sub.u === 'function' && sub.d === 'function' && sub.t === 'function', sub);
    w.send('update:state', { type: 'up-to-date' });
    w.send('dock:state', { docked: false, expanded: false });
    w.send('tray:action', { type: 'none' });
    await wait(150);
    const beforeOff = JSON.parse(await js(`JSON.stringify(window.__evt)`));
    await js(`window.__offU(); window.__offU(); window.__offD(); window.__offT(); window.__offT();`);
    w.send('update:state', { type: 'up-to-date' });
    w.send('dock:state', { docked: false, expanded: false });
    w.send('tray:action', { type: 'none' });
    await wait(150);
    const afterOff = JSON.parse(await js(`JSON.stringify(window.__evt)`));
    check('preload-listener-unbind', beforeOff.u === 1 && beforeOff.d === 1 && beforeOff.t === 1 && afterOff.u === 1 && afterOff.d === 1 && afterOff.t === 1, { beforeOff, afterOff });

    /* 2. null / undefined / NaN / 真实 0 展示 */
    const u = JSON.parse(await js(`JSON.stringify({
      z: SkyUnits.temp(0), zn: SkyUnits.tempNum(0), n: SkyUnits.temp(null), u: SkyUnits.temp(undefined),
      e: SkyUnits.temp(''), nan: SkyUnits.temp(NaN), d: SkyUnits.delta(null), w: SkyUnits.windText(null),
      wf: SkyUnits.windFromMs(null), wz: SkyUnits.windText(0)
    })`));
    check('units-zero-vs-missing', u.z === '0°' && u.zn === 0 && u.n === '--' && u.u === '--' && u.e === '--' && u.nan === '--' && u.d === '--' && u.w === '--' && u.wf === '--' && u.wz === '0级', u);
    const hero = JSON.parse(await js(`JSON.stringify({
      temp: document.getElementById('tempNow').textContent.trim(),
      deg: document.getElementById('tempDeg').style.display,
      cond: document.getElementById('condText').textContent.trim(),
      range: document.getElementById('tempRange').textContent,
      stats: document.getElementById('statRow').textContent.replace(/\\s+/g, ' ')
    })`));
    check('hero-zero-render', hero.temp === '0' && hero.deg === '' && hero.cond === '晴' && /最高 12° \/ 最低 0°/.test(hero.range) && /体感0°/.test(hero.stats) && /0级/.test(hero.stats) && /1013 hPa/.test(hero.stats), hero);
    const vis = JSON.parse(await js(`JSON.stringify({
      val: (document.querySelector('#modVisib .x-val') || {}).textContent || '',
      sub: (document.querySelector('#modVisib .x-sub') || {}).textContent || ''
    })`));
    check('visibility-true-zero', vis.val.trim() === '0 m' && vis.sub.includes('强浓雾'), vis);
    const aqi = JSON.parse(await js(`JSON.stringify({ n: document.getElementById('aqiNum').textContent, lv: document.getElementById('aqiLevel').textContent })`));
    check('aqi-zero-valid', aqi.n === '0' && aqi.lv === '优', aqi);
    const trend = JSON.parse(await js(`JSON.stringify({
      d: (document.querySelector('#trendWrap path.tr-line') || {}).getAttribute ? document.querySelector('#trendWrap path.tr-line').getAttribute('d') : '',
      zeros: document.querySelectorAll('#trendWrap text.tr-zero').length,
      mm: document.querySelectorAll('#mmWrap .mm-slot').length
    })`));
    check('trend-null-no-fake-zero', trend.d.length > 30 && !/NaN/.test(trend.d) && trend.zeros === 23 && trend.mm === 8, trend);

    /* 2a. 首屏布局：旧版 hero-top 的 116px 右空边已归零，长天况/宽温度范围不拆行、右列不挤压左列 */
    const heroLayout = JSON.parse(await js(`(() => {
      const hero = document.querySelector('.ls-hero'), top = document.querySelector('.ls-hero .hero-top');
      const cond = document.getElementById('condText'), range = document.getElementById('tempRange');
      const src = document.getElementById('srcLine'), block = document.querySelector('.now-block');
      const oldCond = cond.textContent, oldRange = range.innerHTML, oldSrc = src.textContent;
      cond.textContent = '局部多云';
      range.innerHTML = '最高 -12° / 最低 -25°<span class="now-sun"> · 日落 16:58</span>';
      src.textContent = '数据更新 12:50:28 · 来源 中国天气网 + itboy 聚合 + Open-Meteo';
      const hr = hero.getBoundingClientRect(), tr = top.getBoundingClientRect();
      const cr = cond.getBoundingClientRect(), rr = range.getBoundingClientRect();
      const lh = el => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
      const out = {
        marginRight: getComputedStyle(top).marginRight,
        topFill: +(tr.width / (hr.width - 4)).toFixed(3),
        condLines: Math.round(cr.height / lh(cond)),
        condWhiteSpace: getComputedStyle(cond).whiteSpace,
        rangeLines: Math.round(rr.height / lh(range)),
        nowW: Math.round(block.getBoundingClientRect().width),
        srcW: Math.round(src.getBoundingClientRect().width)
      };
      cond.textContent = oldCond; range.innerHTML = oldRange; src.textContent = oldSrc;
      return JSON.stringify(out);
    })()`));
    check('hero-layout-no-squeeze', heroLayout.marginRight === '0px' && heroLayout.topFill > 0.95 && heroLayout.condLines === 1 &&
      heroLayout.condWhiteSpace === 'nowrap' && heroLayout.rangeLines === 1 && heroLayout.nowW >= 170 && heroLayout.srcW >= 230, heroLayout);

    /* 2a2. 数据来源悬浮卡：悬停/聚焦显示分段来源、不超出圆角窗、鼠标移出立即收起（无点击固定）、失焦/Esc 关闭 */
    const spop = JSON.parse(await js(`(async () => {
      const line = document.getElementById('srcLine'), pop = document.getElementById('srcPop');
      const frame = document.getElementById('frame').getBoundingClientRect();
      const beforeTitle = line.title;
      // 隐藏窗口（show:false）下 Chromium 不推进合成器过渡，测试态临时禁过渡以读取终态样式
      document.body.classList.add('motion-quiet');
      line.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      await new Promise(r => setTimeout(r, 80));
      const pr = pop.getBoundingClientRect();
      const pcs = getComputedStyle(pop);
      const diag = { cls: pop.className, aria: pop.getAttribute('aria-hidden'), vis: pcs.visibility, op: pcs.opacity };
      const shown = pop.classList.contains('show') && pop.getAttribute('aria-hidden') === 'false' && pcs.visibility === 'visible' && Number(pcs.opacity) > 0.5;
      const inFrame = pr.left >= frame.left - 1 && pr.right <= frame.right + 1 && pr.top >= frame.top - 1 && pr.bottom <= frame.bottom + 1;
      const titleDuring = line.title;
      const rows = pop.querySelectorAll('.sp-row').length;
      const chips = [...pop.querySelectorAll('.sp-chip')].map(e => e.textContent);
      const labels = [...pop.querySelectorAll('.sp-label')].map(e => e.textContent.trim());
      line.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      const hiddenAfterLeave = !pop.classList.contains('show') && pop.getAttribute('aria-hidden') === 'true' && line.title === beforeTitle;
      // 点击不再固定：悬停后点击，鼠标移出仍然立即收起
      line.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
      line.click();
      line.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
      const hiddenAfterClickLeave = !pop.classList.contains('show');
      line.dispatchEvent(new FocusEvent('focus'));
      const focusShown = pop.classList.contains('show');
      line.dispatchEvent(new FocusEvent('blur'));
      const hiddenAfterBlur = !pop.classList.contains('show');
      line.dispatchEvent(new FocusEvent('focus'));
      line.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const closedEsc = !pop.classList.contains('show');
      document.body.classList.remove('motion-quiet');
      return JSON.stringify({ shown, diag, inFrame, rows, chips, labels, titleDuring, hiddenAfterLeave, hiddenAfterClickLeave, focusShown, hiddenAfterBlur, closedEsc,
        pr: { l: Math.round(pr.left), r: Math.round(pr.right), t: Math.round(pr.top), b: Math.round(pr.bottom) },
        frame: { l: Math.round(frame.left), r: Math.round(frame.right), t: Math.round(frame.top), b: Math.round(frame.bottom) } });
    })()`));
    check('source-popover', spop.shown && spop.inFrame && spop.rows === 6 && spop.titleDuring === '' &&
      spop.chips.includes('中国天气网') && spop.chips.includes('itboy 聚合') && spop.chips.includes('Open-Meteo') &&
      spop.labels.join(',') === '实况,7天预报,空气质量,逐时预报,分钟级降水,官方预警' &&
      spop.hiddenAfterLeave && spop.hiddenAfterClickLeave && spop.focusShown && spop.hiddenAfterBlur && spop.closedEsc, spop);

    /* 2b. 跨午夜滚动 + 睡眠唤醒补主题（模拟钩子，不改系统时钟） */
    const roll = JSON.parse(await js(`(() => {
      const d = new Date();
      const expect = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); // state.lastDate 用 0 基月份
      const afterLast = __selftest.simulateDateRollover();
      let calls = 0;
      const orig = FX.setMode;
      FX.setMode = function () { calls++; return orig.apply(this, arguments); };
      __selftest.simulateWake(120000);
      FX.setMode = orig;
      return JSON.stringify({ afterLast, expect, wakeCalls: calls });
    })()`));
    await wait(700);
    check('midnight-wake-rollover', roll.afterLast === roll.expect && roll.wakeCalls >= 1, roll);

    /* 3. 动效三档 + 系统减少动效只关装饰、保留雷达帧 */
    const mc = JSON.parse(await js(`JSON.stringify({
      sys: matchMedia('(prefers-reduced-motion: reduce)').matches,
      on: __selftest.motionClasses('on', true),
      sysOff: __selftest.motionClasses('system', false),
      sysOn: __selftest.motionClasses('system', true),
      off: __selftest.motionClasses('off', false)
    })`));
    check('motion-classify', mc.on.quiet === false && mc.on.reduced === false && mc.sysOff.quiet === false && mc.sysOff.reduced === false &&
      mc.sysOn.reduced === true && mc.sysOn.quiet === false && mc.sysOn.off === false && mc.off.quiet === true && mc.off.off === true, mc);
    const radarReady = await js(`!!document.querySelector('#modRadar .x-r-now') && document.querySelectorAll('#modRadar .x-rlayer').length > 1`);
    check('radar-fixture-rendered', radarReady);
    // 切 system 档：真实 applyMotion（本机/强制 reduce）
    await js(`(() => { const s = document.getElementById('motionSelect'); s.value = 'system'; s.dispatchEvent(new Event('change')); })()`);
    await wait(250);
    const sys = JSON.parse(await js(`JSON.stringify({
      cls: document.body.className,
      sweep: getComputedStyle(document.querySelector('#modRadar .x-radar-sweep')).animationName,
      halo: getComputedStyle(document.getElementById('sun'), '::after').animationName,
      reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
      lab: (document.querySelector('#modRadar .x-r-now') || {}).textContent || ''
    })`));
    await wait(1600);
    const sysLab2 = await js(`(document.querySelector('#modRadar .x-r-now') || {}).textContent || ''`);
    if (sys.reduce) {
      check('motion-system-decor-off-func-on', !/motion-quiet|motion-off/.test(sys.cls) && /motion-reduced/.test(sys.cls) && sys.sweep === 'none' && sys.halo === 'none' && sys.lab !== sysLab2,
        { sys, sysLab2 });
    } else {
      check('motion-system-nonreduce-normal', !/motion-quiet|motion-off|motion-reduced/.test(sys.cls) && sys.lab !== sysLab2, { sys, sysLab2 });
    }
    // 用户显式关闭：全部静止
    await js(`(() => { const s = document.getElementById('motionSelect'); s.value = 'off'; s.dispatchEvent(new Event('change')); })()`);
    await wait(200);
    const offA = await js(`JSON.stringify({ cls: document.body.className, lab: document.querySelector('#modRadar .x-r-now').textContent, sweep: getComputedStyle(document.querySelector('#modRadar .x-radar-sweep')).animationName })`);
    await wait(1500);
    const offB = JSON.parse(await js(`JSON.stringify({ lab: document.querySelector('#modRadar .x-r-now').textContent, sweep: getComputedStyle(document.querySelector('#modRadar .x-radar-sweep')).animationName })`));
    const offAObj = JSON.parse(offA);
    check('motion-off-stops-all', /motion-quiet/.test(offAObj.cls) && /motion-off/.test(offAObj.cls) && offAObj.sweep === 'none' && offAObj.lab === offB.lab, { offAObj, offB });
    // 恢复开启
    await js(`(() => { const s = document.getElementById('motionSelect'); s.value = 'on'; s.dispatchEvent(new Event('change')); })()`);
    await wait(220);
    const on = JSON.parse(await js(`JSON.stringify({ cls: document.body.className, sweep: getComputedStyle(document.querySelector('#modRadar .x-radar-sweep')).animationName, lab: document.querySelector('#modRadar .x-r-now').textContent })`));
    await wait(1500);
    const onLab2 = await js(`document.querySelector('#modRadar .x-r-now').textContent`);
    check('motion-on-resumes', !/motion-quiet|motion-off|motion-reduced/.test(on.cls) && on.sweep !== 'none' && on.lab !== onLab2, { on, onLab2 });

    /* 4. 跨时区 / 极昼极夜地球面板（目标城市墙钟帧） */
    const g1 = JSON.parse(await js(`(() => {
      Globe.setMode(true);
      Globe._debug.setSimTime(Date.UTC(2026, 11, 21, 3, 0, 0));
      Globe.update({ lat: 51.5074, lon: -0.1278 }, {
        time: ['2026-12-21', '2026-12-22'],
        sunrise: ['2026-12-21T08:03', '2026-12-22T08:04'],
        sunset: ['2026-12-21T15:54', '2026-12-22T15:55']
      }, 0);
      return JSON.stringify({
        sr: document.getElementById('gSunrise').textContent, ss: document.getElementById('gSunset').textContent,
        state: document.getElementById('gState').textContent, cd: document.getElementById('gCountdown').textContent,
        lab: document.getElementById('gNowLab').textContent, daylen: document.getElementById('gDaylen').textContent,
        noon: document.getElementById('gNoon').textContent, fill: document.getElementById('gFill').style.width
      });
    })()`));
    check('globe-london-wallclock', g1.sr === '08:03' && g1.ss === '15:54' && g1.state === '夜间' && /^距日出 /.test(g1.cd) && /现在 03:0\d/.test(g1.lab) &&
      g1.daylen === '昼长 7 小时 51 分' && g1.noon === '正午 11:58' && g1.fill === '0%', g1);
    const g2 = JSON.parse(await js(`(() => {
      Globe._debug.setSimTime(Date.UTC(2026, 11, 21, 0, 0, 0));
      Globe.update({ lat: 35.68, lon: 139.69 }, {
        time: ['2026-12-21', '2026-12-22'], sunrise: ['2026-12-21T06:47', '2026-12-22T06:48'], sunset: ['2026-12-21T16:32', '2026-12-22T16:33']
      }, 32400);
      return JSON.stringify({ state: document.getElementById('gState').textContent, lab: document.getElementById('gNowLab').textContent, cd: document.getElementById('gCountdown').textContent });
    })()`));
    check('globe-tokyo-timezone', g2.state === '白天 · 上午' && /现在 09:0\d/.test(g2.lab) && /^距日落 /.test(g2.cd), g2);
    const g3 = JSON.parse(await js(`(() => {
      Globe._debug.setSimTime(Date.UTC(2026, 11, 21, 12, 0, 0));
      Globe.update({ lat: 78.22, lon: 15.65 }, {
        time: ['2026-12-21', '2026-12-22'], sunrise: [null, null], sunset: [null, null]
      }, 3600);
      return JSON.stringify({
        sr: document.getElementById('gSunrise').textContent, ss: document.getElementById('gSunset').textContent,
        state: document.getElementById('gState').textContent, cd: document.getElementById('gCountdown').textContent,
        daylen: document.getElementById('gDaylen').textContent, noon: document.getElementById('gNoon').textContent,
        fill: document.getElementById('gFill').style.width
      });
    })()`));
    check('globe-polar-clean', g3.sr === '—:—' && g3.ss === '—:—' && g3.daylen === '昼长 —' && g3.noon === '正午 —:—' && g3.cd === '' && g3.fill === '0%', g3);

    /* 5. UI 文本溢出 / 夜色对比度 / 滚屏关模糊 */
    const overflow = JSON.parse(await js(`(() => {
      const sels = ['#tempRange', '.now-sun', '.ls-stat b', '.ls-stat span', '.card-title', '.x-val', '.x-sub', '.pill-sub', '.x-2col', '#srcLine'];
      const bad = [];
      for (const s of sels) {
        document.querySelectorAll(s).forEach(el => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || !el.clientWidth) return;
          if (el.scrollWidth > el.clientWidth + 1) bad.push({ s, txt: (el.textContent || '').slice(0, 30), sw: el.scrollWidth, cw: el.clientWidth });
        });
      }
      const sun = document.querySelector('.now-sun');
      return JSON.stringify({ bad, docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1, sunRects: sun ? sun.getClientRects().length : -1 });
    })()`));
    check('ui-no-text-overflow', overflow.bad.length === 0 && !overflow.docOverflow && overflow.sunRects === 1, overflow);

    const contrastRes = JSON.parse(await js(`(async () => {
      // 隐藏窗口不推进 CSS 过渡：测夜色终态前临时禁过渡，避免量到过渡起始色
      document.body.classList.add('motion-quiet');
      document.body.classList.add('night');
      await new Promise(r => setTimeout(r, 30));
      const parse = s => { const m = /rgba?\\(([^)]+)\\)/.exec(s || ''); if (!m) return null; const a = m[1].split(',').map(Number); return { r: a[0], g: a[1], b: a[2], a: a.length > 3 ? a[3] : 1 }; };
      const blend = (fg, bg) => [fg.r * fg.a + bg[0] * (1 - fg.a), fg.g * fg.a + bg[1] * (1 - fg.a), fg.b * fg.a + bg[2] * (1 - fg.a)];
      const lum = c => { const s = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]; };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const probes = [
        ['.ls-stat span', [36, 42, 86], 3.0], ['.ls-stat b', [36, 42, 86], 4.5],
        ['.x-sub', [36, 42, 86], 3.0], ['.x-adv', [36, 42, 86], 3.0],
        ['.aqi-primary', [36, 42, 86], 3.0], ['.card-title', [36, 42, 86], 4.5],
        ['#tempRange', [28, 33, 82], 3.0], ['#srcLine', [28, 33, 82], 3.0], ['#condText', [28, 33, 82], 4.5]
      ];
      const res = [];
      for (const [sel, bg, min] of probes) {
        const el = [...document.querySelectorAll(sel)].find(e => e.clientWidth > 0) || document.querySelector(sel);
        if (!el) continue;
        const fg = parse(getComputedStyle(el).color);
        if (!fg) continue;
        const eff = blend(fg, bg);
        const r = ratio(eff, bg);
        res.push({ sel, r: +r.toFixed(2), min, ok: r >= min, color: getComputedStyle(el).color });
      }
      document.body.classList.remove('night');
      document.body.classList.remove('motion-quiet');
      return JSON.stringify(res);
    })()`));
    const contrastBad = contrastRes.filter(x => !x.ok);
    check('night-contrast', contrastRes.length >= 7 && contrastBad.length === 0, { contrastRes, contrastBad });

    const blur = JSON.parse(await js(`(() => {
      const card = document.querySelector('#modGlobe');
      const before = getComputedStyle(card).backdropFilter;
      document.getElementById('widget').classList.add('scrolling');
      const during = getComputedStyle(card).backdropFilter;
      document.getElementById('widget').classList.remove('scrolling');
      const after = getComputedStyle(card).backdropFilter;
      return JSON.stringify({ before, during, after });
    })()`));
    check('scroll-blur-off', blur.before !== 'none' && blur.during === 'none' && blur.after !== 'none', blur);

    /* 6. pagehide 清理：定时器停止标志 + 订阅释放（不抛异常） */
    const cleaned = await js(`(() => { window.dispatchEvent(new Event('pagehide')); return true; })()`);
    check('pagehide-cleanup-no-throw', cleaned === true);
  } catch (e) {
    console.error('[reg-test] exception', e);
    check('exception', false, String((e && e.message) || e));
  }
  console.log(`[reg-test] summary pass=${pass} fail=${fail}`);
  app.exit(fail ? 1 : 0);
});
