'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cnFallbackWeather, buildDomesticAir, buildWeatherFromSources } = require('../../lib/weather-core.js');
const cn = require('../../cn-source.js');
const { attachCityCode } = require('../../geo.js');

test('H3 cnFallbackWeather：缺测字段保持 null（不伪造 0°C 晴），并含东八区时区', () => {
  const fb = cnFallbackWeather({ current: {}, daily: null });
  for (const k of ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
    'wind_speed_10m', 'wind_direction_10m', 'pressure_msl', 'weather_code']) {
    assert.equal(fb.current[k], null, k + ' 缺测必须保持 null');
  }
  assert.equal(fb.utc_offset_seconds, 28800);
  assert.equal(fb.timezone, 'Asia/Shanghai');
  assert.equal(fb.minutely_15, null);
  assert.deepEqual(fb.hourly.time, []);
  assert.equal(fb.daily.time.length, 0);
  // 真实 0 值保留，不因 falsy 被清掉
  const zero = cnFallbackWeather({
    current: {
      temperature_2m: 0, apparent_temperature: 0, relative_humidity_2m: 0,
      wind_speed_10m: 0, wind_direction_10m: 0, pressure_msl: 0, weather_code: 0
    }
  });
  for (const k of ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
    'wind_speed_10m', 'wind_direction_10m', 'pressure_msl', 'weather_code']) {
    assert.equal(zero.current[k], 0, k + ' 真实 0 应保留');
  }
  assert.equal(cnFallbackWeather(null).current.temperature_2m, null);
});

test('H2 buildWeatherFromSources：OM 天气成功 + 空气失败仍用 itboy PM 兜底，sources.air 如实标注', () => {
  const omW = {
    utc_offset_seconds: 28800,
    current: { temperature_2m: 20, weather_code: 0, is_day: 1 },
    daily: {
      time: ['2026-12-22'], weather_code: [0], temperature_2m_max: [22],
      temperature_2m_min: [10], sunrise: ['2026-12-22T06:50'], sunset: ['2026-12-22T17:00']
    },
    hourly: { time: [] }
  };
  const cnData = {
    current: { temperature_2m: 21 },
    daily: null,
    air: { pm2_5: 35, pm10: 60 },
    alerts: []
  };
  const merged = buildWeatherFromSources(omW, null, cnData, cn.mergeCn);
  assert.equal(merged.w, omW, 'OM 天气成功时保留其主体');
  assert.deepEqual(merged.q, { current: { pm2_5: 35, pm10: 60 }, hourly: { time: [] } });
  assert.equal(merged.sources.air, 'itboy 聚合（仅 PM）');
  assert.equal(merged.sources.current, '中国天气网');
  assert.equal(merged.sources.daily, 'Open-Meteo', '国内无 daily 时不得虚标 itboy');

  // cn.air 也没有时：空气来源必须如实为暂不可用，不能保留 Open-Meteo
  const noAir = buildWeatherFromSources(omW, null, null, cn.mergeCn);
  assert.equal(noAir.q, null);
  assert.equal(noAir.sources.air, '暂不可用');

  // OM 空气质量成功：不被降级覆盖，仍按合并结果标注
  const omAir = { current: { pm2_5: 10, pm10: 20 }, hourly: { time: [] } };
  const both = buildWeatherFromSources(omW, omAir, { air: { pm2_5: 35, pm10: 60 } }, cn.mergeCn);
  assert.equal(both.sources.air, 'itboy 聚合 + Open-Meteo');
  const omOnly = buildWeatherFromSources(omW, omAir, null, cn.mergeCn);
  assert.equal(omOnly.sources.air, 'Open-Meteo');

  // OM 天气失败：国内源走 cnFallbackWeather（带东八区偏移、缺测不补 0）
  const fallback = buildWeatherFromSources(null, null, cnData, cn.mergeCn);
  assert.equal(fallback.w.utc_offset_seconds, 28800);
  assert.equal(fallback.w.current.weather_code, null);
  assert.equal(fallback.w.current.apparent_temperature, null);
  assert.equal(fallback.sources.air, 'itboy 聚合（仅 PM）');
});

test('H2 buildDomesticAir：仅在国内 PM 存在时构造兜底 q', () => {
  assert.equal(buildDomesticAir(null), null);
  assert.equal(buildDomesticAir({}), null);
  assert.deepEqual(buildDomesticAir({ air: { pm2_5: 0, pm10: 12 } }),
    { current: { pm2_5: 0, pm10: 12 }, hourly: { time: [] } });
});

test('H4 attachCityCode：按名称回填 code，同名异地冲突不误标，不原地改对象', () => {
  const meta = { code: '101210403', name: '慈溪', pinyin: 'Cixi', province: '浙江' };
  const list = [
    { name: '慈溪', admin1: '浙江省', lat: 30.17, lon: 121.26 },
    { name: '慈溪', admin1: '安徽省', lat: 30.5, lon: 117.0 },
    { name: '宁波', admin1: '浙江省', lat: 29.87, lon: 121.55 },
    { name: '慈溪', admin1: '', lat: 30.2, lon: 121.3 }
  ];
  const out = attachCityCode(list, meta);
  assert.equal(out[0].code, '101210403');
  assert.equal(out[1].code, undefined, '省份冲突的同名小村不能打上慈溪城市码');
  assert.equal(out[2].code, undefined, '非匹配名称不回落');
  assert.equal(out[3].code, '101210403', '候选无省级信息时按名称匹配回填');
  assert.equal(list[0].code, undefined, '不修改原数组对象（避免污染缓存）');
  assert.equal(attachCityCode(list, null), list);
  assert.equal(attachCityCode(list, { code: '', name: '慈溪' }), list);
});

test('H8/H12 hasWeatherData：缺有效天气码/描述不再伪造 WMO 3（阴）', () => {
  assert.equal(cn.hasWeatherData(null), false);
  assert.equal(cn.hasWeatherData({}), false);
  assert.equal(cn.hasWeatherData({ weathercode: '   ', weather: '' }), false);
  assert.equal(cn.hasWeatherData({ weathercode: 'd00' }), true);
  assert.equal(cn.hasWeatherData({ weather: '晴' }), true);
  const n = cn.normalize({ sk: { cityname: '测试', temp: '20', weathercode: '', weather: '' } }, null);
  assert.equal(n.current.temperature_2m, 20);
  assert.equal('weather_code' in n.current, false, '缺天气信号时不写 weather_code');
});
