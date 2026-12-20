import assert from "node:assert/strict";
import { test } from "node:test";
import { adaptSyntheticProgram, loadSyntheticProgram, syntheticProgramCsv } from "./brdb-synthetic-program.mjs";
import { renderSyntheticProgram, privatePreviewHeaders } from "./program-preview-html.mjs";
const replace = (bytes, from, to) => Buffer.from(bytes.toString("ascii").replace(from, to));

test("actual Shift-JIS fixtures → names → six ordered entries; null preserved", () => {
  const p = loadSyntheticProgram();
  assert.equal(p.synthetic, true);
  assert.equal(p.race_date, "2099-01-01");
  assert.equal(p.course_code, 7);
  assert.equal(p.race_no, 1);
  assert.equal(p.closingTime, "12:00");
  assert.deepEqual(p.entries, Array.from({ length: 6 }, (_, i) => ({
    boat: i + 1, registration: String(9001+i), name: `架空選手${i+1}`, exhibition: null,
  })));
  const f = syntheticProgramCsv();
  f.masterBytes = replace(f.masterBytes, ",1200,", ",,");
  assert.equal(adaptSyntheticProgram(f).closingTime, null);
});

test("bad encoding, target, duplicate boat, missing row and name fail closed", () => {
  const cases = [
    f => { f.riderBytes = Buffer.concat([f.riderBytes, Buffer.from([0x82])]); },
    f => { f.detailBytes = replace(f.detailBytes, ",7,1,6,", ",7,2,6,"); },
    f => { f.detailBytes = replace(f.detailBytes, ",7,1,6,", ",7,1,5,"); },
    f => { f.detailBytes = f.detailBytes.subarray(0, f.detailBytes.lastIndexOf(10, f.detailBytes.length-2)+1); },
    f => { f.riderBytes = f.riderBytes.subarray(0, f.riderBytes.lastIndexOf(10, f.riderBytes.length-2)+1); },
    f => { f.masterBytes = replace(f.masterBytes, ",1200,", ",2460,"); },
  ];
  for (const mutate of cases) {
    const f = syntheticProgramCsv();
    mutate(f);
    assert.throws(() => adaptSyntheticProgram(f), /HOLD_/);
  }
});

test("standalone HTML shows six rows, escapes names, and excludes external scripts", () => {
  const p = loadSyntheticProgram();
  const html = renderSyntheticProgram(p);
  assert.equal((html.match(/<tr><th scope="row">/g) || []).length, 6);
  assert.equal((html.match(/class="missing">未取得/g) || []).length, 6);
  assert.doesNotMatch(html, /<script|https?:\/\//i);
  assert.match(privatePreviewHeaders["Content-Security-Policy"], /script-src 'none'/);
  assert.match(privatePreviewHeaders["Content-Security-Policy"], /connect-src 'none'/);
  assert.equal(privatePreviewHeaders["Cache-Control"], "private, no-store");
  p.entries[0].name = '<img src="https://example.invalid">';
  assert.match(renderSyntheticProgram(p), /&lt;img src=&quot;/);
  assert.doesNotMatch(renderSyntheticProgram(p), /<img /);
});
