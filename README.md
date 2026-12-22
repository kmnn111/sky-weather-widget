<div align="center">

<img src="docs/images/logo.png" alt="云上晴雨 Logo" width="112" height="112" />

# 云上晴雨 · SkyWeather

**抬头看天、低头看雨 —— 常驻 Windows 桌面的 Living Sky 天光玻璃天气台**  
*A Living-Sky Glass Weather Widget for Windows: Real-time Weather, Minute Precipitation, Day/Night Globe & Perpetual Calendar*

<p>
  <a href="https://github.com/kmnn111/sky-weather-widget/releases/latest">
    <img src="https://img.shields.io/github/v/release/kmnn111/sky-weather-widget?style=flat-square&logo=github&color=4F46E5&label=Release" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011-0078D6?style=flat-square&logo=windows&logoColor=white" alt="Windows 10/11" />
  <img src="https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 45" />
  <img src="https://img.shields.io/badge/UI-Living%20Sky%20Glass-F59E0B?style=flat-square" alt="Living Sky Glass" />
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/kmnn111/sky-weather-widget?style=flat-square&color=2563EB" alt="MIT License" />
  </a>
  <a href="https://github.com/kmnn111/sky-weather-widget/stargazers">
    <img src="https://img.shields.io/github/stars/kmnn111/sky-weather-widget?style=flat-square&color=F59E0B" alt="GitHub Stars" />
  </a>
</p>

<p>
  <strong>🌐 语言 / Language：</strong>
  <strong>简体中文</strong> &nbsp;|&nbsp;
  <a href="README_EN.md">English</a>
</p>

<p>
  <a href="#-为什么做-skyweather">🎯 为什么做</a> &nbsp;·&nbsp;
  <a href="#-核心特性">✨ 核心特性</a> &nbsp;·&nbsp;
  <a href="#-界面预览">📸 界面预览</a> &nbsp;·&nbsp;
  <a href="#-快速开始">🚀 快速开始</a> &nbsp;·&nbsp;
  <a href="#-数据来源与降级">🧩 数据来源</a> &nbsp;·&nbsp;
  <a href="#-ota-更新">🔄 OTA 更新</a> &nbsp;·&nbsp;
  <a href="#-常见问题">❓ 常见问题</a>
</p>

<br />

<img src="docs/images/main-window.png" alt="云上晴雨主界面 · Living Sky 天光玻璃" width="460" />

</div>

---

## 🎯 为什么做 SkyWeather？

系统自带天气小组件信息零碎、样式陈旧；手机天气 App 又需要你主动点开。**云上晴雨** 把实时天气、分钟级降水、昼夜地球、万年历和桌面吸顶小窗收进一块会呼吸的 **天光玻璃** 里，安静地待在桌面一角，抬眼就能读。

- **不是又一块死板的桌面板**：Living Sky 天光画布会随真实日出日落、当地时刻与天气状态流动——太阳暖光、月夜星点、云层飞鸟、远山薄雾，以及雨、雪、雾、雷的真实粒子氛围。
- **不用登录、不用 API Key**：国内源优先、海外源补位，国内源失败自动降级 Open-Meteo；地名搜索、IP 定位、降水雷达均开箱即用。
- **有信息密度的壁纸级组件**：主窗集成逐时预报（含 24h 趋势曲线）、七日预报、空气质量、生活指南、昼夜地球、万年历、16 张扩展卡与自定义提醒；拖到屏幕顶端还能收起为温度胶囊小窗。

