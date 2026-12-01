(() => {
  const REFRESH_INTERVAL_MS = 5 * 60_000;
  const WINDOW_MS = { current: 5 * 3_600_000, weekly: 7 * 24 * 3_600_000 };
  const LANG_KEY = "gemini-usage-panel:lang";
  const GITHUB_URL = "https://github.com/miaoston/gemini-usage-chrome";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const GITHUB_PATH = "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z";

  const COPY = {
    zh: {
      title: "Gemini 用量",
      periods: { current: ["5 小时已用", "5 小时剩余"], weekly: ["本周已用", "本周剩余"] },
      refresh: "刷新用量",
      langBadge: "EN",
      langSwitch: "Switch to English",
      github: "GitHub 仓库",
      usagePage: "官方用量页",
      loading: "正在更新…",
      unavailable: "暂时读不到用量"
    },
    en: {
      title: "Gemini Usage",
      periods: { current: ["5h used", "5-hour remaining"], weekly: ["Week used", "Weekly remaining"] },
      refresh: "Refresh usage",
      langBadge: "中",
      langSwitch: "切换到中文",
      github: "GitHub repository",
      usagePage: "Usage page",
      loading: "Updating…",
      unavailable: "Usage unavailable"
    }
  };

  let lang = (() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "zh" || saved === "en") return saved;
    } catch {}
    const hint = getGeminiRoute(location.href)?.language || document.documentElement.lang || navigator.language || "en";
    return /^zh\b/i.test(hint) ? "zh" : "en";
  })();

  const host = document.createElement("gemini-usage-panel");
  const shadow = host.attachShadow({ mode: "open" });
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host {
      all: initial;
      position: fixed;
      inset: 72px clamp(12px, 2vw, 20px) auto auto;
      z-index: 1000;
      color-scheme: light;
      --pill-bg: light-dark(rgba(255, 255, 255, 0.66), rgba(30, 31, 32, 0.58));
      --panel-bg: light-dark(rgba(255, 255, 255, 0.74), rgba(28, 30, 33, 0.66));
      --border: light-dark(rgba(15, 23, 42, 0.1), rgba(255, 255, 255, 0.12));
      --border-hover: light-dark(rgba(15, 23, 42, 0.2), rgba(255, 255, 255, 0.22));
      --divider: light-dark(rgba(15, 23, 42, 0.08), rgba(255, 255, 255, 0.08));
      --hover: light-dark(rgba(15, 23, 42, 0.06), rgba(255, 255, 255, 0.09));
      --track: light-dark(rgba(15, 23, 42, 0.08), rgba(255, 255, 255, 0.1));
      --text: light-dark(#1f1f1f, #e3e3e3);
      --text-2: light-dark(#444746, #c4c7c5);
      --muted: light-dark(#6c727a, #8e918f);
      --accent: light-dark(#1a73e8, #8ab4f8);
      --warn: light-dark(#c76b00, #f6c96c);
      --high: light-dark(#d93025, #f28b82);
      color: var(--text);
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    :host([data-theme="dark"]) { color-scheme: dark; }
    * { box-sizing: border-box; }
    details { position: relative; }
    summary {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      height: 32px;
      padding: 0 10px 0 12px;
      background: var(--pill-bg);
      backdrop-filter: blur(18px) saturate(180%);
      border: 1px solid var(--border);
      border-radius: 999px;
      box-shadow:
        inset 0 1px 0 light-dark(rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0.08)),
        0 2px 10px light-dark(rgba(15, 23, 42, 0.07), rgba(0, 0, 0, 0.32));
      cursor: pointer;
      list-style: none;
      white-space: nowrap;
      user-select: none;
      transition: border-color 150ms ease;
    }
    summary::-webkit-details-marker { display: none; }
    summary:hover, details[open] > summary { border-color: var(--border-hover); }
    .brief { display: inline-flex; align-items: baseline; gap: 5px; font-size: 12px; }
    .brief-label { color: var(--muted); }
    .brief-value { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
    .brief[data-level="warn"] .brief-value { color: var(--warn); }
    .brief[data-level="high"] .brief-value { color: var(--high); }
    .sep { width: 1px; height: 12px; background: var(--divider); flex: none; }
    .chevron {
      display: inline-flex;
      color: var(--muted);
      margin-inline-start: -1px;
      transition: transform 180ms ease, color 150ms ease;
    }
    summary:hover .chevron, details[open] > summary .chevron { color: var(--text-2); }
    details[open] > summary .chevron { transform: rotate(180deg); }

    .panel {
      position: absolute;
      inset: calc(100% + 8px) 0 auto auto;
      width: min(292px, calc(100vw - 24px));
      max-height: calc(100dvh - 124px);
      overflow-y: auto;
      padding: 14px 16px 13px;
      background: var(--panel-bg);
      backdrop-filter: blur(22px) saturate(180%);
      border: 1px solid var(--border);
      border-radius: 16px;
      box-shadow:
        inset 0 1px 0 light-dark(rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0.08)),
        0 14px 34px light-dark(rgba(15, 23, 42, 0.12), rgba(0, 0, 0, 0.48)),
        0 2px 6px light-dark(rgba(15, 23, 42, 0.04), rgba(0, 0, 0, 0.24));
      transform-origin: top right;
    }
    details[open] > .panel { animation: panel-in 160ms cubic-bezier(0.2, 0.8, 0.2, 1); }
    header, .quota-head, .quota-meta, footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }
    header { margin-block-end: 14px; }
    h2 { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0.01em; }
    .actions { display: inline-flex; align-items: center; gap: 2px; margin-inline-end: -5px; }
    .icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      padding: 0;
      background: transparent;
      color: var(--muted);
      border: none;
      border-radius: 999px;
      text-decoration: none;
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
      user-select: none;
      transition: background-color 150ms ease, color 150ms ease;
    }
    .icon-btn:hover { background: var(--hover); color: var(--text); }
    .icon-btn[aria-disabled="true"] { cursor: wait; opacity: 0.72; }
    .icon-btn[aria-disabled="true"] svg { animation: spin 0.9s linear infinite; }

    .quota { --bar: var(--accent); --val: var(--text); --cd: var(--text-2); }
    .quota[data-level="warn"] { --bar: var(--warn); --val: var(--warn); --cd: var(--warn); }
    .quota[data-level="high"] { --bar: var(--high); --val: var(--high); --cd: var(--high); }
    .quota + .quota {
      margin-block-start: 14px;
      padding-block-start: 14px;
      border-top: 1px solid var(--divider);
    }
    .quota-head { align-items: baseline; }
    .quota-label { font-size: 13px; font-weight: 500; color: var(--text-2); }
    .quota-value {
      font-size: 18px;
      font-weight: 600;
      line-height: 1.15;
      letter-spacing: -0.02em;
      color: var(--val);
      font-variant-numeric: tabular-nums;
    }
    .track {
      position: relative;
      height: 5px;
      margin-block: 9px 8px;
      border-radius: 999px;
      background: var(--track);
      overflow: hidden;
    }
    .fill {
      height: 100%;
      width: 0%;
      border-radius: inherit;
      background: var(--bar);
      transition: width 320ms cubic-bezier(0.2, 0.8, 0.2, 1), background-color 200ms ease;
    }
    .pace-mark {
      position: absolute;
      inset-block: 0;
      width: 3px;
      background: light-dark(#137849, #77d6a2);
      box-shadow: 0 0 0 1px var(--panel-bg);
    }
    .quota[data-over] .pace-mark { background: var(--high); }
    .pace-note { margin-top: 5px; font-size: 12px; color: var(--text-2); }
    .pace-note:empty { display: none; }
    .quota-meta {
      flex-wrap: wrap;
      gap: 2px 8px;
      font-size: 12px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .quota-meta span:empty { display: none; }
    .countdown { color: var(--cd); font-weight: 500; white-space: nowrap; }

    footer {
      margin-block-start: 14px;
      padding-block-start: 11px;
      border-top: 1px solid var(--divider);
      font-size: 11.5px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    footer a {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      flex: none;
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      text-decoration: none;
      padding: 2px 6px;
      margin-inline-end: -6px;
      border-radius: 6px;
      transition: background-color 150ms ease, color 150ms ease;
    }
    footer a:hover { background: var(--hover); color: var(--text); }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    @keyframes panel-in {
      from { opacity: 0; transform: translateY(-4px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition: none !important; }
    }
  `);
  shadow.adoptedStyleSheets = [styles];

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...children);
    return node;
  }

  function svg(size, paths, filled = false) {
    const icon = document.createElementNS(SVG_NS, "svg");
    icon.setAttribute("width", size);
    icon.setAttribute("height", size);
    icon.setAttribute("viewBox", "0 0 16 16");
    icon.setAttribute("fill", filled ? "currentColor" : "none");
    icon.setAttribute("aria-hidden", "true");
    for (const d of paths) {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      if (filled) {
        p.setAttribute("fill-rule", "evenodd");
      } else {
        p.setAttribute("stroke", "currentColor");
        p.setAttribute("stroke-width", "1.6");
        p.setAttribute("stroke-linecap", "round");
        p.setAttribute("stroke-linejoin", "round");
      }
      icon.append(p);
    }
    return icon;
  }

  const periods = ["current", "weekly"].map(period => {
    const briefLabel = el("span", { class: "brief-label" });
    const amount = el("b", { class: "brief-value" });
    const quotaLabel = el("span", { class: "quota-label" });
    const remaining = el("b", { class: "quota-value" });
    const fill = el("div", { class: "fill" });
    const marker = el("span", { class: "pace-mark", hidden: "" });
    const track = el("div", { class: "track", "aria-hidden": "true" }, fill, marker);
    const note = el("div", { class: "pace-note" });
    const reset = el("span");
    const countdown = el("span", { class: "countdown" });
    const brief = el("span", { class: "brief", "data-period": period }, briefLabel, amount);
    const quota = el("div", { class: "quota", "data-period": period },
      el("div", { class: "quota-head" }, quotaLabel, remaining),
      track, el("div", { class: "quota-meta" }, reset, countdown), note
    );
    return { period, briefLabel, quotaLabel, brief, quota, amount, remaining, fill, reset, countdown, marker, track, note };
  });

  const summary = el("summary", {},
    periods[0].brief,
    el("span", { class: "sep", "aria-hidden": "true" }),
    periods[1].brief,
    el("span", { class: "chevron", "aria-hidden": "true" }, svg(12, ["M4 6.25L8 10.25L12 6.25"]))
  );
  const heading = el("h2", { id: "usage-heading" });
  const langBtn = el("button", { type: "button", class: "icon-btn" });
  const githubLink = el("a", {
    class: "icon-btn",
    href: GITHUB_URL,
    target: "_blank",
    rel: "noopener noreferrer"
  }, svg(14, [GITHUB_PATH], true));
  const refreshBtn = el("button", { type: "button", class: "icon-btn" },
    svg(13, ["M13.2 8a5.2 5.2 0 1 1-1.3-3.45", "M13.2 2.8v2.7h-2.7"])
  );
  const status = el("span", { role: "status" });
  const usageLinkText = el("span");
  const usageLink = el("a", { target: "_blank", rel: "noopener" },
    usageLinkText,
    svg(11, ["M6 3.5h6.5V10", "M12.5 3.5L4.5 11.5"])
  );
  const details = el("details", {}, summary,
    el("section", { class: "panel", "aria-labelledby": "usage-heading" },
      el("header", {}, heading, el("div", { class: "actions" }, langBtn, githubLink, refreshBtn)),
      ...periods.map(p => p.quota),
      el("footer", {}, status, usageLink)
    )
  );
  shadow.append(details);

  let state = null;

  function rgbLuminance(color) {
    const m = color?.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/i);
    if (!m || (m[4] !== undefined && Number(m[4]) < 0.1)) return null;
    return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
  }

  function syncTheme() {
    let dark = matchMedia("(prefers-color-scheme: dark)").matches;
    for (const node of [document.body, document.documentElement]) {
      const lum = node && rgbLuminance(getComputedStyle(node).backgroundColor);
      if (lum != null) { dark = lum < 0.5; break; }
    }
    host.dataset.theme = dark ? "dark" : "light";
  }

  function clock(ts) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function formatReset(resetAt, showDate) {
    if (resetAt == null) return "";
    const d = new Date(resetAt);
    const t = clock(resetAt);
    if (lang === "zh") return showDate ? `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${t} 重置` : `${t} 重置`;
    return showDate ? `Resets ${EN_MONTHS[d.getMonth()]} ${d.getDate()}, ${t}` : `Resets ${t}`;
  }

  function formatDuration(ms) {
    const zh = lang === "zh";
    if (ms < 60_000) return zh ? "不到 1 分钟" : "< 1m";
    const mins = Math.floor(ms / 60_000);
    const hrs = Math.floor(mins / 60);
    if (hrs >= 24) {
      const d = Math.floor(hrs / 24), h = hrs % 24;
      return zh ? (h ? `${d} 天 ${h} 小时` : `${d} 天`) : (h ? `${d}d ${h}h` : `${d}d`);
    }
    if (hrs > 0) {
      const m = mins % 60;
      return zh ? (m ? `${hrs} 小时 ${m} 分钟` : `${hrs} 小时`) : (m ? `${hrs}h ${m}m` : `${hrs}h`);
    }
    return zh ? `${mins} 分钟` : `${mins}m`;
  }

  function updateTiming() {
    const now = Date.now();
    const zh = lang === "zh";
    for (const { period, quota, countdown, marker, track, note } of periods) {
      const reading = state?.quotas?.[period];
      const left = reading?.resetAt - now;
      const windowMs = WINDOW_MS[period];
      countdown.textContent = reading?.resetAt == null ? "" : left <= 0
        ? (zh ? "等待刷新" : "Refreshing soon")
        : left < 60_000
          ? (zh ? "还剩不到 1 分钟" : "< 1m left")
          : (zh ? `还剩 ${formatDuration(left)}` : `${formatDuration(left)} left`);
      marker.hidden = reading?.resetAt == null || state?.failed || left <= 0 || left >= windowMs;
      if (marker.hidden) {
        quota.removeAttribute("data-over");
        note.textContent = track.title = note.title = "";
        continue;
      }

      const baseline = 100 * left / windowMs;
      const remaining = 100 - reading.used;
      const gap = remaining - baseline;
      const over = gap < -1e-8;
      quota.toggleAttribute("data-over", over);
      marker.style.insetInlineStart = `clamp(0px, calc(${baseline}% - 1.5px), calc(100% - 3px))`;
      track.title = note.title = zh ? `匀速使用时，此刻应剩 ${Math.round(baseline)}%`
        : `At an even pace, ${Math.round(baseline)}% would remain now`;
      if (!over) {
        note.textContent = "";
        continue;
      }
      const points = Math.round(-gap) || "<1";
      const balance = zh ? `超额 ${points} 个百分点` : `${points} pp over pace`;
      const elapsedAtRead = windowMs - (reading.resetAt - state.updatedAt);
      let outlook;
      if (remaining === 0) {
        outlook = zh ? "额度已用尽" : "Quota exhausted";
      } else if (elapsedAtRead > 0) {
        const timeToEmpty = elapsedAtRead * remaining / reading.used - (now - state.updatedAt);
        outlook = timeToEmpty <= 0
          ? (zh ? "已到预计耗尽时间" : "Estimated depletion time reached")
          : timeToEmpty < 60_000
            ? (zh ? "预计不到 1 分钟后耗尽" : "Est. empty in < 1m")
            : (zh ? `预计 ${formatDuration(timeToEmpty)}后耗尽` : `Est. empty in ${formatDuration(timeToEmpty)}`);
      } else {
        outlook = zh ? "等待下一次读数" : "Awaiting next reading";
      }
      note.textContent = `${balance} · ${outlook}`;
    }
  }

  function percentLabel(value, rounded) {
    if (value > 0 && rounded === 0) return "<1%";
    if (value < 100 && rounded === 100) return ">99%";
    return `${rounded}%`;
  }

  function render(state) {
    const c = COPY[lang];
    const zh = lang === "zh";
    heading.textContent = c.title;
    langBtn.textContent = c.langBadge;
    langBtn.title = langBtn.ariaLabel = c.langSwitch;
    githubLink.title = githubLink.ariaLabel = c.github;
    refreshBtn.title = refreshBtn.ariaLabel = c.refresh;
    usageLinkText.textContent = c.usagePage;

    const labels = [c.title];
    const today = new Date().toDateString();
    for (const view of periods) {
      const [shortLabel, label] = c.periods[view.period];
      const quota = state.quotas?.[view.period];
      const used = Math.round(quota?.used);
      const level = used >= 90 ? "high" : used >= 75 ? "warn" : "";
      const value = quota ? percentLabel(quota.used, used) : "—";
      view.briefLabel.textContent = shortLabel;
      view.quotaLabel.textContent = label;
      view.brief.dataset.level = view.quota.dataset.level = level;
      view.amount.textContent = value;
      const remaining = quota ? 100 - quota.used : 0;
      view.remaining.textContent = quota ? percentLabel(remaining, 100 - used) : "—";
      view.fill.style.width = `${remaining}%`;
      const showDate = view.period === "weekly" ||
        (quota?.resetAt != null && new Date(quota.resetAt).toDateString() !== today);
      view.reset.textContent = formatReset(quota?.resetAt, showDate);
      if (quota) labels.push(`${shortLabel} ${value}`);
    }
    summary.setAttribute("aria-label", labels.join(zh ? "，" : ", "));
    refreshBtn.setAttribute("aria-disabled", String(Boolean(state.loading)));
    updateTiming();

    const lastRead = state.quotas ? (zh ? `更新于 ${clock(state.updatedAt)}` : `Updated ${clock(state.updatedAt)}`) : "";
    status.textContent = state.loading
      ? c.loading
      : state.failed
        ? (lastRead ? (zh ? `刷新失败 · ${lastRead}` : `Refresh failed · ${lastRead}`) : c.unavailable)
        : lastRead;
  }

  async function refresh() {
    const active = state;
    if (!active || active.loading) return;
    active.loading = true;
    active.lastAttempt = Date.now();
    render(active);
    const quotas = await fetchGeminiUsage(active.url).catch(() => null);
    if (state !== active) return;

    active.loading = false;
    active.failed = !quotas;
    if (quotas) {
      active.quotas = quotas;
      active.updatedAt = Date.now();
    }
    render(active);
  }

  function updateRoute() {
    const url = usageUrlForChat(location.href);
    if (!url) {
      state = null;
      host.remove();
      return;
    }
    syncTheme();
    if (url !== state?.url) {
      state = { url, lastAttempt: 0 };
      details.open = false;
      usageLink.href = url;
      render(state);
      document.body.append(host);
      requestAnimationFrame(syncTheme);
    }
    if (document.hidden) return;
    if (details.open) updateTiming();
    if (Date.now() - state.lastAttempt >= REFRESH_INTERVAL_MS) void refresh();
  }

  const themeObserver = new MutationObserver(syncTheme);
  for (const node of [document.documentElement, document.body]) {
    if (node) themeObserver.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncTheme);

  langBtn.addEventListener("click", () => {
    lang = lang === "zh" ? "en" : "zh";
    try { localStorage.setItem(LANG_KEY, lang); } catch {}
    if (state) render(state);
  });
  refreshBtn.addEventListener("click", refresh);
  details.addEventListener("toggle", () => {
    if (details.open) {
      syncTheme();
      updateTiming();
    }
  });
  document.addEventListener("click", e => {
    if (details.open && !e.composedPath().includes(host)) details.open = false;
  });
  shadow.addEventListener("keydown", e => {
    if (e.key === "Escape" && details.open) {
      e.stopPropagation();
      details.open = false;
      summary.focus();
    }
  });

  window.navigation?.addEventListener("currententrychange", updateRoute);
  window.addEventListener("popstate", updateRoute);
  document.addEventListener("visibilitychange", updateRoute);
  setInterval(updateRoute, 30_000);
  updateRoute();
})();
