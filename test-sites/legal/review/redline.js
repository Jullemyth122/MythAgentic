// Interactive inline redline & clause highlighter for ClauseLens Redline Desk.
(() => {
  const queue = document.getElementById("ctr-queue");
  const form = document.getElementById("redline-form");
  if (!queue || !form) return;

  const cards = new Map([...document.querySelectorAll(".contract-card")].map((c) => [c.dataset.ctrCard, c]));
  const countEl = document.getElementById("cl-count");
  const doneEl = document.getElementById("cl-done");
  const heading = document.getElementById("cl-heading");
  const toast = document.getElementById("cl-toast");
  const sortBtn = document.getElementById("cl-sort");
  const resetBtn = document.getElementById("cl-reset");

  const ctrSelect = form.elements.agreement;
  const secSelect = form.elements.flagged_clause;
  const riskSelect = form.elements.risk_category;
  const fallbackInput = form.elements.redline_wording;

  let selected = "CTR-201";
  const done = new Set();

  function updateMetrics() {
    const total = queue.children.length;
    const left = total - done.size;
    if (countEl) countEl.textContent = `${left} of ${total} agreements`;
    if (doneEl) doneEl.textContent = String(done.size);
    if (resetBtn) resetBtn.hidden = done.size === 0;
  }

  function syncClauses() {
    const id = ctrSelect?.value || selected;
    if (id && id !== selected) select(id, { fromForm: true });
    const card = cards.get(selected);
    if (!card) return;

    const sec = secSelect?.value || "";
    const risk = riskSelect?.value || "";
    const draft = fallbackInput?.value?.trim() || "";
    const isApplied = done.has(selected);

    const normSec = (s) => String(s || "").replace(/[^0-9.]/g, "");
    const targetNum = normSec(sec);
    for (const c of card.querySelectorAll(".clause")) {
      const match = Boolean(sec && (c.dataset.sec === sec || (targetNum && normSec(c.dataset.sec) === targetNum)));
      c.classList.toggle("is-trap", Boolean(match && !isApplied));
      c.classList.toggle("is-redlined", Boolean(match && isApplied));
      const rep = c.querySelector("[data-rep]");
      if (rep) {
        if (match && draft) {
          rep.textContent = `Fair compromise: ${draft}`;
          rep.classList.add("has-draft");
        } else {
          rep.classList.remove("has-draft");
        }
      }
    }

    const pin = card.querySelector("[data-pin]");
    const pinText = card.querySelector("[data-pin-text]");
    if (pin && pinText && (sec || risk)) {
      const clean = sec === "None" || risk === "Clean Standard";
      pin.classList.add("is-on");
      pin.classList.toggle("redline-pin--ok", clean || isApplied);
      pinText.textContent = isApplied
        ? `${sec} redline locked into document — ready to return to counterparty.`
        : clean
          ? "No playbook traps detected — standard terms match fallback rules."
          : `${sec} flagged · ${risk || "Playbook deviation detected"}`;
    } else if (pin) {
      pin.classList.remove("is-on");
    }
  }

  function select(id, opts = {}) {
    if (!cards.has(id)) return;
    selected = id;
    for (const li of queue.querySelectorAll("li")) li.classList.toggle("is-selected", li.dataset.ctr === id);
    for (const [cid, c] of cards) c.classList.toggle("is-selected", cid === id);
    const card = cards.get(id);
    if (heading && card) heading.textContent = `Review ${id} · ${card.dataset.title}`;
    if (!opts.fromForm && ctrSelect) ctrSelect.value = id;
    if (toast) toast.hidden = true;
  }

  queue.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-ctr]");
    if (li) select(li.dataset.ctr);
  });

  for (const el of [ctrSelect, secSelect, riskSelect, fallbackInput]) {
    el?.addEventListener("change", syncClauses);
    el?.addEventListener("input", syncClauses);
  }

  const original = [...queue.children];
  let sorted = false;
  sortBtn?.addEventListener("click", () => {
    sorted = !sorted;
    sortBtn.setAttribute("aria-pressed", String(sorted));
    sortBtn.textContent = sorted ? "Sorted: Highest risk" : "Highest risk first";
    const items = sorted ? [...original].sort((a, b) => Number(a.dataset.rank) - Number(b.dataset.rank)) : original;
    for (const item of items) queue.append(item);
    if (sorted && items[0]) select(items[0].dataset.ctr);
  });

  resetBtn?.addEventListener("click", () => {
    done.clear();
    for (const li of queue.querySelectorAll("li")) li.classList.remove("is-done");
    for (const c of cards.values()) {
      for (const cl of c.querySelectorAll(".clause")) cl.classList.remove("is-trap", "is-redlined");
      c.querySelector("[data-pin]")?.classList.remove("is-on");
      const st = c.querySelector("[data-stamp]");
      if (st) { st.className = "ctr-stamp"; st.textContent = "In Review"; }
    }
    form.reset();
    if (toast) toast.hidden = true;
    updateMetrics();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = ctrSelect.value || selected;
    done.add(id);
    queue.querySelector(`li[data-ctr="${id}"]`)?.classList.add("is-done");
    const card = cards.get(id);
    const st = card?.querySelector("[data-stamp]");
    if (st) { st.className = "ctr-stamp ctr-stamp--redlined"; st.textContent = "REDLINED"; }
    if (toast) {
      toast.hidden = false;
      toast.textContent = `Redline applied on ${id} (${secSelect.value || "Clause updated"}). Ready for counterparty sign-off.`;
    }
    syncClauses();
    updateMetrics();
  });

  const stage = document.querySelector(".cl__stage");
  if (stage) {
    const bar = document.createElement("div");
    bar.className = "workspace-copilot";
    bar.hidden = true;
    bar.innerHTML = `
      <div class="workspace-copilot__copy"><b>Clause assistant</b><span class="workspace-copilot__msg">Scans every clause against the Fallback Playbook, highlights traps in red, and drafts safer replacement wording.</span></div>
      <button type="button" class="workspace-copilot__btn" id="cl-scan-btn">Scan clauses</button>`;
    stage.prepend(bar);
    const reveal = () => { if (document.getElementById("assistant")) bar.hidden = false; };
    reveal();
    setTimeout(reveal, 500);

    const btn = bar.querySelector("#cl-scan-btn");
    const msg = bar.querySelector(".workspace-copilot__msg");
    btn.addEventListener("click", () => {
      const id = selected || "CTR-201";
      const prompt = `Review agreement ${id} on this Redline Desk against the Fallback Playbook and Review Rules. Call website_fill_redline_form for ${id} with decision (Send redline, Approve as is, Escalate to counsel, or Reject), flagged_clause (exact option like Section 7.4, Section 9.1, Section 5.2, Section 6.1, or None), risk_category, severity, reviewer, and exact redline_wording from the playbook. Fill the form only — do not submit or lock it yet.`;
      document.dispatchEvent(new CustomEvent("agent:workspace", {
        detail: {
          prompt,
          onStart: () => {
            btn.disabled = true;
            btn.textContent = "Scanning clauses…";
            bar.dataset.state = "busy";
            msg.textContent = `Checking ${id} clauses against fallback rules for renewals, liability caps, IP, and holdover fees…`;
          },
          onNeedKey: () => {
            btn.disabled = false;
            btn.textContent = "Scan clauses";
            bar.dataset.state = "warn";
            msg.textContent = "Connect an AI key in the assistant panel to scan clauses live.";
          },
          onDone: (reply) => {
            btn.disabled = false;
            btn.textContent = "Scan clauses";
            bar.dataset.state = "ready";
            syncClauses();
            msg.textContent = reply.length > 175 ? `${reply.slice(0, 172)}…` : reply;
          },
        },
      }));
    });

    document.addEventListener("agent:filled", () => {
      syncClauses();
      btn.disabled = false;
      btn.textContent = "Scan clauses";
      bar.dataset.state = "ready";
      if (!msg.textContent || /Checking/.test(msg.textContent)) {
        msg.textContent = "Risky clause highlighted below with drafted fallback text — review and click Apply redline & lock.";
      }
    });
  }

  // Paste Your Own Contract drawer
  const pasteToggle = document.getElementById("cl-paste-toggle");
  const pasteDrawer = document.getElementById("cl-custom-drawer");
  const pasteClose = document.getElementById("cl-paste-close");
  const pasteText = document.getElementById("cl-paste-text");
  const pasteAdd = document.getElementById("cl-paste-add");
  pasteToggle?.addEventListener("click", () => { if (pasteDrawer) pasteDrawer.hidden = !pasteDrawer.hidden; });
  pasteClose?.addEventListener("click", () => { if (pasteDrawer) pasteDrawer.hidden = true; });
  pasteAdd?.addEventListener("click", () => {
    const raw = (pasteText?.value || "").trim();
    if (!raw) return;
    const id = "CTR-CUSTOM";
    let card = cards.get(id);
    if (!card) {
      card = document.createElement("article");
      card.className = "contract-card";
      card.dataset.ctrCard = id;
      card.dataset.title = "Your Pasted Agreement";
      document.querySelector(".cl__stage")?.append(card);
      cards.set(id, card);
      const li = document.createElement("li");
      li.dataset.ctr = id;
      li.dataset.rank = "0";
      li.innerHTML = `<button type="button" class="ctr-item"><span class="ctr-item__top"><span>${id}</span><span>Custom</span></span><span class="ctr-item__title">Your Pasted Agreement</span><span class="ctr-item__meta"><span class="tag tag--med">User text</span><span>Section 7.4</span></span></button>`;
      queue.prepend(li);
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = "CTR-CUSTOM · Your Pasted Agreement";
      ctrSelect?.prepend(opt);
    }
    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    card.innerHTML = `
      <div class="contract-card__head"><div><h2>${id} · Your Pasted Agreement</h2><div class="contract-card__sub">User-supplied text · Live trap &amp; compromise check</div></div><span class="ctr-stamp" data-stamp>In Review</span></div>
      <div class="redline-pin" data-pin><span class="redline-badge">⚑ REDLINE PIN</span><span data-pin-text></span></div>
      <ol class="clause-list"><li class="clause" data-sec="§7.4"><div class="clause__head"><span class="clause__num">§7.4 · Pasted Clause</span><span>Review</span></div><p class="clause__text">${esc(raw)}</p><div class="clause__replacement" data-rep></div></li></ol>`;
    if (pasteDrawer) pasteDrawer.hidden = true;
    select(id);
    updateMetrics();
    document.getElementById("cl-scan-btn")?.click();
  });

  updateMetrics();
})();