| 对比维度 | 系统天气小组件 | 手机天气 App | **云上晴雨 SkyWeather** |
| :--- | :---: | :---: | :---: |
| **视觉与桌面融合** | 基础卡片，风格固定 | 好看但需要主动打开 | ✅ **Living Sky 天光玻璃 + 透明无边框常驻桌面** |
| **分钟级降水 / 雷达** | 多数缺失 | 有 | ✅ **15 分钟 × 8 槽降水 + RainViewer 卫星雷达时间轴** |
| **昼夜地球 / 万年历** | 无 | 部分有 | ✅ **真实晨昏线地球 + 农历宜忌 / 节假日 / 吉日** |
| **桌面吸顶小窗** | 无 | 无 | ✅ **拖到屏幕顶端收起为温度胶囊，桌面部件语义** |
| **多源容错** | 单一源 | 单一源 | ✅ **国内源优先 + Open-Meteo 降级 + 分段来源如实标注** |
| **免登录 / 免密钥** | 需系统账号 | 需账号 | ✅ **不收集账号、本地配置，公开数据源直连** |

---

## ✨ 核心特性

### 🌤 Living Sky 首屏与实时天气
- **天光玻璃设计**：透明无边框窗口 + 圆角裁切，白天透出桌面壁纸，日落后自动切换深靛星空夜色；太阳光晕、月相、飞鸟、飘云与远山随首屏自然滚动淡出。
- **实时实况**：温度 / 体感 / 湿度 / 风向风力 / 气压 / 能见度 / 空气质量（AQI + 6 项污染物），支持 °C / °F、蒲福风级 / km/h / m/s 同步切换。
- **首屏信息层级**：大号温度 + 天况 + 高低温 / 日落日出；右侧时钟、日期、农历与来源行；数据长文案不拆词、不挤压。
- **天气氛围粒子**：按天气码驱动晴空光尘、雨丝、雪花、雾团、雷暴闪光与夜间星空；支持「开启 / 跟随系统 / 关闭」三档动效策略。

### 🌧 分钟级降水 · 逐时 / 七日预报 · 趋势曲线
- **未来 2 小时降水**：8 个 15 分钟槽位柱状图，每槽直接标注 `0.0mm / 0mm`；智能摘要（「约 X 分钟后开始下雨 / 雨约 X 分钟后停」），无雨槽位长俏皮草芽。
- **24 小时温度与降水概率趋势**：平滑温度曲线 + 概率底柱 + 0% 数值直给 + 整点参考线 + 时间刻度，缺测数据不伪造 0°C / 0%。
- **逐时预报**：未来 24 小时横滑卡片，支持按住拖拽平移与惯性滑行；`is_day` 与天气码逐时联动图标。
- **七日预报**：高低温区间条 + 当前温度标记 + 天气描述（上午/下午转变聚合）+ 法定节假日「休 / 班」角标。

### 🌍 昼夜地球
- **真实地理投影**：内嵌手绘精度大陆轮廓与地形裁剪算法，太阳赤纬 / 时角实时计算晨昏线与夜半球分布。
- **交互操作**：鼠标拖拽 360° 旋转球体、双击复位视角、拖动底部时间进度条拨动模拟时刻。
- **真实 / 演示自转**：45 秒一圈的演示自转与 1× 恒星时真实自转一键切换；切回真实自转即全状态复位。
- **跨时区墙钟对齐**：查看境外城市时，日出日落、当前时刻、昼长、倒计时与进度条均按目标城市当地墙钟时间计算，物理晨昏线仍按真实 UTC 计算；极昼极夜自动清空旧值，不残留上一城市数据。

### 🧩 16 张扩展四联卡
按「实时增强 / 生活指数 / 日月气候 / 玩法效率」四组排列，支持设置页拖拽整组排序与单卡独立开关：

| 四联组 | 卡片 |
| :--- | :--- |
| ☀️ **实时增强** | 紫外线防护、花粉过敏、风力风向罗盘、能见度雾况 |
| 👔 **生活指数** | 穿衣指数、洗车指数、晾晒指数、感冒指数 |
| 🌗 **日月气候** | 月相与日出日落、历史今天对比（近 10 年）、周月降水统计（近 30 天）、气压趋势（24h + 3h 变化） |
| 🎮 **玩法效率** | 多城市关注、降水雷达图（RainViewer + 高德卫星底图 + 时间轴拖动/播放）、自定义天气提醒、天气卡片分享（保存 PNG / 复制到剪贴板） |

