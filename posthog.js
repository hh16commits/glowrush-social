import { PostHog } from "posthog-node";

let warned = false;

// Workers only expose env per request, so create one client per request (or cron run)
// and `await client.shutdown(2000).catch(() => {})` before the handler returns.
export function createPostHog(env) {
  const missing = ["POSTHOG_PROJECT_TOKEN", "POSTHOG_HOST"].find((name) => !env[name]);
  if (missing) {
    // Production has no DEPLOYMENT_ENV (see /health) and stays silent.
    if (!warned && env.DEPLOYMENT_ENV && env.DEPLOYMENT_ENV !== "production") {
      warned = true;
      console.warn(`${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`);
    }
    return null;
  }
  return new PostHog(env.POSTHOG_PROJECT_TOKEN, {
    host: env.POSTHOG_HOST,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2000,
    captureAiRequestTimeoutMs: 2000,
    fetchRetryCount: 0,
    enableExceptionAutocapture: true,
    logs: { serviceName: "glowrush-social" }
  });
}

// Dedicated PostHog Logs logger. Only lines passed here are exported: console output is not.
// Keep bodies and attributes free of secrets, request data and user data. Never throws.
export async function emitLog(env, level, body, attributes) {
  try {
    const posthog = createPostHog(env);
    if (!posthog) return;
    posthog.captureLog({ level, body, attributes: { environment: env.DEPLOYMENT_ENV || "production", ...attributes } });
    await posthog.shutdown(2000);
  } catch {}
}

// Sets the person profile for a signed-in admin. posthog-node's withContext is a no-op on Workers,
// so every capture still has to pass the same distinctId itself. Never throws.
export async function identifyUser(env, distinctId, properties) {
  try {
    const posthog = createPostHog(env);
    if (!posthog) return;
    await posthog.identifyImmediate({ distinctId, properties });
    await posthog.shutdown(2000);
  } catch {}
}

// Without a distinctId (cron runs) the SDK records a personless event. Never throws.
export async function captureEvent(env, distinctId, event, properties) {
  try {
    const posthog = createPostHog(env);
    if (!posthog) return;
    await posthog.captureImmediate({ distinctId, event, properties });
    await posthog.shutdown(2000);
  } catch {}
}

// AI Observability for Workers AI, which has no PostHog wrapper. Returns env with AI.run recording one
// $ai_generation per call. Prompt and completion text is sent: drop $ai_input and $ai_output_choices
// below to exclude it. Without PostHog or an AI binding, env is returned unchanged.
export function observeAI(env, distinctId, spanName) {
  if (!env.POSTHOG_PROJECT_TOKEN || !env.POSTHOG_HOST || typeof env.AI?.run !== "function") return env;
  const run = async (model, options) => {
    const started = Date.now();
    let result;
    let failure;
    try {
      result = await env.AI.run(model, options);
      return result;
    } catch (error) {
      failure = error;
      throw error;
    } finally {
      await captureGeneration(env, distinctId, spanName, model, options, result, failure, (Date.now() - started) / 1000);
    }
  };
  return { ...env, AI: { run } };
}

// Never throws: a generation that succeeded must still reach the caller.
async function captureGeneration(env, distinctId, spanName, model, options, result, failure, latency) {
  try {
    const posthog = createPostHog(env);
    if (!posthog) return;
    const text = typeof result === "string" ? result : result?.response;
    await posthog.captureAiImmediate({
      distinctId,
      event: "$ai_generation",
      properties: {
        $ai_trace_id: crypto.randomUUID(),
        // Each request is a one-shot generation with no conversation to group.
        $ai_session_id: null,
        $ai_span_name: spanName,
        $ai_provider: "cloudflare",
        $ai_model: model,
        $ai_input: options?.messages,
        $ai_output_choices: result?.choices?.map((choice) => choice.message) ??
          (text === undefined ? undefined : [{ role: "assistant", content: text }]),
        $ai_input_tokens: result?.usage?.prompt_tokens,
        $ai_output_tokens: result?.usage?.completion_tokens,
        $ai_stop_reason: result?.choices?.[0]?.finish_reason,
        $ai_temperature: options?.temperature,
        $ai_max_tokens: options?.max_completion_tokens,
        $ai_latency: latency,
        $ai_is_error: failure !== undefined,
        $ai_error: failure === undefined ? undefined : String(failure?.message ?? failure)
      }
    });
    await posthog.shutdown(2000);
  } catch {}
}

// Workers never raise Node's uncaughtException events, so the entry handlers in worker.js report here.
// Never throws: reporting must not change the outcome of the request or cron run.
export async function reportException(env, error, distinctId) {
  try {
    const posthog = createPostHog(env);
    if (!posthog) return;
    await posthog.captureExceptionImmediate(error, { distinctId });
    await posthog.shutdown(2000);
  } catch {}
}
