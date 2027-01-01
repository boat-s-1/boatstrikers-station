import assert from "node:assert/strict";
import test from "node:test";

test("supabase state reads bypass the storage CDN cache", async () => {
  process.env.BS_LIVE_STORE = "supabase";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test";

  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, cache: init.cache, method: init.method || "GET" });
    if (url.includes("/storage/v1/bucket")) {
      return new Response(JSON.stringify([{ name: "bs-live-private" }, { name: "bs-live" }]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (url.includes("/storage/v1/object/")) {
      return new Response(JSON.stringify({ liveBroadcastId: "broadcast-1", updatedAt: "fresh" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };

  try {
    const { readJson } = await import("../lib/bsLive/backend.js");
    const first = await readJson("state.json", null);
    const second = await readJson("state.json", null);
    assert.equal(first.updatedAt, "fresh");
    assert.equal(second.liveBroadcastId, "broadcast-1");

    const downloads = calls.filter((call) => call.url.includes("/object/") && call.url.includes("state.json"));
    assert.equal(downloads.length, 2);
    for (const download of downloads) {
      assert.match(download.url, /cacheNonce=/);
      assert.equal(download.cache, "no-store");
    }
    assert.notEqual(downloads[0].url, downloads[1].url);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
