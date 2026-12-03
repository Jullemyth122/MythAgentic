// Interactive SVG Service Topology + Log Root-Cause Pinning for ServerAlert Outage Room.
(() => {
  const queue = document.getElementById("inc-queue");
  const form = document.getElementById("mitigation-form");
  const svg = document.getElementById("topo-svg");
  if (!queue || !form || !svg) return;

  const cards = new Map([...document.querySelectorAll(".inc-card")].map((c) => [c.dataset.incCard, c]));
  const countEl = document.getElementById("wr-count");
  const doneEl = document.getElementById("wr-done");
  const heading = document.getElementById("wr-heading");
  const toast = document.getElementById("wr-toast");
  const sortBtn = document.getElementById("wr-sort");
  const resetBtn = document.getElementById("wr-reset");
  const pin = document.getElementById("topo-pin");

  const incSelect = form.elements.incident;
  const rootSelect = form.elements.root_service;
  const tsInput = form.elements.trigger_time;
  const rbSelect = form.elements.runbook;

  const NODE_POS = {
    "CDN Edge": [9, 43],
    "API Gateway": [158, 43],
    "Auth Service": [326, 0],
    "Checkout API": [326, 45],
    "Search Index": [326, 95],
    "Primary DB": [509, 0],
    "Redis Cache": [509, 47],
    "Stripe Webhook": [509, 95],
  };

  const RUNBOOK_CMDS = {
    "RB-101 · DB Pool Rollback": "kubectl rollout undo deploy/checkout-api --to-revision=417",
    "RB-102 · Cache Eviction Reset": "redis-cli config set maxmemory-policy volatile-lru",
    "RB-103 · WAF Rule Bypass": "edge-ctl waf disable --rule 94",
    "RB-104 · Dead-Letter Replay": "queue-ctl dlq enable --topic webhooks",
    "RB-105 · Gateway TLS Warm": "kubectl rollout restart ds/api-gateway-eu",
    "RB-106 · WAL Archive Prune": "pg-ops wal-prune --retain 12h",
  };

  let selected = "INC-401";
  const mitigated = new Set();

  function updateMetrics() {
    const total = queue.children.length;
    const active = total - mitigated.size;
    if (countEl) countEl.textContent = `${active} of ${total} firing`;
    if (doneEl) doneEl.textContent = String(mitigated.size);
    if (resetBtn) resetBtn.hidden = mitigated.size === 0;
  }

  function renderTopology() {
    const card = cards.get(selected);
    const impacted = new Set((card?.dataset.impact || "").split(",").map((s) => s.trim()).filter(Boolean));
    const root = rootSelect?.value || "";
    const isOk = mitigated.has(selected);

    for (const n of svg.querySelectorAll(".topo-node")) {
      const name = n.dataset.node;
      n.classList.remove("is-warn", "is-root", "is-ok");
      if (isOk && (impacted.has(name) || name === root)) n.classList.add("is-ok");
      else if (root && name === root) n.classList.add("is-root");
      else if (impacted.has(name)) n.classList.add("is-warn");
    }

    for (const e of svg.querySelectorAll(".topo-edge")) {
      const [a, b] = (e.dataset.edge || "").split("->");
      e.classList.remove("is-hot", "is-ok");
      if (impacted.has(a) && impacted.has(b)) e.classList.add(isOk ? "is-ok" : "is-hot");
    }

    if (pin && root && NODE_POS[root]) {
      const [x, y] = NODE_POS[root];
      pin.setAttribute("transform", `translate(${x},${y})`);
      pin.classList.add("is-on");
      const rect = pin.querySelector("rect");
      const text = pin.querySelector("text");
      if (rect) rect.setAttribute("fill", isOk ? "#10b981" : "#f43f5e");
      if (text) text.textContent = isOk ? "✓ MITIGATED" : "⚑ ROOT CAUSE";
    } else if (pin) {
      pin.classList.remove("is-on");
    }
  }

  function syncDiagnostics() {
    const id = incSelect?.value || selected;
    if (id && id !== selected) select(id, { fromForm: true });
    const card = cards.get(selected);
    if (!card) return;

    const ts = (tsInput?.value || "").trim();
    for (const line of card.querySelectorAll(".log-line")) {
      const match = ts && (line.dataset.ts === ts || line.dataset.ts?.includes(ts) || ts.includes(line.dataset.ts));
      line.classList.toggle("is-root-log", Boolean(match));
    }

    const cmdBox = card.querySelector("[data-cmd]");
    const rb = rbSelect?.value || "";
    if (cmdBox) {
      if (rb && RUNBOOK_CMDS[rb]) {
        cmdBox.classList.add("is-on");
        cmdBox.textContent = `$ ${RUNBOOK_CMDS[rb]}`;
      } else {
        cmdBox.classList.remove("is-on");
      }
    }
    renderTopology();
  }

  function select(id, opts = {}) {
    if (!cards.has(id)) return;
    selected = id;
    for (const li of queue.querySelectorAll("li")) li.classList.toggle("is-selected", li.dataset.inc === id);
    for (const [cid, c] of cards) c.classList.toggle("is-selected", cid === id);
    const card = cards.get(id);
    if (heading && card) heading.textContent = `Mitigate ${id} · ${card.dataset.title}`;
    if (!opts.fromForm && incSelect) incSelect.value = id;
    if (toast) toast.hidden = true;
    renderTopology();
  }

  queue.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-inc]");
    if (li) select(li.dataset.inc);
  });

  for (const el of [incSelect, rootSelect, tsInput, rbSelect]) {
    el?.addEventListener("change", syncDiagnostics);
    el?.addEventListener("input", syncDiagnostics);
  }

  const original = [...queue.children];
  let sorted = false;
  sortBtn?.addEventListener("click", () => {
    sorted = !sorted;
    sortBtn.setAttribute("aria-pressed", String(sorted));
    sortBtn.textContent = sorted ? "Sorted: Highest blast radius" : "Sort by blast radius";
    const items = sorted ? [...original].sort((a, b) => Number(a.dataset.rank) - Number(b.dataset.rank)) : original;
    for (const item of items) queue.append(item);
    if (sorted && items[0]) select(items[0].dataset.inc);
  });

  resetBtn?.addEventListener("click", () => {
    mitigated.clear();
    for (const li of queue.querySelectorAll("li")) li.classList.remove("is-mitigated");
    for (const c of cards.values()) {
      const st = c.querySelector("[data-status]");
      if (st) { st.className = "inc-status"; st.textContent = "FIRING"; }
      for (const l of c.querySelectorAll(".log-line")) l.classList.remove("is-root-log");
      c.querySelector("[data-cmd]")?.classList.remove("is-on");
    }
    form.reset();
    if (toast) toast.hidden = true;
    renderTopology();
    updateMetrics();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = incSelect.value || selected;
    mitigated.add(id);
    queue.querySelector(`li[data-inc="${id}"]`)?.classList.add("is-mitigated");
    const card = cards.get(id);
    const st = card?.querySelector("[data-status]");
    if (st) { st.className = "inc-status inc-status--ok"; st.textContent = "MITIGATED"; }
    if (toast) {
      toast.hidden = false;
      toast.textContent = `Mitigation applied to ${id} (${rbSelect.value || "Runbook executed"}). Topology node recovered (practice mode).`;
    }
    renderTopology();
    updateMetrics();
  });

  // Stage-level SRE Co-Pilot Bar
  const stage = document.querySelector(".wr__stage");
  if (stage) {
    const bar = document.createElement("div");
    bar.className = "workspace-copilot";
    bar.hidden = true;
    bar.innerHTML = `
      <div class="workspace-copilot__copy"><b>ServerAlert Co-Pilot</b><span class="workspace-copilot__msg">Reads error logs, pins the broken server on the live map, and prepares the one-click undo.</span></div>
      <button type="button" class="workspace-copilot__btn" id="pg-diag-btn">Find root cause</button>`;
    stage.prepend(bar);
    const reveal = () => { if (document.getElementById("assistant")) bar.hidden = false; };
    reveal();
    setTimeout(reveal, 500);

    const btn = bar.querySelector("#pg-diag-btn");
    const msg = bar.querySelector(".workspace-copilot__msg");
    btn.addEventListener("click", () => {
      const id = selected || "INC-401";
      const prompt = `Diagnose production incident ${id} on this War Room page using its logs, the Runbook Matrix, and On-Call SLA rules. Call website_fill_war_room_form for ${id} with the exact severity (SEV-1, SEV-2, or SEV-3), root_service (exact node name like Primary DB, Redis Cache, or CDN Edge), trigger_time (exact timestamp like 02:14:19), runbook, deploy_ref, page_secondary, and calm public status_update. Fill the form only — do not apply or submit it yet.`;
      document.dispatchEvent(new CustomEvent("agent:workspace", {
        detail: {
          prompt,
          onStart: () => {
            btn.disabled = true;
            btn.textContent = "Correlating logs…";
            bar.dataset.state = "busy";
            msg.textContent = `Tracing ${id} across service topology, deploy SHAs, and runbook matrix…`;
          },
          onNeedKey: () => {
            btn.disabled = false;
            btn.textContent = "Find root cause";
            bar.dataset.state = "warn";
            msg.textContent = "Connect an AI key in the assistant panel to run live diagnosis.";
          },
          onDone: (reply) => {
            btn.disabled = false;
            btn.textContent = "Find root cause";
            bar.dataset.state = "ready";
            syncDiagnostics();
            msg.textContent = reply.length > 175 ? `${reply.slice(0, 172)}…` : reply;
          },
        },
      }));
    });

    document.addEventListener("agent:filled", () => {
      syncDiagnostics();
      btn.disabled = false;
      btn.textContent = "Diagnose incident";
      bar.dataset.state = "ready";
      if (!msg.textContent || /Tracing/.test(msg.textContent)) {
        msg.textContent = "Broken server pinned on the map and rollback ready — click Undo update & restore service.";
      }
    });
  }

  renderTopology();
  updateMetrics();
})();
