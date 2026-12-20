import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { decodeBrdbCsv } from "./brdb-csv-decoder.mjs";
import { inspectSixBoatEntries } from "./six-boat-gate.mjs";
import { loadPrivateProgram } from "./site-private-program-gate.mjs";

// Synthetic only; no real API, DB, data, or credentials.
const date = "2099-01-01";
const course = 7;
const race = 1;
const entries = Array.from({ length: 6 }, (_, i) => ({
  race_date: date, course_code: course, race_no: race,
  boat_no: i + 1, racer_registration_no: String(9001 + i),
}));

test("Shift-JIS CSV: preserve synthetic text; reject bad encoding/columns", () => {
  const header = "SOPDT,OPDT,RCOURSECD,RNO,TEINO,ENTNO,NAME\r\n";
  const row = "20990101,20990101,7,1,1,9001,";
  const bytes = Buffer.concat([Buffer.from(header + row), Buffer.from([0x82, 0xa0, 0x0d, 0x0a])]);
  const result = decodeBrdbCsv(bytes);
  assert.equal(result.status, "CANDIDATE_ONLY");
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].NAME, "あ");
  assert.equal(decodeBrdbCsv(Buffer.concat([Buffer.from(header + row), Buffer.from([0x82])])).status, "HOLD_CSV_ENCODING");
  assert.equal(decodeBrdbCsv(Buffer.from("OPDT,RNO\n20990101,1\n")).status, "HOLD_CSV_HEADER");
});

test("six-boat gate: exact target, complete unique roster", () => {
  assert.equal(inspectSixBoatEntries(entries, date, course, race).status, "PASS_OFFLINE_ONLY");
  assert.equal(inspectSixBoatEntries(entries.slice(0, 5), date, course, race).status, "HOLD");
  assert.equal(inspectSixBoatEntries([...entries.slice(0, 5), entries[0]], date, course, race).status, "HOLD");
  assert.equal(inspectSixBoatEntries([...entries.slice(0, 5), { ...entries[5], race_no: 2 }], date, course, race).status, "HOLD");
});

async function loadWithMocks(relativePath, globals, mocks) {
  const context = vm.createContext(globals, { codeGeneration: { strings: false, wasm: false } });
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  const mod = new vm.SourceTextModule(source, { context });
  await mod.link(async (name) => {
    if (!Object.hasOwn(mocks, name)) throw new Error("Unexpected import: " + name);
    const values = mocks[name];
    return new vm.SyntheticModule(Object.keys(values), function () {
      for (const key of Object.keys(values)) this.setExport(key, values[key]);
    }, { context });
  });
  await mod.evaluate();
  return mod.namespace;
}

test("display mapping: null/empty stay missing; actual zero stays zero", async () => {
  const tables = {
    bs_race_events: [{ race_date: date, course_code: course, race_no: race, closing_time: "12:00", race_day_no: null, program_available: true }],
    bs_race_entries: [{ course_code: course, race_no: race, boat_no: 1, national_win_rate: null, local_win_rate: "", average_st: 0, exhibition_time: null, exhibition_st: "" }],
    bs_race_results: [],
  };
  const from = (name) => {
    assert.ok(Object.hasOwn(tables, name));
    const q = { select: () => q, eq: () => q, order: () => q,
      then: (resolve) => resolve({ data: tables[name], error: null }) };
    return q;
  };
  const mod = await loadWithMocks("../../app/lib/racesIndexLight.js",
    { process: { env: { NEXT_PUBLIC_SUPABASE_URL: "synthetic-only", SUPABASE_SERVICE_ROLE_KEY: "synthetic-only" } } },
    { "server-only": {}, "@supabase/supabase-js": { createClient: () => ({ from }) },
      "./boatstrikersPlatform": { getCourseName: () => "SYNTHETIC", normalizeDate: (d) => d } });
  const [result] = await mod.getCoursesForRacesIndex(date);
  const [r] = result.races;
  const [e] = r.entries;
  assert.equal(r.event.race_day_no, null);
  assert.equal(e.national_win_rate, null);
  assert.equal(e.local_win_rate, null);
  assert.equal(e.exhibition_time, null);
  assert.equal(e.exhibition_st, null);
  assert.equal(e.average_st, 0);
  assert.equal(r.hasExhibition, false);
});

test("private preview: disabled or unauthenticated never reads; proxy rejects with 404", async () => {
  let loads = 0;
  const load = () => { loads++; return entries; };
  const disabled = await loadPrivateProgram({ enabled: false, authenticate: () => { throw Error("must not authenticate"); }, load });
  const denied = await loadPrivateProgram({ enabled: true, authenticate: async () => false, load });
  assert.deepEqual(disabled, { allowed: false, data: null });
  assert.deepEqual(denied, { allowed: false, data: null });
  assert.equal(loads, 0);
  const allowed = await loadPrivateProgram({ enabled: true, authenticate: async () => true, load });
  assert.equal(allowed.allowed, true);
  assert.equal(loads, 1);
  const { proxy, config } = await loadWithMocks("../../proxy.js",
    { Response, process: { env: { BS_ADMIN_PROGRAM_PREVIEW_ENABLED: "true" } } },
    { "node:crypto": { default: {} }, "next/server": { NextResponse: { next: () => { throw Error("unauthenticated next"); } } } });
  for (const path of ["/admin/program-preview", "/api/admin/program-preview"]) {
    assert.ok(config.matcher.includes(path + "/:path*"));
    const response = proxy({ nextUrl: { pathname: path }, cookies: { get: () => undefined } });
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(await response.text(), "");
  }
});
