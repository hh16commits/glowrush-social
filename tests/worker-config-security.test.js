import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const production = JSON.parse(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
const staging = JSON.parse(readFileSync(new URL("../wrangler.staging.jsonc", import.meta.url), "utf8"));

test("production and staging redact query parameters from Worker observability", () => {
  assert.equal(production.observability.redact_query_string, true);
  assert.equal(staging.observability.redact_query_string, true);
});

test("production config keeps Preview URLs disabled and stores credentials outside vars", () => {
  assert.equal(production.preview_urls, false);
  assert.equal(staging.preview_urls, false);
  for (const config of [production, staging]) {
    const vars = JSON.stringify(config.vars || {});
    assert.doesNotMatch(vars, /(?:FETCHLAYER_API_KEY|SOCIAL_ADMIN_API_KEY|META_\w*TOKEN|access_token)/i);
  }
});

test("production and staging keep matching additive Trial Reel catalog migrations", () => {
  const productionMigration = readFileSync(
    new URL("../db/migrations/0015_fetchlayer_trial_reel_catalog.sql", import.meta.url),
    "utf8",
  );
  const stagingMigration = readFileSync(
    new URL("../db/staging-migrations/0015_fetchlayer_trial_reel_catalog.sql", import.meta.url),
    "utf8",
  );
  assert.equal(stagingMigration, productionMigration);
});
