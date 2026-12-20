// SYNTHETIC ONLY: no network, database, filesystem, or real rider lookup.
// The master/detail fixture follows the Q011 field names. The rider CSV is
// a separate invented lookup fixture, NOT a confirmed real BRDB name source.
import { decodeBrdbCsv } from "./brdb-csv-decoder.mjs";
import { inspectSixBoatEntries } from "./six-boat-gate.mjs";

const target = Object.freeze({ race_date: "2099-01-01", course_code: 7, race_no: 1 });
const keys = ["SOPDT", "OPDT", "RCOURSECD", "RNO"];
const dateDigits = target.race_date.replaceAll("-", "");
const rows = (bytes, requiredColumns) => {
  const result = decodeBrdbCsv(bytes, { requiredColumns, maxBytes: 32768 });
  if (result.status !== "CANDIDATE_ONLY") throw new Error(result.status);
  return result.records;
};
const matchesTarget = (r) => r.OPDT === dateDigits &&
  /^\d{8}$/.test(r.SOPDT) && r.SOPDT === dateDigits &&
  /^(?:0?7)$/.test(r.RCOURSECD) && /^(?:0?1)$/.test(r.RNO);

export function adaptSyntheticProgram({ masterBytes, detailBytes, riderBytes }) {
  const master = rows(masterBytes, [...keys, "CLOSETM", "PRGF"]);
  const detail = rows(detailBytes, [...keys, "TEINO", "ENTNO"]);
  const riders = rows(riderBytes, ["ENTNO", "RIDERNM"]);
  if (master.length !== 1 || !matchesTarget(master[0]) || detail.some(r => !matchesTarget(r))) {
    throw new Error("HOLD_SYNTHETIC_TARGET");
  }
  const rawClosing = master[0].CLOSETM;
  if (rawClosing !== "" && !/^(?:[01]\d|2[0-3])[0-5]\d$/.test(rawClosing)) {
    throw new Error("HOLD_CLOSING_TIME");
  }
  const closingTime = rawClosing === "" ? null : rawClosing.slice(0, 2) + ":" + rawClosing.slice(2);
  const names = new Map();
  for (const { ENTNO, RIDERNM } of riders) {
    if (!/^900[1-6]$/.test(ENTNO) || !RIDERNM.trim() || names.has(ENTNO)) {
      throw new Error("HOLD_SYNTHETIC_NAME");
    }
    names.set(ENTNO, RIDERNM);
  }
  if (names.size !== 6) throw new Error("HOLD_SYNTHETIC_NAME");
  const normalized = detail.map(r => {
    if (!/^[1-6]$/.test(r.TEINO) || !names.has(r.ENTNO)) throw new Error("HOLD_SYNTHETIC_ROSTER");
    return {
      ...target, boat_no: Number(r.TEINO), racer_registration_no: r.ENTNO,
      name: names.get(r.ENTNO), exhibition: null, // Q011 has no exhibition value
    };
  });
  const gate = inspectSixBoatEntries(normalized, target.race_date, target.course_code, target.race_no);
  if (gate.status !== "PASS_OFFLINE_ONLY") throw new Error("HOLD_SIX_BOAT_GATE");
  return {
    synthetic: true, ...target, closingTime,
    entries: normalized.sort((a, b) => a.boat_no - b.boat_no).map(r => ({
      boat: r.boat_no, registration: r.racer_registration_no, name: r.name, exhibition: r.exhibition,
    })),
  };
}

export function syntheticProgramCsv() {
  const masterBytes = Buffer.from("SOPDT,OPDT,RCOURSECD,RNO,CLOSETM,PRGF\r\n20990101,20990101,7,1,1200,1\r\n");
  const detailBytes = Buffer.from("SOPDT,OPDT,RCOURSECD,RNO,TEINO,ENTNO\r\n" +
    Array.from({ length: 6 }, (_, i) => `20990101,20990101,7,1,${i+1},900${i+1}\r\n`).join(""));
  // Fixed Shift-JIS bytes for six explicitly fictitious rider labels.
  const riderBytes = Buffer.from("454e544e4f2c52494445524e4d0d0a393030312c89cb8bf391498ee8310d0a393030322c89cb8bf391498ee8320d0a393030332c89cb8bf391498ee8330d0a393030342c89cb8bf391498ee8340d0a393030352c89cb8bf391498ee8350d0a393030362c89cb8bf391498ee8360d0a", "hex");
  return { masterBytes, detailBytes, riderBytes };
}
export function loadSyntheticProgram() {
  return adaptSyntheticProgram(syntheticProgramCsv());
}
