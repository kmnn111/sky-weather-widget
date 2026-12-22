'use strict';
/**
 * 天气源合并纯逻辑（可被 tests/unit 直接 require，不依赖 Electron / 网络）：
 * - cnFallbackWeather：Open-Meteo 天气不可用时，用国内源构造最小同构骨架
 *   （缺测字段保持 null，绝不补 0 伪造「0°C 晴」；国内源默认东八区）
 * - buildDomesticAir：Open-Meteo 空气质量失败时，用 cn.air（itboy PM2.5/PM10）构造兜底
 * - buildWeatherFromSources：w/q 反向降级 + cnSrc.mergeCn 合并 + sources 如实标注
 */

const NULLABLE_CURRENT = [
  'temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
  'wind_speed_10m', 'wind_direction_10m', 'pressure_msl', 'weather_code'
];

// 与 Weather.numOrNull 同口径：真实 0 保留，null/undefined/空串/boolean/NaN 视为缺测
const numOrNull = v => (v !== null && v !== undefined && v !== '' && typeof v !== 'boolean'
  && Number.isFinite(Number(v))) ? Number(v) : null;

function cnFallbackWeather(cn) {
  const src = (cn && cn.current) || {};
  const c = Object.assign({}, src);
  for (const k of NULLABLE_CURRENT) c[k] = numOrNull(c[k]);
  if (c.is_day == null) c.is_day = 1;
  return {
    current: c,
    daily: (cn && cn.daily) || {
      time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], sunrise: [], sunset: []
    },
    hourly: {
      time: [], weather_code: [], temperature_2m: [], apparent_temperature: [],
      precipitation_probability: [], precipitation: [], is_day: [], uv_index: [],
      wind_speed_10m: [], wind_direction_10m: [], relative_humidity_2m: [], visibility: [],
      cloud_cover_low: [], cloud_cover_mid: [], cloud_cover_high: [], pressure_msl: []
    },
    minutely_15: null,
    utc_offset_seconds: 28800,
    timezone: 'Asia/Shanghai'
  };
}

function buildDomesticAir(cn) {
  if (!cn || !cn.air) return null;
  return {
    current: { pm2_5: numOrNull(cn.air.pm2_5), pm10: numOrNull(cn.air.pm10) },
    hourly: { time: [] }
  };
}

/**
 * 统一处理天气/空气兜底与来源标注。
 * @param {object|null} omW Open-Meteo 天气预报（失败返回 null）
 * @param {object|null} omAir Open-Meteo 空气质量（失败返回 null）
 * @param {object|null} cn 国内源 cnSrc.fetchCn 结果
 * @param {Function} mergeCn cnSrc.mergeCn
 * @returns {{w: object|null, q: object|null, sources: object|null, omOK: boolean}}
 */
function buildWeatherFromSources(omW, omAir, cn, mergeCn) {
  const omOK = !!omW;
  let w = omW || null;
  let q = omAir || null;

  // 反向降级：OM 天气不可用但国内源有实况/7 天时仍可单独出图
  if (!w && cn && (cn.current || cn.daily)) w = cnFallbackWeather(cn);
  // OM 空气质量失败/超时（但 OM 天气可能成功）：仍用国内 itboy PM 构造兜底 q
  if (!q && cn && cn.air) q = buildDomesticAir(cn);
  if (!w) return { w: null, q, sources: null, omOK };

  const sources = mergeCn(w, q, cn);
  if (!omOK) {
    // 没有 OM 天气就别把逐时/分钟级/缺失段标成 Open-Meteo
    sources.hourly = '暂不可用';
    sources.minutely = '暂不可用';
    if (!cn || !cn.current) sources.current = '暂不可用';
    if (!cn || !cn.daily) sources.daily = '暂不可用';
  }
  // 空气源如实标注：只要 OM 空气接口失败，无论 OM 天气是否成功都不得保留 Open-Meteo
  if (!omAir) sources.air = cn && cn.air ? 'itboy 聚合（仅 PM）' : '暂不可用';

  return { w, q, sources, omOK };
}

module.exports = { cnFallbackWeather, buildDomesticAir, buildWeatherFromSources };