- **点击看详情**：带 ↗ 角标的数据卡点击直达 Windy / timeanddate / RainViewer 对应图层，跟随当前城市坐标，白名单域名保护。
- **分段来源悬浮卡**：鼠标悬停（或键盘聚焦）首屏「数据更新 … · 来源 …」行，天光玻璃浮卡实时展示 **实况 / 7天预报 / 空气质量 / 逐时预报 / 分钟级降水 / 官方预警** 六段来源；**悬停即显、鼠标移开立即收起**，夜色自动切换深靛玻璃。

### 📅 万年历
- 农历、干支生肖、节气、传统节日、星座、值神 / 建除 / 冲煞 / 吉神凶煞 / 物候；
- 每日宜忌与 7 类「本月吉日」检索；十二时辰吉凶；
- 中国法定节假日「休 / 班」标注（随 `lunar-javascript` 节假日数据更新）。

### 🪟 桌面体验
- **顶部吸附小窗**：拖到屏幕顶端自动收起为 248×64 温度胶囊（天气图标 + 时间 / 日期 / 农历 + 温度），悬停展开完整插件；支持多显示器、负坐标、不同 DPI 与显示器拔除后的位置恢复。
- **桌面部件语义**：置顶关闭时，吸顶小窗平时贴在所有程序窗口之后、不遮挡工作；Win+D /「显示桌面」时随壁纸层一起浮出、始终可见；置顶开启时浮于最上层。
- **托盘**：托盘图标实时显示温度（昼夜配色），悬停显示「温度 · 天气 · 城市 · 更新时间」，右键可立即刷新 / 切换城市 / 窗口置顶 / 退出。
- **提醒与播报**：气象局官方预警新增/升级、晴转雨雪雷、温差 ≥5°C 主动通知（签名去重 + 每日限额）；自定义提醒规则（降雨 / 高温 / 低温 / 紫外线 / 大风）；每天 8:00 / 20:00 天气早晚报（均可关闭）。
- **键盘操作**：`Esc` 关设置、`F5` 刷新、`Ctrl+,` 开设置、`Alt+←/→` 切换城市；可交互控件均有清晰焦点环。
- **丝滑滚动**：隐藏原生滚动条，滚轮一格约 66px 平滑跟进；支持按住拖拽惯性滚屏；滚动期间自动关闭毛玻璃模糊，停下恢复。
- **数据与稳定性**：原子写盘 + `.bak` 损坏恢复；多源全部失败时按地点复用上一份好数据并标记过期；渲染模块逐块异常隔离；IPC 主窗身份校验与频率限制；定时器 / rAF / Canvas / 网络请求按隐藏、减小窗、退出生命周期收口。

---

## 📸 界面预览

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Living Sky 主界面 · 首屏天光与实况</strong><br /><br />
      <img src="docs/images/main-window.png" alt="云上晴雨主界面" />
    </td>
    <td width="50%" align="center">
      <strong>夜色星空主题 · 日落后自动切换</strong><br /><br />
      <img src="docs/images/night-mode.png" alt="夜色星空主题" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>昼夜地球 · 逐时趋势 · 七日预报</strong><br /><br />
      <img src="docs/images/hourly-daily.png" alt="逐时趋势与七日预报" />
    </td>
    <td width="50%" align="center">
      <strong>扩展四联卡 · 雷达 / 多城市 / 提醒 / 分享</strong><br /><br />
      <img src="docs/images/extension-cards.png" alt="扩展四联卡" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>天光玻璃设置面板 · 地点 / 单位 / 窗口 / 动效 / 模块排序</strong><br /><br />
      <img src="docs/images/settings.png" alt="设置面板" />
    </td>
    <td width="50%" align="center">
      <strong>顶部吸附温度小窗 · 悬停展开完整插件</strong><br /><br />
      <img src="docs/images/dock-pill.png" alt="吸顶温度小窗" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>数据来源悬浮卡（日间）· 悬停即显、移开即收</strong><br /><br />
      <img src="docs/images/data-source-day.png" alt="数据来源悬浮卡日间" />
    </td>
    <td width="50%" align="center">
      <strong>数据来源悬浮卡（夜色）· 深夜靛玻璃自动适配</strong><br /><br />
      <img src="docs/images/data-source-night.png" alt="数据来源悬浮卡夜色" />
    </td>
  </tr>
