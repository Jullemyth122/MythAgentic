// Demo only: the practice queue. Plays the made-up clips and shows each applied decision.
(function queueScript() {
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const players = new Map();
  const form = document.getElementById("decision");
  const clipSelect = form?.elements.clip;
  const title = document.getElementById("decide-title");

  // Players
  for (const clip of document.querySelectorAll(".clip")) {
    const player = clip.querySelector(".clip__player");
    const duration = Number(player.dataset.duration) || 16;
    const subs = player.querySelector(".clip__subs");
    const bar = player.querySelector(".clip__bar i");
    const clock = player.querySelector(".clip__time");
    const button = player.querySelector(".clip__play");
    const fx = [...player.querySelectorAll(".fx")];
    const lines = [...clip.querySelectorAll(".clip__timeline li")].map((li) => ({ li, t: Number(li.dataset.t), say: li.querySelector("q")?.textContent ?? "" }));
    let now = 0;
    let playing = false;
    let last = 0;
    const draw = () => {
      bar.style.width = `${(now / duration) * 100}%`;
      clock.textContent = `${fmt(now)} / ${fmt(duration)}`;
      for (const g of fx) g.classList.toggle("on", now >= Number(g.dataset.from) && now < Number(g.dataset.to));
      let current = null;
      for (const l of lines) if (l.t <= now) current = l;
      for (const l of lines) l.li.classList.toggle("is-now", playing && l === current);
      const spoken = [...lines].reverse().find((l) => l.say && l.t <= now && now < l.t + 4);
      subs.textContent = spoken ? spoken.say : "";
    };
    const api = {
      stop() {
        playing = false;
        player.classList.remove("is-playing");
        button.setAttribute("aria-label", `Play clip ${clip.dataset.clip}`);
        draw();
      },
      play() {
        if (playing) return;
        for (const other of players.values()) if (other !== api) other.stop();
        if (now >= duration) now = 0;
        playing = true;
        player.classList.add("is-playing");
        button.setAttribute("aria-label", `Pause clip ${clip.dataset.clip}`);
        last = performance.now();
        requestAnimationFrame(tick);
      },
      seek(sec, { pin = false } = {}) {
        api.stop();
        now = Math.max(0, Math.min(duration, sec));
        draw();
        // Highlight closest timeline row for that second.
        let hit = null;
        for (const l of lines) if (l.t <= now) hit = l;
        for (const l of lines) l.li.classList.toggle("is-flagged", pin && l === hit);
        if (pin) {
          let marker = player.querySelector(".clip__pin");
          if (!marker) {
            marker = document.createElement("span");
            marker.className = "clip__pin";
            player.querySelector(".clip__bar")?.append(marker);
          }
          marker.style.left = `${(now / duration) * 100}%`;
          marker.dataset.t = fmt(now);
          player.classList.add("is-flagged-frame");
          setTimeout(() => player.classList.remove("is-flagged-frame"), 2200);
        }
      },
    };
    const tick = (ts) => {
      if (!playing) return;
      now = Math.min(duration, now + (ts - last) / 1000);
      last = ts;
      draw();
      if (now >= duration) { api.stop(); now = 0; draw(); return; }
      requestAnimationFrame(tick);
    };
    players.set(clip.dataset.clip, api);
    button.addEventListener("click", () => (playing ? api.stop() : api.play()));
    for (const l of lines) l.li.addEventListener("click", () => { now = l.t; draw(); api.play(); });
    draw();
  }

  // Picking a clip: from the list, the form's Clip field, a link, or the assistant pointing at it.
  let selected = null;
  const select = (id, { fromForm = false } = {}) => {
    const clip = document.querySelector(`.clip[data-clip="${id}"]`);
    if (!clip || selected === id) return;
    selected = id;
    for (const p of players.values()) p.stop();
    for (const c of document.querySelectorAll(".clip")) c.classList.toggle("is-selected", c === clip);
    for (const li of document.querySelectorAll(".queue-list li")) {
      const on = li.dataset.pick === id;
      li.classList.toggle("is-selected", on);
      li.querySelector("button")?.setAttribute("aria-current", on ? "true" : "false");
    }
    if (title) title.textContent = `Decide ${clip.querySelector("h3")?.textContent ?? id}`;
    if (!fromForm && clipSelect && clipSelect.value !== id) clipSelect.value = id;
    // A link that matches no element id, so the browser does not scroll to it.
    if (location.hash !== `#clip=${id}`) history.replaceState(null, "", `#clip=${id}`);
    nextButton();
  };
  const next = document.querySelector(".decide__next");
  const nextWaiting = () => {
    const ids = [...document.querySelectorAll(".clip")].map((c) => c.dataset.clip);
    const from = ids.indexOf(selected);
    const order = [...ids.slice(from + 1), ...ids.slice(0, from)];
    return order.find((id) => document.querySelector(`.clip[data-clip="${id}"]`)?.dataset.status === "waiting");
  };
  function nextButton() {
    if (!next) return;
    const current = document.querySelector(`.clip[data-clip="${selected}"]`);
    next.hidden = !current || current.dataset.status === "waiting" || !nextWaiting();
  }
  next?.addEventListener("click", () => { const id = nextWaiting(); if (id) select(id); });
  for (const li of document.querySelectorAll(".queue-list li")) {
    li.querySelector("button")?.addEventListener("click", () => select(li.dataset.pick));
  }
  clipSelect?.addEventListener("change", () => { if (clipSelect.value) select(clipSelect.value, { fromForm: true }); });
  const fromLink = () => {
    const m = /^#(?:clip=)?(cw-\d+)$/i.exec(location.hash);
    return m ? m[1].toUpperCase() : null;
  };
  addEventListener("hashchange", () => { const id = fromLink(); if (id) select(id); });

  // Parse "0:08" or "8" into seconds, then scrub the selected clip to that exact frame + drop a flag pin.
  const parseSec = (v) => {
    const s = String(v || "").trim();
    const mm = /^(\d+):(\d{1,2})/.exec(s);
    if (mm) return Number(mm[1]) * 60 + Number(mm[2]);
    const n = /^(\d{1,2})\s*s?$/i.exec(s);
    return n ? Number(n[1]) : null;
  };
  const momentInput = form?.elements.moment;
  const syncMoment = () => {
    const sec = parseSec(momentInput?.value);
    if (sec === null) return;
    const id = clipSelect?.value || selected;
    if (id && id !== selected) select(id, { fromForm: true });
    players.get(id)?.seek(sec, { pin: true });
  };
  momentInput?.addEventListener("change", syncMoment);
  momentInput?.addEventListener("input", syncMoment);

  // Batch triage priority sorting + severity tags (derived strictly from each clip's automated signals).
  const SEVERITY = {
    "CW-1047": { rank: 1, tone: "urgent", tag: "Urgent · Self-harm" },
    "CW-1045": { rank: 2, tone: "high", tag: "High · 52 reports" },
    "CW-1043": { rank: 3, tone: "high", tag: "High · Watch list" },
    "CW-1048": { rank: 4, tone: "medium", tag: "Spam cluster · 212×" },
    "CW-1042": { rank: 5, tone: "medium", tag: "PII detected · 0:08" },
    "CW-1049": { rank: 6, tone: "review", tag: "Context · 18+ check" },
    "CW-1046": { rank: 7, tone: "review", tag: "Context · Review" },
    "CW-1044": { rank: 8, tone: "review", tag: "Context · News" },
  };
  const queueList = document.querySelector(".queue-list");
  const progressBar = document.querySelector(".console__progress");
  if (queueList && progressBar) {
    for (const li of queueList.querySelectorAll("li")) {
      const meta = SEVERITY[li.dataset.pick];
      if (!meta) continue;
      li.dataset.rank = String(meta.rank);
      const badge = document.createElement("em");
      badge.className = `triage-pill triage-pill--${meta.tone}`;
      badge.textContent = meta.tag;
      li.querySelector(".queue-item__text")?.append(badge);
    }
    const triageBtn = document.createElement("button");
    triageBtn.type = "button";
    triageBtn.className = "queue__triage";
    triageBtn.textContent = "Sort by severity";
    let sorted = false;
    const originalOrder = [...queueList.children];
    triageBtn.addEventListener("click", () => {
      sorted = !sorted;
      triageBtn.setAttribute("aria-pressed", String(sorted));
      triageBtn.textContent = sorted ? "Sorted: Urgent first" : "Sort by severity";
      const items = sorted
        ? [...originalOrder].sort((a, b) => Number(a.dataset.rank || 9) - Number(b.dataset.rank || 9))
        : originalOrder;
      for (const item of items) queueList.append(item);
      if (sorted && items[0]) select(items[0].dataset.pick);
    });
    progressBar.append(triageBtn);
  }

  // Stage-level Video Frame Shield & Kids-Safe Feed Filter (visible when the agent runtime is mounted).
  const stage = document.querySelector(".console__stage");
  if (stage) {
    const bar = document.createElement("div");
    bar.className = "stage-copilot";
    bar.hidden = true;
    bar.innerHTML = `
      <div class="stage-copilot__copy">
        <div class="stage-copilot__top">
          <b>Video Frame Shield</b>
          <button type="button" class="shield-toggle" id="cw-kids-lock" aria-pressed="true">Kids-Safe Lock: ON</button>
        </div>
        <span class="stage-copilot__msg">Inspects the simulated frame &amp; spoken-audio transcript timeline (not just title) to hide sensitive or kid-unsafe clips.</span>
        <div class="shield-filter">
          <input type="text" id="cw-custom-rule" class="shield-filter__input" placeholder="Block from feed (stunts, jump scares, home addresses, scams)…" value="Hide anything sensitive, unsafe for kids, dangerous stunts, or private addresses from feeds">
        </div>
      </div>
      <div class="stage-copilot__actions">
        <button type="button" class="stage-copilot__btn" id="cw-prescreen">Scan video frames</button>
      </div>`;
    stage.prepend(bar);
    const reveal = () => { if (document.getElementById("assistant")) bar.hidden = false; };
    reveal();
    setTimeout(reveal, 500);
    const btn = bar.querySelector("#cw-prescreen");
    const msg = bar.querySelector(".stage-copilot__msg");
    const kidsBtn = bar.querySelector("#cw-kids-lock");
    const ruleInput = bar.querySelector("#cw-custom-rule");
    let kidsLock = true;
    kidsBtn?.addEventListener("click", () => {
      kidsLock = !kidsLock;
      kidsBtn.setAttribute("aria-pressed", String(kidsLock));
      kidsBtn.textContent = kidsLock ? "Kids-Safe Lock: ON" : "Kids-Safe Lock: OFF";
    });
    btn.addEventListener("click", () => {
      const id = selected || "CW-1042";
      const customRule = (ruleInput?.value || "").trim();
      const prompt = `Scan the actual video frames and spoken audio timeline of clip ${id} (do not trust the title or caption). ${kidsLock ? "Kids-Safe Lock is ON: flag anything sensitive or unsafe for minors." : ""} User/platform feed rule: "${customRule}". Check Clipwave's rules and call website_fill_queue_form for ${id} with decision, rule, exact timestamp moment (e.g. 0:08), strike, and a brief note on what appeared inside the video frame. Fill the form only — do not apply or submit it yet.`;
      document.dispatchEvent(new CustomEvent("agent:prescreen", {
        detail: {
          clipId: id,
          prompt,
          onStart: () => {
            btn.disabled = true;
            btn.textContent = "Scanning frames…";
            msg.textContent = `Inspecting ${id} video frames & audio (not just title) with ${kidsLock ? "Kids-Safe Lock + " : ""}feed filter…`;
            bar.dataset.state = "busy";
          },
          onNeedKey: () => {
            btn.disabled = false;
            btn.textContent = "Scan video frames";
            msg.textContent = "Add an AI key in the Ask Clipwave panel to scan frames live.";
            bar.dataset.state = "warn";
          },
          onDone: (reply) => {
            btn.disabled = false;
            btn.textContent = "Scan video frames";
            bar.dataset.state = "ready";
            syncMoment();
            msg.textContent = reply.length > 170 ? `${reply.slice(0, 167)}…` : reply;
          },
        },
      }));
    });
    document.addEventListener("agent:filled", () => {
      syncMoment();
      btn.disabled = false;
      btn.textContent = "Scan video frames";
      bar.dataset.state = "ready";
      if (!msg.textContent || /Inspecting/.test(msg.textContent)) {
        msg.textContent = "Frame violation pinned below & feed removal drafted — review and click Apply decision.";
      }
    });
  }
  // The assistant highlights a part of a clip that is not on screen: show that clip.
  new MutationObserver((records) => {
    for (const r of records) {
      const el = r.target;
      if (!(el instanceof Element) || !/\bagent-(cited|spotlight)/.test(el.className)) continue;
      const clip = el.closest(".clip");
      if (clip && !clip.classList.contains("is-selected")) select(clip.dataset.clip);
    }
  }).observe(document.querySelector(".console__stage") ?? document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });

  // Decisions: what the clip looks like once a decision is applied.
  const KEY = "clipwave-practice-decisions";
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return {}; } };
  const save = (all) => { try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private mode */ } };
  const STATES = [
    [/^Remove/i, "removed", "Removed"],
    [/^Age-restrict/i, "adult", "18+ only"],
    [/warning label/i, "labelled", "Kept with a warning label"],
    [/^Mute/i, "muted", "Sound muted"],
    [/second look/i, "second", "Waiting for a second look"],
    [/urgent/i, "urgent", "Sent to the safety team"],
    [/^Keep/i, "kept", "Kept: no rule broken"],
  ];
  const total = document.querySelectorAll(".clip").length;
  const reset = document.querySelector(".queue__reset");
  const count = () => {
    const waiting = document.querySelectorAll('.clip[data-status="waiting"]').length;
    const el = document.getElementById("queue-count");
    if (el) el.textContent = waiting ? `${waiting} of ${total} clips waiting` : `All ${total} clips decided`;
    if (reset) reset.hidden = waiting === total;
  };
  const apply = (id, d) => {
    const clip = document.querySelector(`.clip[data-clip="${id}"]`);
    if (!clip) return;
    const [, status, label] = STATES.find(([re]) => re.test(d.decision || "")) ?? [null, "waiting", "Waiting for a decision"];
    clip.dataset.status = status;
    const li = document.querySelector(`.queue-list li[data-pick="${id}"]`);
    if (li) li.dataset.status = status;
    const parts = [label];
    if (d.rule && !/^None/i.test(d.rule)) parts.push(d.rule);
    if (d.strike && d.strike !== "No strike") parts.push(d.strike);
    clip.querySelector(".clip__status b").textContent = parts.join(" · ");
    clip.querySelector(".clip__verdict").textContent = status === "labelled" || status === "adult" ? (d.label || label) : label;
    count();
  };

  form?.addEventListener("submit", () => {
    const data = Object.fromEntries(new FormData(form));
    if (!data.clip) return;
    const all = load();
    all[data.clip] = data;
    save(all);
    apply(data.clip, data);
    select(data.clip, { fromForm: true });
    nextButton();
  });
  reset?.addEventListener("click", () => { save({}); location.hash = ""; location.reload(); });
  for (const [id, d] of Object.entries(load())) apply(id, d);
  count();
  const linked = fromLink();
  if (/^#cw-\d+$/i.test(location.hash)) scrollTo(0, 0);
  select(linked && document.querySelector(`.clip[data-clip="${linked}"]`) ? linked : document.querySelector(".clip")?.dataset.clip);
})();
