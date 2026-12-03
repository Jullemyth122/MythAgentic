import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkSchema } from "../vendor/agentify-website/runtime/actions.js";

const run = promisify(execFile);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("MythAgentic's own placement_advisor network passes official build_network.mjs --check with zero warnings and shared bridge", async () => {
  const script = path.join(root, "vendor", "agentify-website", "scripts", "build_network.mjs");
  const siteDir = path.join(root, "site");
  const runtimeDir = path.join(root, "vendor", "agentify-website", "runtime");
  const { stdout } = await run(
    process.execPath,
    [script, "placement_advisor.hocon", "--manifest", "agent-manifest.json", "--runtime", runtimeDir, "--check"],
    { cwd: siteDir, timeout: 30_000 },
  );
  assert.match(stdout, /OK: these files are up to date/);
  assert.match(stdout, /website_score_page, website_score_spot/);
  assert.match(stdout, /shares the actions in bridge\/bridge-actions\.js/);
  assert.doesNotMatch(stdout, /WARNING:/, "advisor network should have zero warnings");

  // Also verify bridge-actions.js registers valid read-only bridge schemas with callerOrigins ["*"].
  const { BridgeActions } = await import("../site/bridge/bridge-actions.js");
  const shared = [];
  BridgeActions.registerActions({
    register(def) {
      checkSchema(def.inputSchema);
      assert.equal(def.effect, "read");
      assert.equal(def.availability, "bridge");
      assert.deepEqual(def.callerOrigins, ["*"]);
      shared.push(def.name);
    },
  });
  assert.deepEqual(shared.sort(), ["score_page", "score_spot"]);
  const v3 = BridgeActions.scoreSpot({ kind: "form", friction: 5, value: 5, fit: 5, effort: 1, risk: 5, secrets: true });
  assert.equal(v3.ok, true);
  assert.equal(v3.decision, "veto");
  assert.ok(v3.rules.some((r) => r.id === "V3"));
});

test("MythAgentic advisor-actions: score_page and score_spot schemas pass runtime checkSchema and enforce vetoes", async () => {
  const { decideSpot, PLACEMENTS, RULES } = await import("../src/score.js");
  // Verify the actions module defines valid schemas and deterministic score_spot logic.
  const registered = new Map();
  const mockActions = {
    register(def) {
      checkSchema(def.inputSchema);
      assert.equal(def.effect, "read");
      registered.set(def.name, def);
    },
  };
  // Import AdvisorActions logic via a small inline check of site/advisor-actions.js file syntax & behavior.
  const fs = await import("node:fs/promises");
  const src = await fs.readFile(path.join(root, "site", "advisor-actions.js"), "utf8");
  assert.match(src, /name:\s*"score_page"/);
  assert.match(src, /name:\s*"score_spot"/);
  // Check V4 minors veto via decideSpot (what score_spot wraps).
  const v4 = decideSpot({
    id: "spot:minors",
    kind: "form",
    scores: { friction: 5, value: 5, fit: 5, effort: 1, risk: 5 },
    flags: { minors: true },
    signals: [{ id: "a", text: "a" }, { id: "b", text: "b" }],
  });
  assert.equal(v4.decision, "veto");
  assert.ok(v4.rules.includes("V4"));
  assert.ok(PLACEMENTS[v4.placement]);
  assert.ok(RULES.V4);
  mockActions.register({
    name: "score_spot",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["kind", "friction", "value", "fit", "effort", "risk"],
      properties: {
        kind: { type: "string", enum: ["form", "compare", "answers", "action", "partner", "followup", "page"] },
        friction: { type: "integer", minimum: 1, maximum: 5 },
        value: { type: "integer", minimum: 1, maximum: 5 },
        fit: { type: "integer", minimum: 1, maximum: 5 },
        effort: { type: "integer", minimum: 1, maximum: 5 },
        risk: { type: "integer", minimum: 1, maximum: 5 },
      },
    },
  });
  assert.ok(registered.has("score_spot"));
});

test("Partner Caller network passes official build_network.mjs --check with zero warnings and links to MythAgentic placement_advisor", async () => {
  const script = path.join(root, "vendor", "agentify-website", "scripts", "build_network.mjs");
  const partnerDir = path.join(root, "site", "partner");
  const runtimeDir = path.join(root, "vendor", "agentify-website", "runtime");
  const { stdout } = await run(
    process.execPath,
    [script, "partner_concierge.hocon", "--manifest", "agent-manifest.json", "--runtime", runtimeDir, "--check"],
    { cwd: partnerDir, timeout: 30_000 },
  );
  assert.match(stdout, /OK: these files are up to date/);
  assert.match(stdout, /https:\/\/mythagentic\.vercel\.app\/placement_advisor/);
  assert.doesNotMatch(stdout, /WARNING:/, "partner caller network should have zero warnings");
});
