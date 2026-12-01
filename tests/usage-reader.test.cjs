const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { compileFunction } = require("node:vm");

const reader = readFileSync(join(__dirname, "../usage-reader.js"), "utf8");
const parseUsageHtml = compileFunction(reader + "\nreturn parseUsageHtml;")();
const shortWindow = { poolType: "GXU_FIVE_HOURLY", percentageUsed: 0.125 };
const week = { poolType: "GXU_WEEKLY", percentageUsed: 0.375 };
const quotas = { current: { used: 12.5, resetAt: null }, weekly: { used: 37.5, resetAt: null } };

function readViewer(viewer) {
  const chunk = JSON.stringify([{ data: { viewer } }]);
  const events = [{ kind: "chunk", id: "plan-usage", chunk }];
  return parseUsageHtml('<script data-bg3-relay-preload>' + JSON.stringify({ events }) + '</script>');
}

function usage(pools) {
  return { rpcs: { getUsageInfo: { pools } } };
}

test("reads plan quotas inside the usage-limits branch", () => {
  assert.deepEqual(readViewer({ if_can_see_usage_limits: usage([week, shortWindow]) }), quotas);
});

test("keeps the available quota when the other pool is missing", () => {
  assert.deepEqual(readViewer({ if_can_see_usage_limits: usage([week]) }),
    { current: null, weekly: quotas.weekly });
});

test("extra usage alone does not supply plan quotas", () => {
  const extra = { if_extra_usage_enabled: usage([shortWindow, week]) };
  assert.equal(readViewer({ if_can_see_usage_limits: extra }), null);
});

test("finds the usage query after its outer wrappers are renamed or nested", () => {
  const query = { getUsageInfo: { pools: [shortWindow, week] } };
  assert.deepEqual(readViewer({ limits: query }), quotas);
  assert.deepEqual(readViewer({ account: { sections: [{ quotaCard: query }] } }), quotas);
});

test("skips extra usage even when its meters appear before the plan meters", () => {
  const extraPools = [shortWindow, week].map(pool => ({ ...pool, percentageUsed: 1 }));
  const viewer = { quotaCard: {
    if_extra_usage_enabled: usage(extraPools),
    plan: usage([shortWindow, week])
  } };
  assert.deepEqual(readViewer(viewer), quotas);
});

test("ignores unrelated pools with the same window types", () => {
  assert.equal(readViewer({ unrelated: { pools: [shortWindow, week] } }), null);
});
