// Mounts MythAgentic's own 2-agent Open Agentic Web assistant (placement_advisor + risk_officer)
// using the vendored official agentify-website runtime.

export class AssistantMount {
  static GREETING = "Hi! I'm the MythAgentic Placement Advisor (with our Risk Officer specialist). Ask me to score any sample site or custom task — I run our deterministic formula and safety vetoes (V1–V4) with zero AI-invented numbers.";

  static DIALOGS = {};

  static async seedServerKeyIfAvailable() {
    try {
      const KEY = "nsweb-byok-profiles-v1";
      const existing = JSON.parse(localStorage.getItem(KEY) || "null");
      if (existing?.profiles?.length) return;
      const res = await fetch("/api/ai-status");
      if (!res.ok) return;
      const data = await res.json();
      const providers = data?.providers ?? {};
      const pick = providers.meta?.serverKey ? providers.meta : providers.gemini?.serverKey ? providers.gemini : null;
      if (!pick) return;
      const now = new Date().toISOString();
      localStorage.setItem(KEY, JSON.stringify({
        version: 1,
        selectedId: "mythagentic",
        updatedAt: now,
        profiles: [{
          id: "mythagentic",
          runner: false,
          updatedAt: now,
          name: pick.name,
          key: "server",
          model: pick.model,
          router: pick.router,
        }],
      }));
    } catch { /* optional */ }
  }

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      await AssistantMount.seedServerKeyIfAvailable();
      const { boot } = await import("/runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("/runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "Add an AI key (top-right AI key button or settings below) to chat with MythAgentic's 2-agent advisor."
          : "Connected: placement_advisor + risk_officer ready.";
      }
      if (!needsKey) AssistantMount.greet();
      return booted.engine;
    } catch (error) {
      if (status) status.textContent = "The advisor assistant could not load. You can still scan and build packs directly.";
      console.error("MythAgentic assistant startup failed", error);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = AssistantMount.GREETING;
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
