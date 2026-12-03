// Interactive 5-Stage SVG Freight Corridor Map & Exception Resolution Controller for Wayfinder.
(() => {
  const queue = document.getElementById("pkg-queue");
  const form = document.getElementById("resolution-form");
  const svg = document.getElementById("route-svg");
  if (!queue || !form || !svg) return;

  const cards = new Map([...document.querySelectorAll(".pkg-card")].map((c) => [c.dataset.pkgCard, c]));
  const countEl = document.getElementById("tr-count");
  const doneEl = document.getElementById("tr-done");
  const heading = document.getElementById("tr-heading");
  const toast = document.getElementById("tr-toast");
  const sortBtn = document.getElementById("tr-sort");
  const resetBtn = document.getElementById("tr-reset");
  const progressLine = document.getElementById("route-progress");
  const pin = document.getElementById("route-pin");

  const pkgSelect = form.elements.shipment;
  const stageSelect = form.elements.stalled_checkpoint;
  const codeSelect = form.elements.exception_code;

  const STAGES = ["Origin Hub", "Regional Sort", "Customs / Port", "Local Depot", "Destination"];
  const STAGE_X = { "Origin Hub": 64, "Regional Sort": 192, "Customs / Port": 320, "Local Depot": 448, "Destination": 576 };

  let selected = "WF-7702";
  const resolved = new Set();

  function updateMetrics() {
    const activeExceptions = Math.max(0, 5 - resolved.size);
    if (countEl) countEl.textContent = `${activeExceptions} of 6 active`;
    if (doneEl) doneEl.textContent = String(resolved.size);
    if (resetBtn) resetBtn.hidden = resolved.size === 0;
  }

  function renderRoute() {
    const card = cards.get(selected);
    const stageName = stageSelect?.value || card?.dataset.stage || "Regional Sort";
    const idx = Math.max(0, STAGES.indexOf(stageName));
    const isResolved = resolved.has(selected) || selected === "WF-7706";
    const x = STAGE_X[stageName] ?? 192;

    if (progressLine) progressLine.setAttribute("x2", String(x));
    for (const n of svg.querySelectorAll(".route-node")) {
      const nIdx = STAGES.indexOf(n.dataset.stage);
      n.classList.remove("is-passed", "is-stalled", "is-resolved");
      if (nIdx < idx) n.classList.add("is-passed");
      else if (nIdx === idx) n.classList.add(isResolved ? "is-resolved" : "is-stalled");
    }

    if (pin && (stageSelect?.value || isResolved)) {
      const px = Math.max(8, Math.min(496, x - 68));
      pin.setAttribute("transform", `translate(${px},18)`);
      pin.classList.add("is-on");
      const rect = pin.querySelector("rect");
      const txt = pin.querySelector("text");
      if (rect) rect.setAttribute("fill", isResolved ? "#059669" : "#dc2645");
      if (txt) txt.textContent = isResolved ? "✓ RESOLVED" : `⚑ ${codeSelect?.value || "STALLED"}`;
    } else if (pin) {
      pin.classList.remove("is-on");
    }
  }

  function syncVisuals() {
    const id = pkgSelect?.value || selected;
    if (id && id !== selected) select(id, { fromForm: true });
    const card = cards.get(selected);
    if (!card) return;
    const stage = stageSelect?.value || "";
    for (const row of card.querySelectorAll(".scan-row")) {
      const highlight = Boolean(stage && row.dataset.anomaly === "true");
      row.classList.toggle("is-anomaly", highlight);
    }
    renderRoute();
  }

  function select(id, opts = {}) {
    if (!cards.has(id)) return;
    selected = id;
    for (const li of queue.querySelectorAll("li")) li.classList.toggle("is-selected", li.dataset.pkg === id);
    for (const [pid, c] of cards) c.classList.toggle("is-selected", pid === id);
    const card = cards.get(id);
    if (heading && card) heading.textContent = `Resolve ${id} · ${card.dataset.title}`;
    if (!opts.fromForm && pkgSelect) {
      pkgSelect.value = id;
      if (form.elements.carrier_ref && card) form.elements.carrier_ref.value = card.dataset.carrier || "";
    }
    if (toast) toast.hidden = true;
    renderRoute();
  }

  queue.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-pkg]");
    if (li) select(li.dataset.pkg);
  });

  for (const el of [pkgSelect, stageSelect, codeSelect]) {
    el?.addEventListener("change", syncVisuals);
    el?.addEventListener("input", syncVisuals);
  }

  const original = [...queue.children];
  let sorted = false;
  sortBtn?.addEventListener("click", () => {
    sorted = !sorted;
    sortBtn.setAttribute("aria-pressed", String(sorted));
    sortBtn.textContent = sorted ? "Sorted: Urgent first" : "Urgent exceptions first";
    const items = sorted ? [...original].sort((a, b) => Number(a.dataset.rank) - Number(b.dataset.rank)) : original;
    for (const item of items) queue.append(item);
    if (sorted && items[0]) select(items[0].dataset.pkg);
  });

  resetBtn?.addEventListener("click", () => {
    resolved.clear();
    for (const li of queue.querySelectorAll("li")) li.classList.remove("is-resolved");
    for (const [pid, c] of cards) {
      const st = c.querySelector("[data-status]");
      if (st && pid !== "WF-7706") { st.className = "pkg-status"; st.textContent = "EXCEPTION"; }
      for (const r of c.querySelectorAll(".scan-row")) r.classList.remove("is-anomaly");
    }
    form.reset();
    if (toast) toast.hidden = true;
    renderRoute();
    updateMetrics();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = pkgSelect.value || selected;
    resolved.add(id);
    queue.querySelector(`li[data-pkg="${id}"]`)?.classList.add("is-resolved");
    const card = cards.get(id);
    const st = card?.querySelector("[data-status]");
    if (st) { st.className = "pkg-status pkg-status--ok"; st.textContent = "RESOLVED"; }
    if (toast) {
      toast.hidden = false;
      toast.textContent = `Confirmed resolution for ${id}: ${form.elements.action.value || "Dispatched"}. Customer notice queued (practice mode).`;
    }
    renderRoute();
    updateMetrics();
  });

  // Stage-level Dispatch Co-Pilot Bar
  const stage = document.querySelector(".tr__stage");
  if (stage) {
    const bar = document.createElement("div");
    bar.className = "workspace-copilot";
    bar.hidden = true;
    bar.innerHTML = `
      <div class="workspace-copilot__copy"><b>Dispatch assistant</b><span class="workspace-copilot__msg">Reads carrier scans &amp; sensor telemetry, pins the stalled hub on the map, and drafts the exact claim or reship.</span></div>
      <button type="button" class="workspace-copilot__btn" id="wf-diag-btn">Diagnose &amp; draft claim</button>`;
    stage.prepend(bar);
    const reveal = () => { if (document.getElementById("assistant")) bar.hidden = false; };
    reveal();
    setTimeout(reveal, 500);

    const btn = bar.querySelector("#wf-diag-btn");
    const msg = bar.querySelector(".workspace-copilot__msg");
    btn.addEventListener("click", () => {
      const id = selected || "WF-7702";
      const prompt = `Diagnose stalled shipment ${id} on this Tracking Console using its carrier scan telemetry, the SLA & Claims Matrix, and Claims & Customs FAQ. Call website_fill_console_form for ${id} with the exact resolution action, stalled_checkpoint (Origin Hub, Regional Sort, Customs / Port, Local Depot, or Destination), exception_code (EXC-WGT, EXC-COLD, EXC-CUST, EXC-ADDR, or EXC-WX), compensation tier, carrier_ref, and customer_update. Fill the form only — do not confirm or submit it yet.`;
      document.dispatchEvent(new CustomEvent("agent:workspace", {
        detail: {
          prompt,
          onStart: () => {
            btn.disabled = true;
            btn.textContent = "Tracing shipment…";
            bar.dataset.state = "busy";
            msg.textContent = `Inspecting ${id} carrier scan weights, temperature telemetry, and SLA claim rules…`;
          },
          onNeedKey: () => {
            btn.disabled = false;
            btn.textContent = "Diagnose & draft claim";
            bar.dataset.state = "warn";
            msg.textContent = "Connect an AI key in the assistant panel to run live diagnosis.";
          },
          onDone: (reply) => {
            btn.disabled = false;
            btn.textContent = "Diagnose & draft claim";
            bar.dataset.state = "ready";
            syncVisuals();
            msg.textContent = reply.length > 175 ? `${reply.slice(0, 172)}…` : reply;
          },
        },
      }));
    });

    document.addEventListener("agent:filled", () => {
      syncVisuals();
      btn.disabled = false;
      btn.textContent = "Diagnose & draft claim";
      bar.dataset.state = "ready";
      if (!msg.textContent || /Inspecting/.test(msg.textContent)) {
        msg.textContent = "Stalled checkpoint pinned on the route map and claim drafted — review and click Confirm resolution.";
      }
    });
  }

  renderRoute();
  updateMetrics();
})();
