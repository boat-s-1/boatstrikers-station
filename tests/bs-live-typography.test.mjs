import assert from "node:assert/strict";
import test from "node:test";
import { defaultTypography, normalizeTypography } from "../lib/bsLive/typography.js";

test("missing typography falls back to the current gothic defaults", () => {
  assert.deepEqual(normalizeTypography(null), defaultTypography());
  assert.deepEqual(normalizeTypography({ feed: { font: "comic", size: 99 } }).feed, { font: "gothic", size: 22 });
  assert.equal(normalizeTypography({ speech: { font: "mplus", size: 4 } }).speech.size, 11);
  assert.equal(normalizeTypography({ title: { font: "klee", size: 28 } }).title.font, "klee");
});
