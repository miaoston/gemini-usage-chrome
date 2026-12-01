<div align="center">
  <img src="icons/icon.svg" width="128" height="128" alt="Gemini Usage Glance Logo" />
  <h1>✨ Gemini Usage Glance</h1>
  <p><strong>5-hour & weekly Gemini quota right inside chat.</strong></p>
  <p>在 Gemini 聊天页右上角速览 5 小时用量与本周额度。</p>
  <p>
    <img alt="Chrome Extension" src="https://img.shields.io/badge/Chrome%20Extension-MV3-4285F4?logo=googlechrome&logoColor=white">
    <img alt="Vanilla JS" src="https://img.shields.io/badge/Vanilla%20JS-Zero%20Deps-F7DF1E?logo=javascript&logoColor=black">
    <img alt="Permissions" src="https://img.shields.io/badge/Permissions-None-34A853">
    <img alt="i18n" src="https://img.shields.io/badge/i18n-EN%20%2F%20%E4%B8%AD%E6%96%87-8AB4F8">
  </p>
  <p>
    <a href="#english">English</a> · <a href="#简体中文">简体中文</a>
  </p>
</div>

<div align="center">
  <img src="assets/preview.png" width="380" alt="Preview" />
</div>

---

<a id="english"></a>
## English

- **Quota & Pace**: The pill shows usage; expand for remaining quota, reset time, live countdown, and manual refresh. Each bar marks even-pace remaining quota across the 5-hour or 7-day window — falling below it shows the gap (in pp) and estimated time to depletion.
- **Native Theme & Alerts**: Matches Gemini's rendered dark/light theme automatically; highlights at **≥ 75%** (amber) and **≥ 90%** (red).
- **EN / 中文 Toggle**: Switch language in one click from the panel header.
- **Zero Permissions**: Pure MV3 content script. Fetches `/usage` same-origin every ~5 min while visible; stays in memory, no background tabs, no tracking.

### Install

1. `git clone https://github.com/miaoston/gemini-usage-chrome.git`
2. Open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select this folder.
3. Reload [gemini.google.com](https://gemini.google.com/app).

---

<a id="简体中文"></a>
## 简体中文

- **额度与消耗节奏**：折叠显示已用比例，展开显示剩余额度、重置时间、倒计时及手动刷新；进度条刻度标出 5 小时 / 7 天匀速应剩比例，低于刻度时提示超额百分点并估算耗尽时间。
- **自适应主题与预警**：自动跟随 Gemini 页面实际深浅色；用量 **≥ 75%** 琥珀黄提醒，**≥ 90%** 红色预警。
- **中英文切换**：面板顶部一键切换 `EN` / `中`。
- **零权限零依赖**：纯原生 MV3 扩展，页面可见时约每 5 分钟同源读取 `/usage` 额度数据，仅驻留内存，不弹后台标签页，不上传任何数据。

### 安装

1. `git clone https://github.com/miaoston/gemini-usage-chrome.git`
2. 打开 `chrome://extensions` → 开启 **开发者模式** → **加载已解压的扩展程序** → 选择本目录。
3. 刷新 [gemini.google.com](https://gemini.google.com/app) 即可。
