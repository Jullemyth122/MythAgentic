// Read-only partner directory action for the Northstar Web Studio Partner Caller demo.
export class PartnerActions {
  static registerActions(actions) {
    actions.register({
      name: "read_partners",
      description: "Return linked partner Open Agentic Web services and their canonical URLs.",
      effect: "read",
      availability: "local-only",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => ({
        ok: true,
        partners: [
          {
            name: "MythAgentic Placement Advisor",
            url: "https://mythagentic.vercel.app",
            network: "https://mythagentic.vercel.app/placement_advisor",
            role: "Deterministic AI placement scoring, HTML fix recommendations, and V1-V4 safety vetoes.",
          },
        ],
      }),
    });
  }
}

export const registerActions = PartnerActions.registerActions;
