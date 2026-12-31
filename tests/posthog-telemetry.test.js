import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const posthog = readFileSync(new URL("../posthog.js", import.meta.url), "utf8");

function extractFunction(source, marker) {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `missing function: ${marker}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  let state = "code";
  let escaped = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (state === "single" || state === "double" || state === "template") {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if ((state === "single" && ch === "'") ||
               (state === "double" && ch === '"') ||
               (state === "template" && ch === "`")) state = "code";
      continue;
    }
    if (state === "line") { if (ch === "\n") state = "code"; continue; }
    if (state === "block") {
      if (ch === "*" && next === "/") { state = "code"; i++; }
      continue;
    }
    if (ch === "/" && next === "/") { state = "line"; i++; continue; }
    if (ch === "/" && next === "*") { state = "block"; i++; continue; }
    if (ch === "'") { state = "single"; continue; }
    if (ch === '"') { state = "double"; continue; }
    if (ch === "`") { state = "template"; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`unbalanced function: ${marker}`);
}

const helpers = [
  extractFunction(worker, "function deferTelemetry(ctx, task)"),
  extractFunction(worker, "async function captureOutcome(ctx,env,distinctId,handled,describe)")
].join("\n");

function makeContext() {
  const context = { events: [], logs: [] };
  context.captureEvent = async (...args) => { context.events.push(args); };
  context.logPublishOutcome = async (...args) => { context.logs.push(args); };
  vm.createContext(context);
  new vm.Script(helpers).runInContext(context);
  return context;
}

test("captureOutcome returns the original response without waiting for telemetry", async () => {
  const context = makeContext();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let background;
  let analyticsFinished = false;
  context.captureEvent = async () => { await gate; analyticsFinished = true; };
  context.ctx = { waitUntil(promise) { background = promise; } };
  context.env = {};
  context.response = new Response(JSON.stringify({ ok: true, id: "post-1" }));
  const returned = await vm.runInContext(
    "captureOutcome(ctx, env, undefined, Promise.resolve(response), () => [['post_created', {post_id:'post-1'}]])",
    context
  );
  assert.equal(returned, context.response);
  assert.ok(typeof background?.then === "function");
  assert.equal(analyticsFinished, false);
  release();
  await background;
  assert.equal(analyticsFinished, true);
});

test("captureOutcome clones the response before the caller can consume its body", async () => {
  const context = makeContext();
  let cloneCalled = false;
  let background;
  const ctx = { waitUntil(promise) { background = promise; } };
  const response = new Response(JSON.stringify({ ok: true }));
  const telemetryResponse = new Response(JSON.stringify({ ok: true }));
  response.clone = () => {
    cloneCalled = true;
    return telemetryResponse;
  };
  context.ctx = ctx;
  context.env = {};
  context.response = response;
  const returned = await vm.runInContext(
    "captureOutcome(ctx, env, undefined, Promise.resolve(response), () => [['body_safe', {}]])",
    context
  );
  assert.equal(returned, response);
  assert.equal(cloneCalled, true);
  await response.text();
  await background;
  assert.deepEqual(context.events.map(item => item[2]), ["body_safe"]);
});

test("deferTelemetry does not throw when waitUntil registration fails", async () => {
  const context = makeContext();
  let taskRan = false;
  context.ctx = { waitUntil() { throw new Error("execution context unavailable"); } };
  context.task = () => { taskRan = true; };
  assert.doesNotThrow(() => vm.runInContext("deferTelemetry(ctx, task)", context));
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(taskRan, true);
});

test("captureOutcome returns the original response when cloning is unavailable", async () => {
  const context = makeContext();
  let waitUntilCalled = false;
  const response = new Response("still readable");
  response.clone = () => { throw new TypeError("body already used"); };
  context.ctx = { waitUntil() { waitUntilCalled = true; } };
  context.env = {};
  context.response = response;
  const returned = await vm.runInContext(
    "captureOutcome(ctx, env, undefined, Promise.resolve(response), () => [['event', {}]])",
    context
  );
  assert.equal(returned, response);
  assert.equal(waitUntilCalled, false);
  assert.equal(await returned.text(), "still readable");
});

test("captureOutcome registers work with waitUntil and dispatches all described events", async () => {
  const context = makeContext();
  const ctx = { waitUntil(promise) { this.promise = promise; } };
  const response = new Response(JSON.stringify({ ok: true }));
  context.ctx = ctx;
  context.env = {};
  context.response = response;
  await vm.runInContext(
    "captureOutcome(ctx, env, undefined, Promise.resolve(response), () => [['one', {n:1}], ['two', {n:2}]])",
    context
  );
  assert.ok(typeof ctx.promise?.then === "function");
  await ctx.promise;
  assert.deepEqual(context.events.map(item => item[2]), ["one", "two"]);
  assert.equal(context.logs.length, 2);
});

