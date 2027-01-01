// Offline candidate only. No acquisition, persistence, authentication, or display.
// A caller must independently establish the approved target and isolated receipt.
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { decodeBrdbCsv } from "./brdb-csv-decoder.mjs";
import { inspectSixBoatEntries } from "./six-boat-gate.mjs";

const MAX_BYTES = 32768;
const KEYS = ["SOPDT", "OPDT", "RCOURSECD", "RNO"];
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
function calendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value ? d : null;
}
function snapshot(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 1 || bytes.length > MAX_BYTES) {
    throw new Error("HOLD_CSV_SIZE");
  }
  return Buffer.from(bytes);
}
function records(bytes, requiredColumns) {
  const result = decodeBrdbCsv(bytes, { requiredColumns, maxBytes: MAX_BYTES });
  if (result.status !== "CANDIDATE_ONLY") throw new Error(result.status);
  return result.records;
}

/** Transform two already-received CSVs for the single approved U1-A 1R target.
 *  This does not promote a candidate to a saved or displayable real-data version.
 */
export function prepareBrdbProgramCandidate({ target, masterBytes, detailBytes }) {
  const { race_date, course_code, race_no } = target ?? {};
  const day = calendarDate(race_date);
  if (!day || !Number.isInteger(course_code) || course_code < 1 || course_code > 24 || race_no !== 1) {
    throw new Error("HOLD_TARGET");
  }
  const dateDigits = race_date.replaceAll("-", "");
  const start = new Date(day);
  start.setUTCDate(start.getUTCDate() - 10);
  const startDigits = start.toISOString().slice(0, 10).replaceAll("-", "");
  const masterRaw = snapshot(masterBytes), detailRaw = snapshot(detailBytes);
  const master = records(masterRaw, [...KEYS, "CLOSETM", "PRGF"]);
  const detail = records(detailRaw, [...KEYS, "TEINO", "ENTNO"]);
  if (master.length !== 1 || detail.length !== 6) throw new Error("HOLD_ROW_COUNT");
  const sameTarget = r => {
    const meeting = /^\d{8}$/.test(r.SOPDT) &&
      calendarDate(r.SOPDT.slice(0,4) + "-" + r.SOPDT.slice(4,6) + "-" + r.SOPDT.slice(6,8));
    return meeting && r.SOPDT >= startDigits && r.SOPDT <= dateDigits &&
      r.OPDT === dateDigits && /^\d{1,2}$/.test(r.RCOURSECD) && Number(r.RCOURSECD) === course_code &&
      /^0?1$/.test(r.RNO);
  };
  if (!sameTarget(master[0]) || detail.some(r => !sameTarget(r) || r.SOPDT !== master[0].SOPDT)) {
    throw new Error("HOLD_TARGET_MISMATCH");
  }
  const closing = master[0].CLOSETM;
  if (closing !== "" && !/^(?:[01]\d|2[0-3])[0-5]\d$/.test(closing)) {
    throw new Error("HOLD_CLOSING_TIME");
  }
  if (detail.some(r => !/^[1-6]$/.test(r.TEINO))) throw new Error("HOLD_SIX_BOAT_GATE");
  const rows = detail.map(r => ({
    race_date, course_code, race_no,
    boat_no: Number(r.TEINO), racer_registration_no: r.ENTNO,
  }));
  if (inspectSixBoatEntries(rows, race_date, course_code, race_no).status !== "PASS_OFFLINE_ONLY") {
    throw new Error("HOLD_SIX_BOAT_GATE");
  }
  const masterSha256 = sha256(masterRaw), detailSha256 = sha256(detailRaw);
  return {
    status: "CANDIDATE_ONLY",
    race_date, course_code, race_no,
    closingTime: closing === "" ? null : closing.slice(0,2) + ":" + closing.slice(2),
    // Q011's two tables do not establish names or exhibition values.
    entries: rows.sort((a, b) => a.boat_no - b.boat_no).map(r => ({
      boat: r.boat_no, registration: r.racer_registration_no, name: null, exhibition: null,
    })),
    masterSha256, detailSha256,
    // Legacy single-raw hash refers to RACEDTL only. Compare BOTH hashes and dataVersion.
    rawSha256: detailSha256,
    dataVersion: "brdb-v1:" + masterSha256 + ":" + detailSha256,
  };
}

/** Re-read the two independently preserved original CSVs in an approved isolated
 * runtime before storage. Return a freshly validated, JSON-only candidate; never
 * send either raw byte buffer to the DB, logs, PR, or display. This function does
 * not prove that the caller's storage location is isolated or durable.
 */
export function prepareBrdbStorageInput({target, masterBytes, detailBytes, candidate}) {
  const revalidated = prepareBrdbProgramCandidate({target, masterBytes, detailBytes});
  if (!isDeepStrictEqual(candidate, revalidated)) {
    throw new Error("HOLD_PRESERVED_RAW_MISMATCH");
  }
  return revalidated;
}

function receiptTime(value) {
  if (typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value) ||
      !calendarDate(value.slice(0, 10))) return NaN;
  return Date.parse(value);
}

/** Compare a prepared candidate with a separately read, committed receipt.
 * No I/O. PASS does not establish commit, actual receipt times, source, or authorization.
 */
export function verifyReadback(candidate, readback) {
  const fail = () => { throw new Error("HOLD_READBACK_MISMATCH"); };
  if (candidate?.status !== "CANDIDATE_ONLY" || !calendarDate(candidate.race_date) ||
      !Number.isInteger(candidate.course_code) || candidate.course_code < 1 ||
      candidate.course_code > 24 || candidate.race_no !== 1 ||
      typeof candidate.masterSha256 !== "string" || !/^[a-f0-9]{64}$/.test(candidate.masterSha256) ||
      typeof candidate.detailSha256 !== "string" || !/^[a-f0-9]{64}$/.test(candidate.detailSha256) ||
      candidate.rawSha256 !== candidate.detailSha256 ||
      candidate.dataVersion !== `brdb-v1:${candidate.masterSha256}:${candidate.detailSha256}` ||
      (candidate.closingTime !== null && (typeof candidate.closingTime !== "string" ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(candidate.closingTime))) ||
      !Array.isArray(candidate.entries) || candidate.entries.length !== 6) fail();
  const normalized = [];
  for (const [i, row] of candidate.entries.entries()) {
    if (typeof row?.registration !== "string" || !/^\d{4}$/.test(row.registration) ||
        row.registration === "0000") fail();
    const expected = {boat: i + 1, registration: row.registration, name: null, exhibition: null};
    if (!isDeepStrictEqual(row, expected)) fail();
    normalized.push(expected);
  }
  if (new Set(normalized.map(row => row.registration)).size !== 6) fail();
  const times = [readback?.masterReceivedAt, readback?.detailReceivedAt, readback?.savedAt].map(receiptTime);
  if (!times.every(Number.isFinite) || times[2] < times[0] || times[2] < times[1]) fail();
  const expected = {
    race_date: candidate.race_date, course_code: candidate.course_code, race_no: 1,
    source: "BRDB-API_DECLARED", dataVersion: candidate.dataVersion,
    masterSha256: candidate.masterSha256, detailSha256: candidate.detailSha256,
    rawSha256: candidate.detailSha256,
    masterReceivedAt: readback.masterReceivedAt, detailReceivedAt: readback.detailReceivedAt,
    savedAt: readback.savedAt,
    program: {closingTime: candidate.closingTime, entries: normalized},
  };
  if (!isDeepStrictEqual(readback, expected)) fail();
  return {status: "PASS_READBACK_ONLY"};
}
