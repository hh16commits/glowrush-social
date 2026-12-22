import test from "node:test";
import assert from "node:assert/strict";
import { normalizeMetaGraphError, formatMetaGraphError } from "../meta-api-error.js";

test("normalizes Meta Graph API access errors without exposing unapproved fields", () => {
  const normalized=normalizeMetaGraphError({
    type:"OAuthException",
    code:200,
    error_subcode:5258005,
    message:"API access blocked.",
    error_user_title:"Check app access",
    error_user_msg:"Complete required developer account actions.",
    is_transient:false,
    fbtrace_id:"A1B2C3",
    access_token:"must-not-be-copied",
    error_user_msg:"Complete required developer account actions."
  });
  assert.deepEqual(normalized,{
    type:"OAuthException",
    code:200,
    subcode:5258005,
    message:"API access blocked.",
    errorUserTitle:"Check app access",
    errorUserMessage:"Complete required developer account actions.",
    isTransient:false,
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
    error_user_title:"Title",
    error_user_msg:"Message",
    is_transient:true,
    fbtrace_id:"x".repeat(140)
  }),{
    type:"OAuthException",
    code:200,
    subcode:5258005,
    message:"API access blocked.",
    errorUserTitle:"Title",
    errorUserMessage:"Message",
    isTransient:true,
    fbtraceId:"x".repeat(120)
  });
  assert.deepEqual(normalizeMetaGraphError({code:"not-a-number",error_subcode:{value:1}}),{
    type:null,code:null,subcode:null,message:null,errorUserTitle:null,errorUserMessage:null,isTransient:null,fbtraceId:null
  });
});

test("formats Meta errors with code and subcode for operators", () => {
  assert.equal(
    formatMetaGraphError({code:200,subcode:5258005,message:"API access blocked."}),
    "Meta Graph API request failed (code 200) / subcode 5258005: API access blocked."
  );
  assert.equal(formatMetaGraphError({}),"Meta Graph API request failed");
});

test("delete-token diagnostics use the documented Meta permissions edge", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(source, /graphGet\("\/me\?fields=id,name",deleteToken\)/);
  assert.doesNotMatch(source, /graphGet\("\/me\/permissions",deleteToken\)/);
  assert.match(source, /graphGet\("\/"\+encodeURIComponent\(userId\)\+"\/permissions",deleteToken\)/);
  assert.doesNotMatch(source, /graphGet\("\/me\/accounts\?fields=/);
  assert.match(source, /verificationMethod:"user_identity_and_permissions_edge"/);
  assert.match(source, /apiSupported:verified/);
});
