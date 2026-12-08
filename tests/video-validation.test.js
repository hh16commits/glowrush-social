import test from "node:test";
import assert from "node:assert/strict";
import { isSupportedVideoHeader, expectedVideoPartSize } from "../video-validation.js";
function ftyp(brand, size = 16) {
  const bytes = new Uint8Array(16);
  new DataView(bytes.buffer).setUint32(0, size, false);
  bytes.set(new TextEncoder().encode("ftyp"), 4);
  bytes.set(new TextEncoder().encode(brand), 8);
  return bytes;
}
test("accepts supported MP4 signatures", () => {
  assert.equal(isSupportedVideoHeader(ftyp("isom"), "video/mp4"), true);
  assert.equal(isSupportedVideoHeader(ftyp("mp42"), "video/mp4"), true);
});
test("accepts QuickTime MOV only for QuickTime MIME", () => {
  assert.equal(isSupportedVideoHeader(ftyp("qt  "), "video/quicktime"), true);
  assert.equal(isSupportedVideoHeader(ftyp("qt  "), "video/mp4"), false);
});
test("rejects mismatched, malformed and truncated signatures", () => {
  assert.equal(isSupportedVideoHeader(ftyp("isom"), "video/quicktime"), false);
  assert.equal(isSupportedVideoHeader(ftyp("xxxx"), "video/mp4"), false);
  assert.equal(isSupportedVideoHeader(ftyp("isom", 8), "video/mp4"), false);
  assert.equal(isSupportedVideoHeader(new Uint8Array(8), "video/mp4"), false);
});
test("calculates exact multipart chunk sizes", () => {
  assert.equal(expectedVideoPartSize(35, 16, 1, 3), 16);
  assert.equal(expectedVideoPartSize(35, 16, 2, 3), 16);
  assert.equal(expectedVideoPartSize(35, 16, 3, 3), 3);
  assert.equal(expectedVideoPartSize(35, 16, 4, 3), null);
  assert.equal(expectedVideoPartSize(35, 16, 1, 2), null);
});