// Turns MythAgentic's own #assistant mount into a clean side panel that matches
// MythAgentic's design system and never clutters the main analyzer canvas.

const section = typeof document === "undefined" ? null : document.querySelector("#assistant");

async function waitForInput(ms = 12000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const el = document.querySelector("#ns-input");
    if (el) return el;
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
}

function initAdvisorDock() {
  if (!section) return;
  document.documentElement.style.setProperty("--agent-brand", "#e0365e");
  section.style.transition = "none";
  section.classList.add("assistant--dock");
  requestAnimationFrame(() => requestAnimationFrame(() => { section.style.transition = ""; }));
  section.setAttribute("role", "complementary");
  section.setAttribute("aria-hidden", "true");

  const status = section.querySelector("#assistant-status");
  if (status) {
    const sync = () => section.classList.toggle("is-connected", /connected/i.test(status.textContent) && !/could not|needs/i.test(status.textContent));
    new MutationObserver(sync).observe(status, { childList: true, characterData: true, subtree: true });
    sync();
  }

  const bar = document.createElement("div");
  bar.className = "agent-dock__bar";
  const heading = section.querySelector("#assistant-heading");
  if (heading) bar.append(heading);
  const close = document.createElement("button");
  close.type = "button";
  close.className = "agent-dock__close";
  close.setAttribute("aria-label", "Close MythAgentic advisor");
  close.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  bar.append(close);
  section.prepend(bar);

  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "btn btn-secondary btn-sm advisor-nav-btn";
  launcher.setAttribute("aria-controls", "assistant");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>Advisor</span>';
  const navActions = document.querySelector(".nav__actions");
  if (navActions) navActions.prepend(launcher);
  else {
    launcher.className = "agent-launcher";
    document.body.append(launcher);
  }

  const open = (focus = true) => {
    document.documentElement.classList.add("agent-dock-open");
    section.setAttribute("aria-hidden", "false");
    launcher.setAttribute("aria-expanded", "true");
    if (focus) waitForInput(3000).then((i) => i?.focus({ preventScroll: true }));
  };
  const shut = () => {
    document.documentElement.classList.remove("agent-dock-open");
    section.setAttribute("aria-hidden", "true");
    launcher.setAttribute("aria-expanded", "false");
  };

  launcher.addEventListener("click", () => open(true));
  close.addEventListener("click", shut);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.documentElement.classList.contains("agent-dock-open") && !document.querySelector("dialog[open]")) shut();
  });

  // Wire any "Ask advisor" triggers on the page (e.g. from the A2A showcase).
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ask-advisor]");
    if (!btn) return;
    const q = btn.dataset.askAdvisor || "";
    open(false);
    if (!q) return;
    waitForInput(6000).then((input) => {
      if (!input) return;
      input.value = q;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      const send = document.querySelector("#ns-send");
      if (send && !send.disabled) send.click();
    });
  });

  waitForInput(15000).then((input) => {
    if (!input) return;
    const newChat = document.querySelector("#ns-newchat");
    if (newChat) {
      newChat.removeAttribute("style");
      newChat.className = "agent-dock__new";
      bar.insertBefore(newChat, close);
    }
    const chat = section.querySelector(".ns-chat");
    const inputBar = section.querySelector(".ns-inputbar");
    if (!chat || !inputBar) return;
    const starters = [
      "Score the Brightside Dental clinic sample",
      "Does Sunrise Bakery need an AI agent?",
      "Why is an SSN payroll form vetoed (V3)?",
    ];
    const tips = document.createElement("div");
    tips.className = "agent-dock__tips";
    for (const q of starters) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.addEventListener("click", () => {
        input.value = q;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const send = document.querySelector("#ns-send");
        if (send && !send.disabled) send.click();
      });
      tips.append(b);
    }
    chat.insertBefore(tips, inputBar);
    const msgs = section.querySelector("#ns-msgs");
    const syncTips = () => { tips.hidden = !!msgs?.querySelector(".ns-msg.user"); };
    if (msgs) new MutationObserver(syncTips).observe(msgs, { childList: true });
    syncTips();
  });
}

initAdvisorDock();
