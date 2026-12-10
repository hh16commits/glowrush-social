import test from "node:test";
import assert from "node:assert/strict";
import { normalizeMetaGraphError, formatMetaGraphError } from "../meta-api-error.js";

test("normalizes Meta Graph API access errors without exposing unapproved fields", () => {
  const normalized=normalizeMetaGraphError({
    type:"OAuthException",
    code:200,
    error_subcode:5258005,
    message:"API access blocked.",
    fbtrace_id:"A1B2C3",
    access_token:"must-not-be-copied",
    error_user_msg:"Sensitive or localized detail"
  });
  assert.deepEqual(normalized,{
    type:"OAuthException",
    code:200,
    subcode:5258005,
    message:"API access blocked.",
    fbtraceId:"A1B2C3"
  });
  assert.equal(Object.hasOwn(normalized,"access_token"),false);
  assert.equal(Object.hasOwn(normalized,"error_user_msg"),false);
});

test("normalizes numeric-string codes and rejects invalid or oversized values", () => {
  assert.deepEqual(normalizeMetaGraphError({
    code:"200",
    error_subcode:"5258005",
    type:"OAuthException",
    message:"  API access blocked.  ",
    fbtrace_id:"x".repeat(140)
  }),{
    type:"OAuthException",
    code:200,
    subcode:5258005,
    message:"API access blocked.",
    fbtraceId:"x".repeat(120)
  });
  assert.deepEqual(normalizeMetaGraphError({code:"not-a-number",error_subcode:{value:1}}),{
    type:null,code:null,subcode:null,message:null,fbtraceId:null
  });
});

test("formats Meta errors with code and subcode for operators", () => {
  assert.equal(
    formatMetaGraphError({code:200,subcode:5258005,message:"API access blocked."}),
    "Meta Graph API request failed (code 200) / subcode 5258005: API access blocked."
  );
  assert.equal(formatMetaGraphError({}),"Meta Graph API request failed");
});
