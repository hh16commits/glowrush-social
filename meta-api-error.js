function toIntegerOrNull(value) {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (typeof value === "string" && /^-?\d{1,12}$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

function safeString(value, maxLength = 500) {
  return typeof value === "string" && value.trim()
    ? value.trim().slice(0, maxLength)
    : null;
}

export function normalizeMetaGraphError(error) {
  const source = error && typeof error === "object" && !Array.isArray(error) ? error : {};
  return {
    type: safeString(source.type, 80),
    code: toIntegerOrNull(source.code),
    subcode: toIntegerOrNull(source.error_subcode),
    message: safeString(source.message, 500),
    errorUserTitle: safeString(source.error_user_title, 240),
    errorUserMessage: safeString(source.error_user_msg, 500),
    isTransient: typeof source.is_transient === "boolean" ? source.is_transient : null,
    fbtraceId: safeString(source.fbtrace_id, 120)
  };
}

export function formatMetaGraphError(error) {
  const details = error && typeof error === "object" ? error : {};
  return "Meta Graph API request failed" +
    (details.code !== null && details.code !== undefined ? " (code " + details.code + ")" : "") +
    (details.subcode !== null && details.subcode !== undefined ? " / subcode " + details.subcode : "") +
    (details.errorUserTitle ? " — " + details.errorUserTitle : "") +
    (details.errorUserMessage ? ": " + details.errorUserMessage : (details.message ? ": " + details.message : ""));
}
