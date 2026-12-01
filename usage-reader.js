function quotaFromPool(pool) {
  const ratio = pool?.percentageUsed;
  if (!Number.isFinite(ratio) || ratio < 0 || ratio > 1) return null;

  const resetAt = Date.parse(pool.gxu?.windowRefreshesAt);
  return { used: ratio * 100, resetAt: Number.isFinite(resetAt) ? resetAt : null };
}

function* planQuotaPools(viewer) {
  if (!viewer || typeof viewer !== "object") return;
  const pending = [viewer];
  for (const node of pending) {
    const pools = node.getUsageInfo?.pools;
    if (Array.isArray(pools)) yield* pools;

    for (const [key, child] of Object.entries(node)) {
      // Extra usage can repeat the same pool types as the plan.
      if (key === "if_extra_usage_enabled" || key === "getUsageInfo") continue;
      if (child && typeof child === "object") pending.push(child);
    }
  }
}

function parseUsageHtml(html) {
  const streams = new Map();
  const preloadScripts = /<script\b[^>]*\sdata-bg3-relay-preload(?=[=\s>])[^>]*>([\s\S]*?)<\/script>/gi;

  // The usage page sends its query result as ordered chunks inside inert JSON scripts.
  for (const [, script] of html.matchAll(preloadScripts)) {
    let events;
    try {
      events = JSON.parse(script)?.events;
    } catch {
      continue;
    }
    if (!Array.isArray(events)) continue;
    for (const event of events) {
      if (event?.kind !== "chunk" || typeof event.id !== "string" || typeof event.chunk !== "string") continue;
      if (!streams.has(event.id)) streams.set(event.id, []);
      streams.get(event.id).push(event.chunk);
    }
  }

  const quotas = { current: null, weekly: null };
  for (const chunks of streams.values()) {
    const text = chunks.join("");
    if (!text.includes("GXU_")) continue;
    let payloads;
    try {
      payloads = JSON.parse(text.trim().replace(/^\)\]\}'\s*/, ""));
    } catch {
      continue;
    }
    if (!Array.isArray(payloads)) continue;
    for (const payload of payloads) {
      for (const pool of planQuotaPools(payload?.data?.viewer)) {
        if (pool?.poolType === "GXU_FIVE_HOURLY") quotas.current ??= quotaFromPool(pool);
        if (pool?.poolType === "GXU_WEEKLY") quotas.weekly ??= quotaFromPool(pool);
        if (quotas.current && quotas.weekly) return quotas;
      }
    }
  }
  return quotas.current || quotas.weekly ? quotas : null;
}

async function fetchGeminiUsage(url) {
  const response = await fetch(url, {
    headers: { Accept: "text/html" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000)
  });
  return response.ok ? parseUsageHtml(await response.text()) : null;
}
