import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { prepareBrdbProgramCandidate, prepareBrdbStorageInput, verifyReadback } from "./brdb-program-candidate.mjs";

// Entirely invented records. No real provider data, rider identities, or I/O.
const target = {race_date: "2099-01-11", course_code: 7, race_no: 1};
const master = (row = "20990101,20990111,07,1,1200,1") =>
  Buffer.from("SOPDT,OPDT,RCOURSECD,RNO,CLOSETM,PRGF\r\n" + row + "\r\n");
const detail = (rows = [6,5,4,3,2,1].map(i => `20990101,20990111,7,01,${i},900${i}`)) =>
  Buffer.from("SOPDT,OPDT,RCOURSECD,RNO,TEINO,ENTNO\r\n" + rows.join("\r\n") + "\r\n");
const prepare = (masterBytes = master(), detailBytes = detail(), t = target) =>
  prepareBrdbProgramCandidate({target: t, masterBytes, detailBytes});
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

test("one race, six ordered registrations, bounded meeting date and honest null values", () => {
  const p = prepare();
  assert.equal(p.status, "CANDIDATE_ONLY");
  assert.equal(p.closingTime, "12:00");
  assert.deepEqual(p.entries.map(r => r.boat), [1,2,3,4,5,6]);
  assert.deepEqual(p.entries.map(r => r.registration), ["9001","9002","9003","9004","9005","9006"]);
  assert.ok(p.entries.every(r => r.name === null && r.exhibition === null));
  assert.equal(prepare(master("20990101,20990111,7,1,,1")).closingTime, null);
});
test("each raw input has its own hash; either raw change alters the version", () => {
  const p = prepare();
  assert.equal(p.masterSha256, hash(master()));
  assert.equal(p.detailSha256, hash(detail()));
  assert.equal(p.rawSha256, p.detailSha256);
  assert.equal(p.dataVersion, `brdb-v1:${p.masterSha256}:${p.detailSha256}`);
  assert.equal(prepare().dataVersion,p.dataVersion);
  const alteredMaster = master("20990101,20990111,07,1,1200,2");
  assert.notEqual(prepare(alteredMaster).dataVersion,p.dataVersion);
  assert.equal(prepare(alteredMaster).rawSha256,p.rawSha256);
  const alteredDetail = Buffer.from(detail().toString().replace(/\r\n/g,"\n"));
  assert.notEqual(prepare(master(),alteredDetail).dataVersion,p.dataVersion);
});
test("reject wrong day, venue, race, inconsistent or out-of-range meeting start", () => {
  for (const row of [
    "20990101,20990112,07,1,1200,1",
    "20990101,20990111,08,1,1200,1",
    "20990101,20990111,07,2,1200,1",
    "20981231,20990111,07,1,1200,1",
    "20990112,20990111,07,1,1200,1",
    "20990102,20990111,07,1,1200,1",
  ]) assert.throws(() => prepare(master(row)),/HOLD_TARGET_MISMATCH/);
  assert.throws(() => prepare(master(),detail(),{...target,race_no:2}),/HOLD_TARGET/);
});
test("reject missing, excess, duplicate or invalid entries", () => {
  assert.throws(() => prepare(master(),detail([1,2,3,4,5].map(i => `20990101,20990111,7,01,${i},900${i}`))),/HOLD_ROW_COUNT/);
  assert.throws(() => prepare(master(),Buffer.concat([detail(), Buffer.from("20990101,20990111,7,1,1,9007\r\n")])),/HOLD_ROW_COUNT/);
  for (const [before,after] of [[",6,9006",",1,9006"],[",6,9006",",6,9001"],[",6,9006",",6,0000"],[",6,9006",",7,9006"]]) {
    assert.throws(() => prepare(master(),Buffer.from(detail().toString().replace(before,after))),/HOLD_SIX_BOAT_GATE/);
  }
});
test("reject malformed CSV, invalid encoding, bad closing time and oversized buffers", () => {
  assert.throws(() => prepare(Buffer.from("invalid")),/HOLD_CSV/);
  assert.throws(() => prepare(Buffer.from([0x82])),/HOLD_CSV_ENCODING/);
  assert.throws(() => prepare(master("20990101,20990111,07,1,2560,1")),/HOLD_CLOSING_TIME/);
  assert.throws(() => prepare(Buffer.alloc(32769)),/HOLD_CSV_SIZE/);
});