test("telemetry failures do not reject the deferred task", async () => {
  const context = makeContext();
  context.captureEvent = async () => { throw new Error("analytics offline"); };
  const ctx = { waitUntil(promise) { this.promise = promise; } };
  context.ctx = ctx;
  context.env = {};
  context.response = new Response(JSON.stringify({ ok: true }));
  await vm.runInContext(
    "captureOutcome(ctx, env, undefined, Promise.resolve(response), () => [['event', {}]])",
    context
  );
  await assert.doesNotReject(ctx.promise);
});

test("all response-derived telemetry call sites pass the execution context", () => {
  assert.equal((worker.match(/captureOutcome\(env,/g) || []).length, 0);
  assert.ok((worker.match(/captureOutcome\(ctx,env,/g) || []).length >= 14);
  assert.match(worker, /async fetch\(request, env, ctx\)/);
});

test("observeAI preserves a successful AI result without waiting for telemetry", async () => {
  const source = extractFunction(posthog, "export function observeAI(env, distinctId, spanName, ctx)").replace(/^export\s+/, "");
  const context = { captureGeneration() { return new Promise(() => {}); } };
  vm.createContext(context);
  new vm.Script(source).runInContext(context);
  let scheduled;
  const result = { response: "generated" };
  context.env = {
    POSTHOG_PROJECT_TOKEN: "test-token",
    POSTHOG_HOST: "https://example.invalid",
    AI: { async run() { return result; } }
  };
  context.ctx = { waitUntil(promise) { scheduled = promise; } };
  context.observed = vm.runInContext("observeAI(env, 'admin-1', 'caption', ctx)", context);
  const actual = await context.observed.AI.run("model", {});
  assert.equal(actual, result);
  assert.ok(scheduled instanceof Promise);
});

test("observeAI preserves the original AI error when waitUntil registration throws", async () => {
  const source = extractFunction(posthog, "export function observeAI(env, distinctId, spanName, ctx)").replace(/^export\s+/, "");
  const context = { captureGeneration() { return new Promise(() => {}); } };
  vm.createContext(context);
  new vm.Script(source).runInContext(context);
  const originalError = new Error("AI unavailable");
  context.env = {
    POSTHOG_PROJECT_TOKEN: "test-token",
    POSTHOG_HOST: "https://example.invalid",
    AI: { async run() { throw originalError; } }
  };
  context.ctx = { waitUntil() { throw new Error("context closed"); } };
  context.observed = vm.runInContext("observeAI(env, 'admin-1', 'caption', ctx)", context);
  await assert.rejects(context.observed.AI.run("model", {}), error => error === originalError);
});

test("AI telemetry is deferred with waitUntil and exception autocapture is disabled", () => {
  assert.match(posthog, /observeAI\(env, distinctId, spanName, ctx\)/);
  assert.match(posthog, /ctx\.waitUntil\(telemetry\)/);
  assert.match(posthog, /enableExceptionAutocapture: false/);
});


test("all three AI endpoints route Workers AI through observeAI", () => {
  const routes = [
    /generateContentIdeas\(request,observeAI\(env,adminContext\(request\)\.id,"content_ideas",ctx\)\)/,
    /generateCaption\(request,observeAI\(env,adminContext\(request\)\.id,"caption",ctx\)\)/,
    /translateCaption\(request,observeAI\(env,adminContext\(request\)\.id,"caption_translation",ctx\)\)/
  ];
  for (const route of routes) assert.match(worker, route);
  assert.equal((worker.match(/env\.AI\.run\(/g) || []).length, 3);
});

test("AI generation telemetry uses an allowlisted metadata payload only", () => {
  const source = extractFunction(posthog, "async function captureGeneration(env, distinctId, spanName, model, options, result, failure, latency)");
  assert.match(source, /\$ai_model: model/);
  assert.match(source, /\$ai_input_tokens: result\?\.usage\?\.prompt_tokens/);
  assert.match(source, /\$ai_output_tokens: result\?\.usage\?\.completion_tokens/);
  assert.match(source, /\$ai_latency: latency/);
  assert.doesNotMatch(source, /\$ai_input\s*:|\$ai_output_choices\s*:|options\?\.messages|result\?\.response/);
});


test("internal API errors expose a stable generic message, not exception details", () => {
  const source = extractFunction(worker, "function safeInternalErrorResponse()");
  const context = { json(data, status) { return { data, status }; } };
  vm.createContext(context);
  new vm.Script(source).runInContext(context);
  const response = vm.runInContext("safeInternalErrorResponse()", context);
  assert.equal(response.status, 500);
  assert.deepEqual(JSON.parse(JSON.stringify(response.data)), {
    ok: false,
    error: "internal_error",
    message: "Внутренняя ошибка сервера. Повторите попытку позже."
  });
  assert.match(worker, /return safeInternalErrorResponse\(\);/);
  assert.doesNotMatch(worker, /message: error instanceof Error \? error\.message/);
});