</table>

---

## 🚀 快速开始

### 1. 下载安装

前往 [**Releases 页面**](https://github.com/kmnn111/sky-weather-widget/releases/latest) 下载最新版本：

- **`SkyWeather-Setup-1.1.5.exe`**：Windows 10 / 11 x64 安装包（NSIS，可选安装目录，创建桌面与开始菜单快捷方式）。

> [!NOTE]
> 本项目当前采用**无代码签名构建**，Windows SmartScreen 首次运行可能提示「Windows 已保护你的电脑」——点击「更多信息 → 仍要运行」即可；OTA 完整性依赖 `latest.yml` 的 SHA-512 与大小校验。

### 2. 首次使用

1. 安装并启动后，程序常驻系统托盘并显示天气主窗；
2. 首次运行默认根据 IP 自动定位；也可点击左上角地点胶囊，搜索并添加任意城市 / 区县，或在设置中开启「使用当前位置（自动定位）」；
3. 点击右上角 `×` 仅隐藏到托盘（不会退出）；退出请通过托盘右键菜单或设置页「退出程序」；
4. 拖动窗口到屏幕顶端即可自动收起为吸顶温度小窗，拖离顶部恢复完整插件。

### 3. 环境要求

- Windows 10 / 11 x64
- 需要网络访问天气与地图数据源（国内源优先，海外源自动兜底）
- 无需安装任何运行时、账号或 API Key

---

## 🧩 数据来源与降级

所有来源均为免密钥公开接口，界面「来源」行按分段如实标注：

| 分段 / 能力 | 数据来源 | 说明 |
| :--- | :--- | :--- |
| 实况 / 官方预警 / 生活指数 | 中国天气网（d1 / toy1） | 国内优先；`dataSK / alarmDZ / dataZS` 解析 |
| 花粉过敏（国内定性兜底） | 中国天气网（`dataZS` 过敏指数） | Open-Meteo 花粉无有效数值时展示 `ag_hint` 等级与 `ag_des_s` 建议，仅作定性提示，不伪装成 `粒/m³` 数值 |
| 7 天预报 / 日出日落 / 空气 PM | itboy 天气聚合 | 国内补充源，与 Open-Meteo 按日期对齐覆盖 |
| 逐时 / 分钟级 / UV / 花粉 / 历史归档 | Open-Meteo | 国内无免密钥字段的海外补充源；失败自动降级 |
| 空气质量完整分项 | Open-Meteo Air Quality + 国内 PM | 中国 AQI（GB 3095-2012）本地计算，缺失不误报 |
| 地名搜索 / 逆地理 | OpenStreetMap Nominatim + Open-Meteo Geocoding | 双源并行合并 + 中文/拼音召回排序 |
| IP 定位 | ip-api + pconline + ipwho.is | 三源投票取最深名字链，再按名字精化到区县 / 街道 |
| 降水雷达 | RainViewer | 回波帧 + 时间轴拖动 / 播放，底图来自高德卫星瓦片 |
| 万年历 / 节假日 | lunar-javascript | 农历、宜忌、节气、法定节假日「休 / 班」 |

- **降级链路**：国内源失败 → 自动回落 Open-Meteo；Open-Meteo 天气失败 → 国内实况/7天仍可单独成图；全部失败 → 同地点上一份好数据带「已过期」标记续用。
- **花粉过敏兜底**：优先展示 Open-Meteo 花粉浓度（桤木 / 桦树 / 草 / 豚草，任意有效子集均可渲染）；该区域无花粉数值时回退中国天气网 `dataZS` 过敏指数（极不易发～极易发 + 防护建议，仅定性展示）；两者皆无时区分「该地区暂无花粉监测 / 暂无覆盖」与「花粉数据暂不可用 / 数据缺失」。
- **缺测与真实零值**：`null / undefined / NaN` 统一显示 `--` 或「暂无数据」，与真实 `0°C / 0mm / 0% / 0m 能见度` 严格区分，不伪造数据。
- **隐私**：无账号体系、无遥测上报；所有配置保存在本地 Electron `userData` 目录（`settings.json` + `.bak` 备份），天气/地名/雷达仅向上述公开数据源发起请求。

---

## 🔄 OTA 更新

客户端内置 GitHub Releases 通用更新源：

- 启动约 30 秒后首检，之后每 4 小时检查一次；发现新版本弹横幅提醒（也可在 设置 → 软件更新 手动检查 / 自定义 HTTPS 更新源，本地调试允许 `localhost` HTTP）；
- 点击「立即更新」后台下载，完成后提示「立即重启」安装；`electron-updater` 校验 `latest.yml` 中的 SHA-512 与文件大小；
- **无签名模式（v1.1.4 起）**：不进行代码签名、不写入 `publisherName`、运行时不强制 Authenticode 验签。完整性由 HTTPS 传输 + `latest.yml` SHA-512 保证；

### 发布新版本

```powershell
# 1) 更新 package.json / package-lock.json 版本号
# 2) 本地生成可上传的 ASCII 三件套（不上传、不创建 Release）
npm run build:release
```

产物位于 `dist-gh/`：

| 文件 | 说明 |
| :--- | :--- |
| `latest.yml` | 更新元数据（version / path / sha512 / size / releaseDate） |
| `SkyWeather-Setup-x.y.z.exe` | 安装包本体（ASCII 文件名，GitHub `releases/latest/download` 直链不 404） |
| `SkyWeather-Setup-x.y.z.exe.blockmap` | 差分更新块映射（可选，缺失回退全量下载） |

`build-release.js` 会自动校验 `latest.yml` 与安装包的版本 / ASCII 文件名 / path / size / SHA-512 完全一致，并显式清除签名环境变量、剥离 `publisherName`，确保产出为一致的无签名三件套。

> [!IMPORTANT]
> 历史兼容说明：`v1.1.3` 曾是未签名但带 `publisherName` 强制验签的构建，已安装 `v1.1.3` 的客户端无法自动 OTA 到无签名的 `v1.1.4+`，需要手动下载安装一次 `v1.1.4`；`v1.1.2` 及更早客户端可直接自动更新到 `v1.1.4`。

---

## 🛠 从源码运行与构建

开发环境要求：Windows 10 / 11 x64、Node.js ≥ 22.12（Electron 45 要求）、npm。

```powershell
git clone https://github.com/kmnn111/sky-weather-widget.git
cd sky-weather-widget

npm install          # 安装依赖（Electron 45 / electron-builder / koffi / lunar-javascript）
npm start            # 开发运行
npm test             # 统一全量回归（单元 + probe + 离线渲染回归 + --shot 系列）

npm run build:release  # 无签名 OTA 三件套 → dist-gh/
npm run dist           # 本地中文名安装包 → dist/云上晴雨天气台-Setup-x.y.z.exe
npm run pack           # 免安装目录 → dist/win-unpacked/
```

> [!TIP]
> 若使用 npm 12+ 且首次安装后缺少 `node_modules/electron/dist`（npm 默认拦截部分 lifecycle script），执行一次 `node node_modules/electron/install.js` 即可补齐 Electron 二进制。

### 测试矩阵

```powershell
node scripts/run-tests.js all          # 全量：unit + probes + e2e
node scripts/run-tests.js unit         # 仅 node:test 单元（离线，30 条）
node scripts/run-tests.js probes       # probe-cn / probe-geo / probe-net / probe-ext
node scripts/run-tests.js e2e          # probe-regression + --shot-security + --shot 系列
node scripts/run-tests.js e2e --offline # 不依赖网络与桌面手势（离线渲染回归 + 安全自检）
```

当前覆盖：单元 30 条、离线真实渲染回归 24 条（布局 / 来源悬浮卡 / 零值 / 动效三档 / 跨时区地球 / 导出与清理）、既有 probe（cn / geo / net / ext）与 `--shot` / `--shot-globe` / `--shot-dock` / `--shot-update` / `--shot-security` 全套 Electron 自检。

---

## ❓ 常见问题

<details>
<summary><strong>1. 鼠标移到「数据更新」上没看到来源，或来源内容不对？</strong></summary>

把鼠标移到首屏右侧的 **「数据更新 … · 来源 … ⓘ」** 行上（无需点击），会弹出玻璃悬浮卡列出六段来源；鼠标移开立即收起。若显示「数据已过期，正在重试」或某段显示「暂无数据」，说明对应数据源暂时失败：可按 `F5` 刷新、检查网络，或在仓库根目录运行 `node probe-net.js` 诊断各数据源可达性。

</details>

<details>
<summary><strong>2. 顶到屏幕顶端的温度小窗找不到了 / 多显示器位置不对？</strong></summary>

1. 设置 → 窗口 确认开启 **「顶部吸附」**；
2. 吸顶小窗平时在普通程序窗口**后面**（桌面部件语义），不会遮挡浏览器；按 `Win + D` 或任务栏右下角「显示桌面」时会随壁纸浮出；
3. 想要它一直压在其它程序上面，请开启 **「窗口置顶显示」**；
4. 小窗位置按「显示器 ID + 相对位置」记忆，支持负坐标副屏、DPI / 分辨率变化与显示器拔除后的自动回屏；若刚换过显示器布局，拖到目标屏幕顶部重新吸附一次即可更新记忆。

</details>

<details>
<summary><strong>3. 降水雷达帧不动 / 想要减少动画？</strong></summary>

设置 → 动效 提供三档：
- **开启（默认）**：始终播放，不受系统设置影响；
- **跟随系统**：系统开启「减少动态效果」时，仅关闭光晕、飞鸟、粒子、卡面扫光等**装饰动画**，保留雷达回波帧轮播、地球、进度条等**功能性动画**；
- **关闭**：全部静止（含雷达扫掠与帧轮播）。

另外雷达卡在模块被关掉或窗口隐藏/收起时会自动停表，不会后台空转。

</details>

<details>
<summary><strong>4. 在线更新失败、提示无法检查更新或想升级旧版本？</strong></summary>

1. 检查网络能否访问 `github.com`；设置 → 软件更新 可手动检查或更换 HTTPS 更新源（本地调试支持 `http://127.0.0.1 / localhost`）；
2. 若你安装过 **v1.1.3**：该版本内置了旧版 `publisherName` 验签，无法自动 OTA 到无签名的 `v1.1.4+`，请手动下载安装一次最新版 Release；
3. 无签名构建首次运行可能触发 SmartScreen 提示，选择「更多信息 → 仍要运行」即可；更新包完整性仍会校验 `latest.yml` 的 SHA-512 与大小。

</details>

<details>
<summary><strong>5. 天气数据准不准？多个来源为什么数字略有差异？</strong></summary>

实况 / 7 天 / 官方预警优先采用国内源（中国天气网、itboy 聚合），逐时 / 分钟级降水 / UV / 花粉 / 历史气候由 Open-Meteo 补充；Open-Meteo 花粉无覆盖时使用中国天气网 `dataZS` 过敏指数做定性兜底。不同气象模型的观测点与更新时间不同，界面会按分段如实标注来源，并在悬浮卡中给出每段明细。涉及出行与安全决策时请以当地气象台官方预警为准。

</details>

<details>
<summary><strong>6. 开发时 Electron 启动失败或提示缺少二进制？</strong></summary>

确认 Node.js ≥ 22.12，并执行 `node node_modules/electron/install.js` 补下载 Electron 45 二进制；Windows 上 Electron 需要可交互桌面会话运行（无桌面 / 纯 SSH 服务会话无法创建透明窗口）。

</details>

---

## 📁 目录结构

```
sky-weather-widget/
├── main.js                    # 主进程：窗口 / 吸顶小窗 / 托盘 / OTA / IPC 安全边界
├── preload.js                 # contextBridge 桥接（事件订阅返回解绑函数）
├── geo.js / cn-source.js      # 地名解析与双源搜索 / 国内天气源归一化与合并
├── ext-guard.js               # 外链白名单与安全打开
├── lib/                       # 纯逻辑：IPC 校验限流 / keyed inflight / 多屏几何 / 归档日期 / latest.yml 校验
├── renderer/
│   ├── index.html             # 天光主窗 / 设置面板 / 来源悬浮卡挂载点
│   ├── living-sky.css         # Living Sky 天光玻璃视觉、夜色、悬浮卡
│   ├── styles.css             # 卡片 / 扩展四联卡 / 动画与性能兜底
│   ├── app.js                 # 主界面渲染、单位、滚动、来源悬浮卡交互
│   ├── extra.js               # 16 张扩展卡、降水雷达、提醒、分享卡
│   ├── globe.js / fx.js       # 昼夜地球 / 天气粒子与天空氛围
│   ├── weather.js / lunar.js  # 天气码 / AQI / 生活指数 / 万年历
│   └── icons.js               # 天气 SVG 图标
├── assets/                    # 应用图标与字体
├── docs/images/               # README 预览与界面截图
├── tests/unit/                # node:test 单元回归
├── probe-*.js                 # 国内源 / 地名 / 网络 / 扩展渲染 / 离线回归探针
├── scripts/run-tests.js       # 统一测试入口（npm test）
├── scripts/build-release.js   # 无签名 ASCII 发布三件套 + latest.yml 校验
├── fake-ota-server.js         # 本地假 OTA 源（更新链路自检）
└── package.json               # v1.1.5 · Electron ^45.1.0
```

---

## 🙏 致谢与协议

- [Open-Meteo](https://open-meteo.com/) — 逐时 / 分钟级 / 空气质量 / 花粉 / 历史归档开放天气 API
- [中国天气网](http://www.weather.com.cn/) & [itboy 天气聚合](http://t.weather.itboy.net/) — 国内实况、预报、预警、过敏指数与生活指数
- [OpenStreetMap Nominatim](https://nominatim.org/) — 地名搜索与逆地理编码
- [RainViewer](https://www.rainviewer.com/) — 降水雷达回波帧
- 高德地图 — 雷达卡卫星底图瓦片
- [lunar-javascript](https://github.com/6tail/lunar-javascript) — 农历、宜忌、节气与节假日数据
- [Electron](https://www.electronjs.org/) / [electron-builder](https://www.electron.build/) / [electron-updater](https://www.electron.build/auto-update) — 桌面壳、安装包与 OTA
- 字体：HarmonyOS Sans SC（授权见 `assets/fonts/LICENSE-HarmonyOS-Sans.txt`）
- 感谢许斌对数据来源显示、搜索定位与稳定性提出的持续反馈

本项目基于 [MIT License](LICENSE) 开源；天气与地图数据版权归各数据提供方所有，仅供个人学习与日常参考。

<div align="center">
  <br />
  如果这朵桌面上的天光让你的每次抬头都更舒服一点，欢迎点亮一颗 ⭐ <strong>Star</strong> 支持！
</div>
