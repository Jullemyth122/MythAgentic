// Interactive visual diff & reconciliation controller for LedgerGuard Audit Desk.
(() => {
  const queue = document.getElementById("inv-queue");
  const form = document.getElementById("audit-form");
  if (!queue || !form) return;

  const docs = new Map([...document.querySelectorAll(".doc-card")].map((d) => [d.dataset.doc, d]));
  const countEl = document.getElementById("inv-count");
  const savedEl = document.getElementById("inv-saved");
  const heading = document.getElementById("decide-heading");
  const toast = document.getElementById("audit-toast");
  const sortBtn = document.getElementById("inv-sort");
  const resetBtn = document.getElementById("inv-reset");
  const invSelect = form.elements.invoice;
  const lineSelect = form.elements.flagged_section;
  const findingSelect = form.elements.finding;
  const varInput = form.elements.variance;

  let selected = "INV-8821";
  const done = new Map();
  let protectedDollars = 0;

  function updateMetrics() {
    const total = queue.children.length;
    const left = total - done.size;
    if (countEl) countEl.textContent = `${left} of ${total} pending`;
    if (savedEl) savedEl.textContent = `$${protectedDollars.toLocaleString()}`;
    if (resetBtn) resetBtn.hidden = done.size === 0;
  }

  function clearVisualPins(card) {
    if (!card) return;
    for (const el of card.querySelectorAll(".is-flagged, .is-verified")) el.classList.remove("is-flagged", "is-verified");
    const pin = card.querySelector("[data-pin]");
    if (pin) pin.classList.remove("is-on");
  }

  function syncDiffVisuals() {
    const id = invSelect?.value || selected;
    if (id && id !== selected) select(id, { fromForm: true });
    const card = docs.get(selected);
    if (!card) return;
    clearVisualPins(card);

    const sec = lineSelect?.value || "";
    const finding = findingSelect?.value || "";
    const variance = varInput?.value?.trim() || "";
    if (!sec && !finding) return;

    const pin = card.querySelector("[data-pin]");
    const pinText = card.querySelector("[data-pin-text]");
    if (sec === "Bank Account") {
      card.querySelector('[data-bank="invoice"]')?.classList.add("is-flagged");
      card.querySelector('[data-bank="file"]')?.classList.add("is-flagged");
    } else if (sec === "None" || finding === "Clean 3-way match") {
      for (const l of card.querySelectorAll(".doc-line")) l.classList.add("is-verified");
    } else if (sec) {
      for (const l of card.querySelectorAll(`.doc-line[data-line="${sec}"]`)) l.classList.add("is-flagged");
    }

    if (pin && pinText) {
      pin.classList.add("is-on");
      const clean = finding === "Clean 3-way match" || sec === "None";
      pin.classList.toggle("diff-pin-banner--ok", clean);
      pinText.textContent = clean
        ? "Verified 3-way match — line items, PO, and remittance bank all align ($0 variance)."
        : `${sec || "Discrepancy"} flagged · ${finding || "Variance detected"}${variance ? ` (${variance})` : ""}`;
    }
  }

  function select(id, opts = {}) {
    if (!docs.has(id)) return;
    selected = id;
    for (const li of queue.querySelectorAll("li")) li.classList.toggle("is-selected", li.dataset.inv === id);
    for (const [docId, card] of docs) card.classList.toggle("is-selected", docId === id);
    const card = docs.get(id);
    if (heading && card) heading.textContent = `Audit ${id} · ${card.dataset.vendor}`;
    if (!opts.fromForm && invSelect) {
      invSelect.value = id;
      if (form.elements.reference && card) form.elements.reference.value = card.dataset.po || "";
    }
    if (toast) toast.hidden = true;
  }

  queue.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-inv]");
    if (li) select(li.dataset.inv);
  });

  for (const el of [invSelect, lineSelect, findingSelect, varInput]) {
    el?.addEventListener("change", syncDiffVisuals);
    el?.addEventListener("input", syncDiffVisuals);
  }

  // Sort by risk
  const originalOrder = [...queue.children];
  let sorted = false;
  sortBtn?.addEventListener("click", () => {
    sorted = !sorted;
    sortBtn.setAttribute("aria-pressed", String(sorted));
    sortBtn.textContent = sorted ? "Sorted: Highest risk" : "Sort by risk";
    const items = sorted
      ? [...originalOrder].sort((a, b) => Number(a.dataset.rank || 9) - Number(b.dataset.rank || 9))
      : originalOrder;
    for (const item of items) queue.append(item);
    if (sorted && items[0]) select(items[0].dataset.inv);
  });

  // Reset queue
  resetBtn?.addEventListener("click", () => {
    done.clear();
    protectedDollars = 0;
    for (const li of queue.querySelectorAll("li")) li.classList.remove("is-done");
    for (const card of docs.values()) {
      clearVisualPins(card);
      const stamp = card.querySelector("[data-stamp]");
      if (stamp) { stamp.className = "doc-stamp"; stamp.textContent = "Pending Audit"; }
    }
    form.reset();
    if (toast) toast.hidden = true;
    updateMetrics();
  });

  // Confirm audit decision (human-in-the-loop)
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = invSelect.value || selected;
    const disp = form.elements.disposition.value || "Hold & credit memo";
    const card = docs.get(id);
    const li = queue.querySelector(`li[data-inv="${id}"]`);
    const variance = Number(li?.dataset.variance || 0);
    if (!done.has(id) && disp !== "Approve for payout") protectedDollars += variance;
    done.set(id, disp);
    li?.classList.add("is-done");

    const stamp = card?.querySelector("[data-stamp]");
    if (stamp) {
      const cls = /approve/i.test(disp) ? "doc-stamp--approve" : /reject/i.test(disp) ? "doc-stamp--reject" : /escalate/i.test(disp) ? "doc-stamp--escalate" : "doc-stamp--hold";
      stamp.className = `doc-stamp ${cls}`;
      stamp.textContent = disp;
    }
    if (toast) {
      toast.hidden = false;
      toast.textContent = `Confirmed on ${id}: ${disp}. Audit trail recorded (practice mode — no live payout triggered).`;
    }
    updateMetrics();
  });

  // Stage-level AI Co-Pilot bar (revealed when MythAgentic assistant runtime is mounted)
  const stage = document.querySelector(".desk__stage");
  if (stage) {
    const bar = document.createElement("div");
    bar.className = "workspace-copilot";
    bar.hidden = true;
    bar.innerHTML = `
      <div class="workspace-copilot__copy"><b>Audit assistant</b><span class="workspace-copilot__msg">Cross-checks this invoice against the PO, vendor bank file, and expense policy — then pins the exact diff.</span></div>
      <button type="button" class="workspace-copilot__btn" id="lg-audit-btn">Audit invoice</button>`;
    stage.prepend(bar);
    const reveal = () => { if (document.getElementById("assistant")) bar.hidden = false; };
    reveal();
    setTimeout(reveal, 500);

    const btn = bar.querySelector("#lg-audit-btn");
    const msg = bar.querySelector(".workspace-copilot__msg");
    btn.addEventListener("click", () => {
      const id = selected || "INV-8821";
      const prompt = `Audit invoice ${id} on this Audit Desk by comparing its invoice lines, remittance bank, and PO/ledger history against the LedgerGuard vendor rates and expense policies. Call website_fill_desk_form for ${id} with the exact disposition, discrepancy type, flagged_section (Line 1, Line 2, Bank Account, Total, or None), variance, owner, reference, and concise audit note. Fill the form only — do not submit or confirm it yet.`;
      document.dispatchEvent(new CustomEvent("agent:workspace", {
        detail: {
          prompt,
          onStart: () => {
            btn.disabled = true;
            btn.textContent = "Auditing…";
            bar.dataset.state = "busy";
            msg.textContent = `Checking ${id} line items, PO ceiling, duplicate history, and bank account…`;
          },
          onNeedKey: () => {
            btn.disabled = false;
            btn.textContent = "Audit invoice";
            bar.dataset.state = "warn";
            msg.textContent = "Connect an AI key in the assistant panel to run live audit.";
          },
          onDone: (reply) => {
            btn.disabled = false;
            btn.textContent = "Audit invoice";
            bar.dataset.state = "ready";
            syncDiffVisuals();
            msg.textContent = reply.length > 175 ? `${reply.slice(0, 172)}…` : reply;
          },
        },
      }));
    });

    document.addEventListener("agent:filled", () => {
      syncDiffVisuals();
      btn.disabled = false;
      btn.textContent = "Audit invoice";
      bar.dataset.state = "ready";
      if (!msg.textContent || /Checking/.test(msg.textContent)) {
        msg.textContent = "Diff pinned below and reconciliation drafted on the right — review and click Confirm audit decision.";
      }
    });
  }

  // Paste / Check Your Own Bill drawer (lets any real business owner test their own bill live)
  const pasteToggle = document.getElementById("lg-paste-toggle");
  const pasteDrawer = document.getElementById("lg-custom-drawer");
  const pasteClose = document.getElementById("lg-paste-close");
  const pasteText = document.getElementById("lg-paste-text");
  const pasteAdd = document.getElementById("lg-paste-add");
  pasteToggle?.addEventListener("click", () => { if (pasteDrawer) pasteDrawer.hidden = !pasteDrawer.hidden; });
  pasteClose?.addEventListener("click", () => { if (pasteDrawer) pasteDrawer.hidden = true; });
  pasteAdd?.addEventListener("click", () => {
    const raw = (pasteText?.value || "").trim();
    if (!raw) return;
    const id = "INV-CUSTOM";
    let card = docs.get(id);
    if (!card) {
      card = document.createElement("article");
      card.className = "doc-card";
      card.dataset.doc = id;
      card.dataset.vendor = "Your Pasted Bill";
      card.dataset.po = "CUSTOM";
      document.querySelector(".desk__stage")?.append(card);
      docs.set(id, card);
      const li = document.createElement("li");
      li.dataset.inv = id;
      li.dataset.rank = "0";
      li.dataset.variance = "0";
      li.innerHTML = `<button type="button" class="inv-item"><span class="inv-item__top"><span>${id}</span><span>Custom</span></span><span class="inv-item__vendor">Your Pasted Bill</span><span class="inv-item__meta"><span class="risk-tag risk-tag--med">Ready to scan</span><span>User input</span></span></button>`;
      queue.prepend(li);
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = "INV-CUSTOM · Your Pasted Bill";
      invSelect?.prepend(opt);
    }
    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    card.innerHTML = `
      <div class="doc-card__head"><div><h2>${id} · Your Pasted Bill</h2><div class="doc-card__sub">User-supplied invoice / email · Live AI fraud &amp; diff check</div></div><span class="doc-stamp" data-stamp>Pending Audit</span></div>
      <div class="diff-pin-banner" data-pin><span class="diff-pin-badge">⚑ DIFF PIN</span><span data-pin-text></span></div>
      <div style="padding:16px 18px;font-size:13.5px;line-height:1.6;white-space:pre-wrap;background:var(--surface)">${esc(raw)}</div>`;
    if (pasteDrawer) pasteDrawer.hidden = true;
    select(id);
    updateMetrics();
    document.getElementById("lg-audit-btn")?.click();
  });

  updateMetrics();
})();
