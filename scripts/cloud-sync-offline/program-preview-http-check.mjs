// Execute only against a disposable local Next.js server with a fresh synthetic
// password in its environment. Never run against a remote/production URL.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const origin = "http://127.0.0.1:4173";
const page = "/admin/program-preview";
const api = "/api/admin/program-preview";
const secret = process.env.ADMIN_DASHBOARD_PASSWORD;
assert.ok(process.env.BS_SYNTHETIC_HTTP_CHECK === "true" && secret && process.env.CHROME_BIN,
  "Disposable synthetic test environment required");
const t = String(Math.floor(Date.now()/1000));
const token = t + "." + createHmac("sha256", secret).update(t).digest("hex");
const get = (path, cookie) => fetch(origin + path, {
  redirect: "manual", headers: cookie ? { Cookie: "bs_admin_sync=" + cookie } : {},
  signal: AbortSignal.timeout(8000),
});
for (const path of [page, api]) {
  const response = await get(path);
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "");
  assert.match(response.headers.get("cache-control"), /no-store/);
  console.log("UNAUTHENTICATED", path, response.status);
}
const result = await get(api, token);
assert.equal(result.status, 200);
assert.match(result.headers.get("cache-control"), /private.*no-store/);
const json = await result.json();
assert.equal(json.synthetic, true);
assert.equal(json.race_date, "2099-01-01");
assert.equal(json.course_code, 7);
assert.equal(json.race_no, 1);
assert.equal(json.closingTime, "12:00");
assert.deepEqual(json.entries, Array.from({ length: 6 }, (_, i) => ({
  boat: i+1, registration: String(9001+i), name: `架空選手${i+1}`, exhibition: null,
})));
console.log("AUTHENTICATED_API", result.status, "rows=6 null_exhibition=6");

const dir = await mkdtemp(join(tmpdir(), "bs-program-browser-"));
let chrome, socket;
try {
  chrome = spawn(process.env.CHROME_BIN, [
    "--headless", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
    "--disable-background-networking", "--disable-extensions", "--disable-sync",
    "--no-first-run", "--no-default-browser-check", "--remote-debugging-address=127.0.0.1",
    "--remote-debugging-port=0", "--user-data-dir=" + dir, "about:blank",
  ], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 40 && !port; i++) {
    try { port = Number((await readFile(join(dir, "DevToolsActivePort"), "utf8")).split("\n")[0]); }
    catch { await sleep(250); }
  }
  assert.ok(port, "headless browser did not start");
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
  const tab = tabs.find(t => t.type === "page");
  assert.ok(tab);
  socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("CDP open timeout")), 5000);
    socket.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("CDP open error")); }, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  const requests = [];
  let loadResolve;
  const loaded = new Promise(resolve => { loadResolve = resolve; });
  let documentStatus, csp;
  socket.addEventListener("message", event => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data); pending.delete(data.id);
    }
    if (data.method === "Network.requestWillBeSent") requests.push(data.params.request.url);
    if (data.method === "Network.responseReceived" && data.params.type === "Document") {
      documentStatus = data.params.response.status;
      csp = Object.entries(data.params.response.headers).find(([k]) => k.toLowerCase() === "content-security-policy")?.[1];
    }
    if (data.method === "Page.loadEventFired") loadResolve();
  });
  function cmd(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(method + " timeout")); }, 8000);
      pending.set(id, data => { clearTimeout(timer); data.error ? reject(new Error(method + " failed")) : resolve(data.result); });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  await cmd("Network.enable");
  await cmd("Page.enable");
  await cmd("Network.setBypassServiceWorker", { bypass: true });
  await cmd("Network.setCacheDisabled", { cacheDisabled: true });
  await cmd("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const cookie = await cmd("Network.setCookie", { name: "bs_admin_sync", value: token, url: origin, httpOnly: true, sameSite: "Lax" });
  assert.equal(cookie.success, true);
  await cmd("Page.navigate", { url: origin + page });
  await Promise.race([loaded, sleep(10000).then(() => { throw new Error("page load timeout"); })]);
  await sleep(600);
  const evaluated = await cmd("Runtime.evaluate", {
    expression: `JSON.stringify({
      title: document.title, heading: document.querySelector("h1")?.textContent,
      rows: [...document.querySelectorAll("tbody tr")].map(r => [...r.cells].map(c => c.textContent)),
      visibleRows: [...document.querySelectorAll("tbody tr")].filter(r => r.getBoundingClientRect().height > 0).length,
      scripts: document.scripts.length, resources: performance.getEntriesByType("resource").map(r => r.name),
      width: document.documentElement.scrollWidth, viewport: innerWidth,
    })`, returnByValue: true,
  });
  assert.equal(documentStatus, 200);
  assert.match(csp, /script-src 'none'/);
  assert.match(csp, /connect-src 'none'/);
  const view = JSON.parse(evaluated.result.value);
  assert.equal(view.heading, "管理者限定・出走表表示検証");
  assert.equal(view.visibleRows, 6);
  assert.deepEqual(view.rows, json.entries.map(r => [String(r.boat), r.registration, r.name, "未取得"]));
  assert.equal(view.scripts, 0);
  assert.ok(view.width <= view.viewport, "horizontal overflow");
  assert.deepEqual([...requests, ...view.resources].filter(u => !u.startsWith(origin + "/") && !u.startsWith("data:")), []);
  console.log("AUTHENTICATED_BROWSER", documentStatus, JSON.stringify(view));
  console.log("BROWSER_OUTBOUND_EXTERNAL_REQUESTS=0; PUBLIC_LAYOUT_SCRIPTS=0; viewport=390");
} finally {
  socket?.close();
  if (chrome && chrome.exitCode === null) {
    chrome.kill("SIGKILL");
    await Promise.race([new Promise(resolve => chrome.once("exit", resolve)), sleep(1000)]);
  }
  await rm(dir, { recursive: true, force: true });
}
