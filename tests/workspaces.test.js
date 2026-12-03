import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { crawlSite } from "../src/scanner/crawl.js";
import { folderFetcher, parse } from "../src/scanner/node.js";
import { findSpots, siteNameOf } from "../src/spots.js";
import { decidePlan } from "../src/score.js";
import { buildPack } from "../src/pack/build.js";
import { checkSchema } from "../vendor/agentify-website/runtime/actions.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

async function scan(name) {
  const origin = `https://${name}.test`;
  const crawl = await crawlSite(`${origin}/`, { fetcher: folderFetcher(path.join(root, "test-sites", name), origin), parse });
  const { size, spots } = findSpots(crawl);
  return { siteName: siteNameOf(crawl), plan: decidePlan(spots, { size }) };
}

for (const [sample, formTool, vetoPath] of [
  ["fintech", "fill_desk_form", "/treasury/wire-login.html"],
  ["devops", "fill_war_room_form", "/ops/secrets-vault.html"],
  ["logistics", "fill_console_form", "/carrier-vault.html"],
  ["legal", "fill_redline_form", "/portal/client-vault.html"],
]) {
  test(`${sample}: interactive workspace scans deterministically, enforces V3 veto, and passes build_network.mjs --check`, async () => {
    const { siteName, plan } = await scan(sample);
    const veto = plan.find((d) => d.decision === "veto" && d.spot.source?.path === vetoPath);
    assert.ok(veto, `${sample} should veto ${vetoPath}`);
    assert.ok(veto.rules.includes("V3"), `${sample} veto should cite V3`);

    const out = await mkdtemp(path.join(os.tmpdir(), `mythagentic-ws-${sample}-`));
    try {
      const pack = await buildPack({ siteName, plan, siteDir: path.join(root, "test-sites", sample), outDir: out });
      assert.equal(pack.ok, true, pack.check);
      assert.ok(pack.tools.includes(formTool), `expected ${formTool} in ${pack.tools.join(", ")}`);

      const { PackActions } = await import(pathToFileURL(path.join(out, "site-actions.js")).href);
      PackActions.usePlacement(JSON.parse(await readFile(path.join(out, "placement.json"), "utf8")));
      const registered = [];
      await PackActions.registerActions({
        register(def) {
          checkSchema(def.inputSchema);
          registered.push(def.name);
        },
      });
      assert.ok(registered.includes(formTool));
    } finally {
      await rm(out, { recursive: true, force: true });
    }
  });
}
