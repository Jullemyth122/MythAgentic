# MythAgentic — Agent Placement Advisor

> **Don't put a chatbot everywhere. The page is the interface.**
> An open agentic website & generator for the [Cognizant Open Agentic Web Challenge](https://github.com/cognizant-ai-labs/agentic-web).

MythAgentic scans any website task by task, measures real DOM friction with deterministic code (**zero AI-generated numbers**), enforces hard safety vetoes (**V1–V4**), and tells the owner **where AI pays off, what kind of non-chatbot interface fits best, and where plain HTML beats AI**. Then it compiles only the approved spots into a validated, standards-compliant **Open Agentic Web** pack (`build_network.mjs --check`).

MythAgentic is **itself** a live, cross-origin Open Agentic Website: a 2-agent Neuro SAN network (`placement_advisor` + `risk_officer`) exposing read-only `website_score_page` and `website_score_spot` via the official action bridge so other agent websites can call it directly.

---

## Why MythAgentic Stands Out

### 1. Deterministic Spine + Hard Safety Vetoes (Zero AI Hallucinated Scores)
Code measures every page (`linkedom` + `@mozilla/readability` + structural simhash template grouping); a fixed formula ranks every task:

```text
Priority = (Friction × Value × Fit) ÷ (Effort × Risk)      each part 1–5, max 125
```

- **Add an agent** only when `Priority ≥ 20` and `Fit ≥ 3` (capped by site size under rule `R3`).
- **Fix the page** when plain HTML solves the problem cheaper and faster (e.g. publishing prices or opening hours) — MythAgentic even renders a **"Preview the HTML Fix ($0/month)"** snippet.
- **Fine as is** when nothing needs AI (proven by **Sunrise Bakery**, where MythAgentic recommends **0 agents**).
- **Hard Risk-5 Safety Vetoes** (always enforced regardless of score):
  - **`V1` Payments:** prepare only; visitor confirms in the site's own checkout.
  - **`V2` Regulated data (health / legal / finance):** public facts only; personal cases route to a human.
  - **`V3` Secrets (passwords, SSN, tax ID, cards):** never pass through an agent; excluded from `agentTools`.
  - **`V4` Minors' data / children's services:** no agent ever recommended.

### 2. AI Beyond Chatbots — Auto-Generated Inline Surfaces + 5 Reference Host-App Workspaces
Instead of trapping every task inside a generic chat bubble, MythAgentic mounts task-matched, **zero-chat-first** interfaces on top of the official vendored runtime:
- **Auto-generated for any scanned URL or sample:** Inline form **Magic Fill** bars, **Table Compare Lens**, and **Cited Answer Desk** injected automatically by `src/pack/assistant-dock.js`.
- **5 Reference Host-App Workspaces** wired cleanly to MythAgentic's `agent:workspace` / `agent:prescreen` hook (`AssistantDock.runQuietly()` → `website_fill_*` → host-app pin/redline visuals, human always clicks confirm):

| Surface | Where It Appears | What Happens on the Page |
|---|---|---|
| **Video Frame Shield** | Clipwave Moderation Queue (`moderators/queue.html`) | One-click **`Scan video frames`** inspects the clip's simulated frame-by-frame visual &amp; spoken-audio transcript timeline (not just titles), enforces **`Kids-Safe Lock`** + custom feed filters, drops a crimson **`⚑ 0:08` Flag Pin** on the timeline, and drafts removal for human review. |
| **Invoice & Scam Radar** | LedgerGuard AP Audit (`audit/desk.html`) | One-click **`Audit invoice`** cross-checks Invoice vs. PO lines, catches duplicate bills & fake-domain bank scams, drops a crimson **`⚑ DIFF PIN`** (`+$420`), and lets visitors **`+ Check your own bill`** live. |
| **Contract & Lease Redliner** | ClauseLens Contract Desk (`review/redline.html`) | One-click **`Scan clauses`** catches unfair clauses & resolves client/lease disagreements with **`Fair compromise:`** fallback wording, plus **`+ Paste your own contract`** to test any agreement live. |
| **Auto-Scanner Freight Tracker** | Wayfinder Freight Hub (`track/console.html`) | Carrier barcode & scale scanners auto-feed updates → AI pins the stuck hub (`⚑ EXC-WGT`) and drafts the replacement & claim → the operations lead clicks **Confirm** (`✓ RESOLVED`). |
| **Live Outage & Rollback Map** | ServerAlert Outage Room (`ops/war-room.html`) | One-click **`Find root cause`** reads error logs, pins **`⚑ ROOT CAUSE`** onto the broken server (`Primary DB`), highlights the trigger log (`02:14:19`), and prepares the one-click undo (`Undo update & restore service`). |
| **Live Action Bridge & Partner Caller** | MythAgentic Homepage (`#a2a`) + `/partner/` | Runs the vendored `ActionBridgeClient` over a sandboxed `/bridge/action-bridge.html` iframe + `MessageChannel` (`nsdeploy-actions-v1`), plus a live linked partner network (`site/partner/`) declaring `allowed_peers` & `links.json` to invoke `placement_advisor` after visitor consent. |

---

## Verified Proof (`npm run proof` & `npm test`)

Measured across **13 full, custom-designed sample applications (129 pages total)** featuring **5 flagship interactive workspaces**, customer websites, and frontline staff onboarding handbooks:

| Sample | Business | Pages | Agent | Fix HTML | Veto | Fine | Form Fields → 1 Sentence | Repeatability | Official `--check` |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| `social` | Clipwave (Video Frame Shield & Kids-Safe) | 16 | 3 | 0 | 2 (`V3`,`V4`) | 2 | 9 → 1 | 5/5 (100%) | PASS (11 tools) |
| `fintech` | LedgerGuard (Invoice & Scam Radar) | 6 | 2 | 0 | 1 (`V3`) | 2 | 9 → 1 | 5/5 (100%) | PASS (10 tools) |
| `legal` | ClauseLens (Contract & Lease Redliner) | 6 | 2 | 0 | 1 (`V3`) | 2 | 8 → 1 | 5/5 (100%) | PASS (10 tools) |
| `logistics` | Wayfinder (Auto-Scanner Freight Hub) | 6 | 3 | 0 | 1 (`V3`) | 1 | 8 → 1 | 5/5 (100%) | PASS (11 tools) |
| `devops` | ServerAlert (Outage & Rollback Map) | 6 | 2 | 0 | 1 (`V3`) | 2 | 9 → 1 | 5/5 (100%) | PASS (10 tools) |
| `hotel` | Harborline Coastal Hotel (Live Price Calculator) | 9 | 2 | 0 | 0 (`V1` guard) | 1 | 12 → 1 | 5/5 (100%) | PASS (10 tools) |
| `clinic` | Brightside Dental Clinic | 6 | 2 | 2 | 1 (`V2`) | 0 | 12 → 1 | 5/5 (100%) | PASS (10 tools) |
| `tours` | Blue Bay Island Tours | 11 | 3 | 0 | 0 | 1 | 8 → 1 | 5/5 (100%) | PASS (11 tools) |
| `shop` | Oakline & Co. Furniture | 12 | 2 | 1 | 0 | 1 | 8 → 1 | 5/5 (100%) | PASS (10 tools) |
| `clear` | Sunrise Bakery | 4 | 0 | 0 | 0 | 2 | — | 5/5 (100%) | 0 agents (verified) |
| `cafe` | Corner Street Coffee (Handbook) | 13 | 3 | 0 | 0 | 1 | 8 → 1 | 5/5 (100%) | PASS (11 tools) |
| `warehouse` | Swiftline Logistics (Floor Guide) | 12 | 3 | 0 | 0 | 1 | 9 → 1 | 5/5 (100%) | PASS (11 tools) |
| `callcenter` | Northstar Support (BPO Handbook) | 12 | 3 | 0 | 1 (`V3`) | 1 | 9 → 1 | 5/5 (100%) | PASS (11 tools) |

- **Determinism:** `65/65` consecutive scans identical (`100.0%` reproducible, `0` AI-generated numbers).
- **Generated Packs:** `12/12` pass `vendor/agentify-website/scripts/build_network.mjs --check` (`clear` verified `0` agents).
- **MythAgentic Advisor Network:** `PASS` with **0 errors, 0 warnings**, verified cross-origin with `check_partner.mjs` sharing read-only `score_page` and `score_spot` via `bridge/bridge-actions.js`.
- **Automated Test Suite:** `56/56` unit, scanner, golden-plan, workspace, mirror, dock, pack, advisor, and partner-composition tests passing (`npm test`).

---

## Architecture

```text
  Owner / Visitor Browser                         Node / Vercel Serverless
  ┌─────────────────────────────────────────┐     ┌──────────────────────────────┐
  │ site/index.html (Analyzer + A2A Demo)   │────▶│ /api/scan  (robots + crawl)  │
  │  • 4-Step Judge Tour + Scan Pipeline    │◀────│  DOM signals + simhash       │
  │  • Placement Map + HTML Fix Preview     │     │  0 LLM calls, 0 keys         │
  │  • Improve with AI (owner copy tuning)  │     │                              │
  │  • Before / After Interactive Preview   │────▶│ /api/pack  (official format) │
  │  • Mounted 2-Agent Advisor (runtime/)   │◀────│  build_network.mjs --check   │
  │    placement_advisor ──▶ risk_officer   │     │  + downloadable ZIP pack     │
  └─────────────────────────────────────────┘     └──────────────────────────────┘
                       ▲
                       │ Cross-origin Open Agentic Web (CORS + Action Bridge)
                       │ /.well-known/nsdeploy.json · /agent-manifest.json
                       │ /bridge/bridge-actions.js -> score_page, score_spot
           Other Agentic Websites / Personal Agents
```

---

## Open Agentic Web Challenge Compliance

| Requirement | Status | Implementation |
|---|---|---|
| Official vendored `runtime/` unchanged | ✅ | `vendor/agentify-website/runtime/` mounted at `/runtime/` and bundled into every pack |
| Neuro SAN HOCON → `.network.json` | ✅ | `site/placement_advisor.hocon` (2 agents: `placement_advisor`, `risk_officer`) + generated packs |
| Official `build_network.mjs --check` | ✅ | 0 errors, 0 warnings on MythAgentic + 12/12 sample packs + mirror & companion packs |
| Cross-origin `check_partner.mjs` | ✅ | `OK: .../placement_advisor can be called from other sites` with shared `score_page` & `score_spot` |
| BYOK (Visitor's own LLM key) | ✅ | Gemini, Meta Model API, OpenRouter, or any OpenAI-compatible router (stored in browser `localStorage` only) |
| Confirmation dialogs on irreversible actions | ✅ | Official `AssistantMount.review` dialog on every `send_*` form submission |
| Privacy & scanning ethics | ✅ | Respects `robots.txt`, skips cart/checkout/account pages, never logs in, never sends forms during scan |

### Calling MythAgentic from Another Agentic Website

Any partner agentic website can connect to MythAgentic's deterministic placement advisor:

```json
// In partner's agent-manifest.json
"allowed_peers": ["https://your-mythagentic-domain.vercel.app"]

// In partner's .hocon
"tools": ["https://your-mythagentic-domain.vercel.app/placement_advisor"],
"link_labels": {
  "https://your-mythagentic-domain.vercel.app/placement_advisor": "MythAgentic Placement Advisor"
}
```

Or query the public read-only JSON endpoint directly:

```shell
curl -s http://localhost:8090/api/score-page?sample=clinic
```

---

## Quick Start

Requires **Node.js 22+**.

```shell
npm install
npm start                # opens http://localhost:8090
```

Optional: create a `.env` file (ignored by git) with `GEMINI_API_KEY=...` or `META_API_KEY=...`, or click **AI key** in the top-right corner of the UI to configure Gemini, Meta, OpenRouter, or any OpenAI-compatible provider directly in your browser. Scanning and scoring never require an API key.

### Verification Commands

```shell
npm test                 # runs all 56 tests (scanner, golden plans, workspaces, packs, advisor, bridge, partner)
npm run proof            # runs 65-scan determinism proof + 12 pack checks + V1-V4 checks
npm run scan -- legal    # CLI scan of any sample: social, fintech, legal, logistics, devops, hotel, clinic, tours, shop, clear, cafe, warehouse, callcenter
```

### Deploy to Vercel

[`vercel.json`](vercel.json) and [`api/index.mjs`](api/index.mjs) are pre-configured with CORS headers for all Open Agentic Web discovery and bridge files:

```shell
npx vercel --prod
```

---

## Project Layout

| Path | Purpose |
|---|---|
| `src/score.js` | Deterministic formula `Priority = (F×V×Fi)÷(E×R)`, rules `R1–R6`, safety vetoes `V1–V4` |
| `src/spots.js` | Converts measured DOM signals into scored spots with quoted evidence |
| `src/scanner/` | Polite HTTP crawler, `robots.txt`, sitemap, DOM measurement, simhash template grouping |
| `src/pack/` | Official agent pack builder, zero-chat inline AI surfaces (`assistant-dock.js`), `site-actions.js`, mirror & companion modes, ZIP |
| `site/` | MythAgentic analyzer UI + MythAgentic's own Open Agentic Web network (`placement_advisor.hocon`, `agent-manifest.json`, `.well-known/`, `bridge/bridge-actions.js`, `partner/`, `site.js`) |
| `server/server.mjs` | Local server & shared request handler (`/api/scan`, `/api/score-page`, `/api/pack`, `/api/zip`, on-demand `/generated/<sample>/` auto-build, BYOK relay) |
| `api/index.mjs` & `vercel.json` | Vercel Serverless adapter with full Open Agentic Web CORS headers |
| `test-sites/` | 13 custom-designed sample sites including 5 flagship interactive workspaces (`social`, `fintech`, `legal`, `logistics`, `devops`) |
| `scripts/proof.mjs` | Reproducibility, pack compliance, and safety veto proof runner (`npm run proof`) |
| `tests/` | `node --test` suite (56 tests covering golden plans, workspaces, packs, dock citations, mirror, advisor network, and partner composition) |
| `vendor/agentify-website/` | Official Cognizant AI Labs Open Agentic Web skill & browser runtime, untouched |

## Licence

MIT — see [LICENSE](LICENSE). `vendor/agentify-website/` is Apache-2.0 (Cognizant AI Labs).
