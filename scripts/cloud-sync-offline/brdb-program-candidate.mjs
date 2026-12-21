// Offline candidate only. No acquisition, persistence, authentication, or display.
// A caller must independently establish the approved target and isolated receipt.
import { createHash } from "node:crypto";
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
    rawSha256: detailSha256,
    dataVersion: "brdb-v1:" + masterSha256 + ":" + detailSha256,
  };
}
