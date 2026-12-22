const FETCHLAYER_MCP_ENDPOINT = "https://mcp.fetchlayer.dev";
const FETCHLAYER_TRIAL_REELS_REST_ENDPOINT = "https://api.fetchlayer.dev/instagram/trial-reels";
const FETCHLAYER_TRIAL_REELS_TOOL = "instagram_trial_reels";
const MCP_PROTOCOL_VERSION = "2025-03-26";
const FETCHLAYER_TOOL_TIMEOUT_MS = 90_000;
const FETCHLAYER_REQUEST_TIMEOUT_MS = 100_000;
const FETCHLAYER_INITIALIZE_TIMEOUT_MS = 10_000;
const FETCHLAYER_RESPONSE_LIMIT_BYTES = 5 * 1024 * 1024;
const MCP_REQUEST_ID = 1;

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseJson(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const parsed = JSON.parse(value);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function readBoundedResponseText(response) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > FETCHLAYER_RESPONSE_LIMIT_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // The response is already being discarded.
        }
        throw new Error("fetchlayer_response_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function parseEventStream(text) {
  const messages = [];
  let dataLines = [];

  const flush = () => {
    if (!dataLines.length) return;
    const parsed = parseJson(dataLines.join("\n"));
    if (parsed) messages.push(parsed);
    dataLines = [];
  };

  for (const line of text.split(/\r?\n/)) {
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith(":")) continue;
    const separator = line.indexOf(":");
    const field = separator < 0 ? line : line.slice(0, separator);
    if (field !== "data") continue;
    const value = separator < 0 ? "" : line.slice(separator + 1).replace(/^ /, "");
    dataLines.push(value);
  }
  flush();
  return messages;
}

function extractToolPayload(toolResult) {
  if (!isRecord(toolResult) || toolResult.isError === true) return null;
  if (isRecord(toolResult.structuredContent)) return toolResult.structuredContent;
  if (Array.isArray(toolResult.content)) {
    for (const block of toolResult.content) {
      if (block?.type !== "text" || typeof block.text !== "string") continue;
      const parsed = parseJson(block.text);
      if (parsed) return parsed;
    }
  }
  return Array.isArray(toolResult.trialReels) ? toolResult : null;
}

function parseMcpMessages(text, contentType) {
  const messages = contentType.includes("text/event-stream")
    ? parseEventStream(text)
    : [parseJson(text)].filter(Boolean);
  return messages.filter(isRecord);
}

function decodeMcpResponse(text, contentType, requestId) {
  const messages = parseMcpMessages(text, contentType);
  const message = messages.find((item) => String(item.id) === String(requestId));
  if (!message || message.error || !isRecord(message.result)) {
    return { ok: false, error: "fetchlayer_request_failed" };
  }

  const payload = extractToolPayload(message.result);
  return payload
    ? { ok: true, payload }
    : { ok: false, error: "fetchlayer_request_failed" };
}

function classifyHttpFailure(status) {
  if (status === 401) return "fetchlayer_api_key_invalid";
  if (status === 429) return "fetchlayer_limit_reached";
  if (status >= 500) return "fetchlayer_unavailable";
  return "fetchlayer_request_failed";
}

async function postMcpMessage(apiKey, message, sessionId, timeoutMs) {
  const headers = {
    Authorization: "Bearer " + apiKey,
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;

  let response;
  try {
    response = await fetch(FETCHLAYER_MCP_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return {
      ok: false,
      error: "fetchlayer_unavailable",
      timedOut: error?.name === "TimeoutError",
    };
  }

  if (!response.ok) {
    try {
      await response.body?.cancel();
    } catch {
      // The response body is not needed for safe status mapping.
    }
    return {
      ok: false,
      error: classifyHttpFailure(response.status),
      providerStatus: response.status,
    };
  }

  let responseText;
  try {
    responseText = await readBoundedResponseText(response);
  } catch {
    return { ok: false, error: "fetchlayer_request_failed" };
  }

  return {
    ok: true,
    responseText,
    contentType: String(response.headers.get("content-type") || "").toLowerCase(),
    sessionId: response.headers.get("mcp-session-id"),
  };
}

export async function callFetchLayerTrialReels(apiKey, username) {
  if (typeof apiKey !== "string" || !apiKey.trim()) {
    return { ok: false, error: "fetchlayer_not_configured" };
  }

  const initialized = await postMcpMessage(apiKey, {
    jsonrpc: "2.0",
    id: 0,
    method: "initialize",
    params: {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "glowrush-social", version: "1.0.0" },
    },
  }, null, FETCHLAYER_INITIALIZE_TIMEOUT_MS);
  if (!initialized.ok) return initialized;

  const initializeMessages = parseMcpMessages(initialized.responseText, initialized.contentType);
  const initializeResponse = initializeMessages.find((item) => String(item.id) === "0");
  if (!isRecord(initializeResponse?.result) || initializeResponse.error) {
    return { ok: false, error: "fetchlayer_request_failed" };
  }
  const sessionId = initialized.sessionId;

  const acknowledged = await postMcpMessage(apiKey, {
    jsonrpc: "2.0",
    method: "notifications/initialized",
  }, sessionId, FETCHLAYER_INITIALIZE_TIMEOUT_MS);
  if (!acknowledged.ok) return acknowledged;

  const result = await postMcpMessage(apiKey, {
    jsonrpc: "2.0",
    id: MCP_REQUEST_ID,
    method: "tools/call",
    params: {
      name: FETCHLAYER_TRIAL_REELS_TOOL,
      arguments: {
        username,
        days: 180,
        format: "json",
        timeoutMs: FETCHLAYER_TOOL_TIMEOUT_MS,
      },
    },
  }, sessionId, FETCHLAYER_REQUEST_TIMEOUT_MS);
  if (result.ok) {
    const decoded = decodeMcpResponse(result.responseText, result.contentType, MCP_REQUEST_ID);
    if (decoded.ok) return decoded;
  } else if (result.error !== "fetchlayer_request_failed") {
    return result;
  }

  // Some MCP gateways return a non-conforming envelope for long-running
  // Instagram calls. FetchLayer exposes the same operation over REST, so use
  // that documented endpoint as a transport fallback with the same secret.
  let response;
  try {
    response = await fetch(FETCHLAYER_TRIAL_REELS_REST_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        username,
        days: 180,
        format: "json",
        timeoutMs: FETCHLAYER_TOOL_TIMEOUT_MS,
      }),
      signal: AbortSignal.timeout(FETCHLAYER_REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    return {
      ok: false,
      error: "fetchlayer_unavailable",
      timedOut: error?.name === "TimeoutError",
    };
  }
  if (!response.ok) {
    try {
      await response.body?.cancel();
    } catch {
      // The response body is not needed for safe status mapping.
    }
    return {
      ok: false,
      error: classifyHttpFailure(response.status),
      providerStatus: response.status,
    };
  }
  try {
    const payload = parseJson(await readBoundedResponseText(response));
    return payload && Array.isArray(payload.trialReels)
      ? { ok: true, payload }
      : { ok: false, error: "fetchlayer_request_failed" };
  } catch {
    return { ok: false, error: "fetchlayer_request_failed" };
  }
}
