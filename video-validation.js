const MP4_BRANDS = new Set(["isom","iso2","mp41","mp42","avc1","M4V ","M4VP","dash","MSNV","3gp4","3gp5"]);
const QUICKTIME_BRANDS = new Set(["qt  "]);

/** Checks the ISO-BMFF file signature at the start of the first multipart chunk. */
export function isSupportedVideoHeader(bytes, mimeType) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 16) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const boxSize = view.getUint32(0, false);
  if (boxSize < 16 || String.fromCharCode(...bytes.subarray(4, 8)) !== "ftyp") return false;
  const brand = String.fromCharCode(...bytes.subarray(8, 12));
  if (mimeType === "video/mp4") return MP4_BRANDS.has(brand);
  if (mimeType === "video/quicktime") return QUICKTIME_BRANDS.has(brand);
  return false;
}

export function expectedVideoPartSize(totalBytes, chunkSize, partNumber, totalParts) {
  if (![totalBytes, chunkSize, partNumber, totalParts].every(Number.isSafeInteger)) return null;
  if (totalBytes <= 0 || chunkSize <= 0 || totalParts <= 0 || partNumber < 1 || partNumber > totalParts) return null;
  if (Math.ceil(totalBytes / chunkSize) !== totalParts) return null;
  return partNumber === totalParts ? totalBytes - chunkSize * (totalParts - 1) : chunkSize;
}