const receipt = p => ({
  race_date: p.race_date, course_code: p.course_code, race_no: 1,
  source: "BRDB-API_DECLARED", dataVersion: p.dataVersion,
  masterSha256: p.masterSha256, detailSha256: p.detailSha256, rawSha256: p.rawSha256,
  masterReceivedAt: "2099-01-10T03:00:00.123456+00:00",
  detailReceivedAt: "2099-01-10T03:00:01Z", savedAt: "2099-01-10T03:00:02Z",
  program: {closingTime: p.closingTime, entries: structuredClone(p.entries)},
});
test("readback compares every candidate field, including honest missing closing time", () => {
  for (const p of [prepare(), prepare(master("20990101,20990111,7,1,,1"))]) {
    assert.deepEqual(verifyReadback(p, receipt(p)), {status: "PASS_READBACK_ONLY"});
  }
});
test("reject mismatched target, either hash, data version, any normalized value, or raw exposure", () => {
  const p = prepare();
  for (const mutate of [
    r => { r.race_date = "2099-01-12"; }, r => { r.course_code = 8; }, r => { r.race_no = 2; },
    r => { r.source = "UNVERIFIED"; }, r => { r.masterSha256 = "0".repeat(64); },
    r => { r.detailSha256 = "0".repeat(64); }, r => { r.rawSha256 = "0".repeat(64); },
    r => { r.dataVersion = "other"; }, r => { r.program.closingTime = null; },
    r => { r.program.entries.reverse(); }, r => { r.program.entries.pop(); },
    r => { r.program.entries[0].registration = "9999"; },
    r => { r.program.entries[0].name = "synthetic"; }, r => { delete r.program.entries[0].exhibition; },
    r => { r.master_bytes = "unexpected"; }, r => { r.program.entries[0].extra = 1; },
  ]) {
    const r = receipt(p); mutate(r);
    assert.throws(() => verifyReadback(p, r), /HOLD_READBACK_MISMATCH/);
  }
  const newer = prepare(master("20990101,20990111,07,1,1200,2"));
  assert.throws(() => verifyReadback(newer, receipt(p)), /HOLD_READBACK_MISMATCH/);
  assert.throws(() => verifyReadback(p, null), /HOLD_READBACK_MISMATCH/);
});
test("reject unprepared candidates and malformed or out-of-order receipt timestamps", () => {
  const p = prepare();
  for (const q of [{...p, status: "UNPREPARED"}, {...p, dataVersion: "bad"},
    {...p, entries: p.entries.map((e, i) => i === 1 ? {...e, registration: p.entries[0].registration} : e)}]) {
    assert.throws(() => verifyReadback(q, receipt(q)), /HOLD_READBACK_MISMATCH/);
  }
  for (const t of ["invalid", "2099-02-30T04:00:00Z", "2099-01-10T03:00:00Z", null]) {
    assert.throws(() => verifyReadback(p, {...receipt(p), savedAt: t}), /HOLD_READBACK_MISMATCH/);
  }
});

test("storage input revalidates both preserved originals and emits only normalized JSON and hashes", () => {
  const candidate = prepare();
  const input = prepareBrdbStorageInput({target, masterBytes: master(), detailBytes: detail(), candidate});
  assert.deepEqual(input, candidate);
  assert.notEqual(input, candidate);
  assert.notEqual(input.entries, candidate.entries);
  assert.deepEqual(Object.keys(input).sort(), [
    "status", "race_date", "course_code", "race_no", "closingTime", "entries",
    "masterSha256", "detailSha256", "rawSha256", "dataVersion",
  ].sort());
  assert.deepEqual(JSON.parse(JSON.stringify(input)), input);
  assert.deepEqual(verifyReadback(input, receipt(input)), {status: "PASS_READBACK_ONLY"});
});

test("storage input rejects either original changing, a missing original, or an extra raw field", () => {
  const candidate = prepare();
  const input = {target, masterBytes: master(), detailBytes: detail(), candidate};
  assert.throws(() => prepareBrdbStorageInput({...input, masterBytes: master("20990101,20990111,07,1,1200,2")}), /HOLD_PRESERVED_RAW_MISMATCH/);
  assert.throws(() => prepareBrdbStorageInput({...input, detailBytes: Buffer.from(detail().toString().replace(/\r\n/g,"\n"))}), /HOLD_PRESERVED_RAW_MISMATCH/);
  assert.throws(() => prepareBrdbStorageInput({...input, detailBytes: null}), /HOLD_CSV_SIZE/);
  assert.throws(() => prepareBrdbStorageInput({...input, candidate: {...candidate, master_bytes: master()}}), /HOLD_PRESERVED_RAW_MISMATCH/);
});
