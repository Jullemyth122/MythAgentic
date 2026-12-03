// MythAgentic's own Open Agentic Web actions.
// Other agentic websites and personal agents can call website_score_page and website_score_spot
// to evaluate where AI belongs on a website using MythAgentic's deterministic formula and vetoes.

import { decideSpot, PLACEMENTS, RULES } from "/src/score.js";

export class AdvisorActions {
  /** Base origin for MythAgentic's deterministic scoring API. */
  static base = new URL("./", import.meta.url);

  /**
   * Register MythAgentic's public read-only advisor tools with the agentify-website runtime.
   * @param {{register: (def: object) => void}} actions
   */
  static async registerActions(actions) {
    actions.register({
      name: "score_page",
      description: "Scan a MythAgentic sample site (social, fintech, legal, logistics, devops, hotel, clinic, tours, shop, clear, cafe, warehouse, callcenter) or a public URL with permission, and return MythAgentic's deterministic placement plan, scores, page fixes, and safety vetoes (V1–V4). Read-only; uses zero AI for numbers.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          sample: {
            type: "string",
            enum: ["social", "fintech", "devops", "logistics", "legal", "hotel", "clinic", "clear", "shop", "tours", "cafe", "warehouse", "callcenter"],
            description: "One of MythAgentic's thirteen sample sites to score.",
          },
          url: {
            type: "string",
            maxLength: 300,
            description: "Optional public https:// URL the caller has permission to scan.",
          },
        },
      },
      execute: (args) => AdvisorActions.scorePage(args),
    });

    actions.register({
      name: "score_spot",
      description: "Compute MythAgentic's exact Priority = (Friction * Value * Fit) / (Effort * Risk) score and placement decision for a single website task, enforcing rules R1–R6 and safety vetoes V1–V4.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "friction", "value", "fit", "effort", "risk"],
        properties: {
          kind: { type: "string", enum: ["form", "compare", "answers", "action", "partner", "followup", "page"], description: "Task kind." },
          friction: { type: "integer", minimum: 1, maximum: 5, description: "How hard the task is on the page (1–5)." },
          value: { type: "integer", minimum: 1, maximum: 5, description: "Business value of completing the task (1–5)." },
          fit: { type: "integer", minimum: 1, maximum: 5, description: "How well an AI agent fits the task (1–5)." },
          effort: { type: "integer", minimum: 1, maximum: 5, description: "Engineering effort to connect (1–5)." },
          risk: { type: "integer", minimum: 1, maximum: 5, description: "Safety and privacy risk (1–5; 5 triggers vetoes)." },
          minors: { type: "boolean", description: "True if the task collects minors' data (V4)." },
          secrets: { type: "boolean", description: "True if the task asks for passwords, SSN, ID or card numbers (V3)." },
          regulated: { type: "boolean", description: "True if the task involves personal health, legal or financial records (V2)." },
          payment: { type: "boolean", description: "True if the task completes a payment (V1)." },
        },
      },
      execute: (args) => AdvisorActions.scoreSpot(args),
    });
  }

  /** @param {{sample?: string, url?: string}} args */
  static async scorePage({ sample, url } = {}) {
    if (!sample && !url) return { ok: false, reason: "Pass either sample (e.g. 'clinic', 'clear', 'social') or a public url." };
    const endpoint = new URL("/api/score-page", AdvisorActions.base);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sample ? { sample } : { url, permission: true }),
    });
    const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    if (!res.ok) return { ok: false, reason: data.error || `HTTP ${res.status}` };
    return { ok: true, ...data };
  }

  /** @param {Record<string, unknown>} args */
  static scoreSpot(args) {
    const spot = {
      id: "spot:custom",
      kind: args.kind,
      scores: {
        friction: Number(args.friction),
        value: Number(args.value),
        fit: Number(args.fit),
        effort: Number(args.effort),
        risk: Number(args.risk),
      },
      flags: {
        minors: Boolean(args.minors),
        secrets: Boolean(args.secrets),
        regulated: Boolean(args.regulated),
        payment: Boolean(args.payment),
      },
      signals: [{ id: "caller", text: "Caller-supplied signal 1" }, { id: "caller2", text: "Caller-supplied signal 2" }],
    };
    const res = decideSpot(spot);
    return {
      ok: true,
      priority: Number(res.priority.toFixed(1)),
      decision: res.decision,
      placement: PLACEMENTS[res.placement] ?? res.placement,
      rules: res.rules.map((id) => ({ id, text: RULES[id] })),
      note: res.note,
    };
  }
}

export const registerActions = AdvisorActions.registerActions;
