// Live interactive stay calculator & demo booking confirmation for Harborline Coastal Hotel.
(function hotelBooking() {
  const RATES = {
    "Terrace Twin ($160/night)": 160,
    "Garden King ($185/night)": 185,
    "Bay Suite ($240/night)": 240,
    "Harbor Loft ($310/night)": 310,
  };
  const form = document.getElementById("stay-booking");
  if (!form) return;

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

  function updateSummary() {
    const room = form.elements.room?.value || "";
    const rate = RATES[room] ?? 185;
    const nights = Math.max(1, Math.min(14, Number(form.elements.nights?.value) || 2));
    const breakfast = form.elements.breakfast?.checked ? 22 * nights : 0;
    const shuttle = form.elements.shuttle?.checked ? 35 : 0;
    const late = form.elements.late_checkout?.checked ? 45 : 0;
    const sub = rate * nights + breakfast + shuttle + late;
    const tax = sub * 0.12;
    const total = sub + tax;

    if ($("sum-room")) $("sum-room").textContent = room ? room.split(" (")[0] : "Select a room";
    if ($("sum-stay")) $("sum-stay").textContent = `${nights} ${nights === 1 ? "night" : "nights"} × ${fmt(rate)}`;
    if ($("sum-room-cost")) $("sum-room-cost").textContent = fmt(rate * nights);
    if ($("sum-addons")) $("sum-addons").textContent = fmt(breakfast + shuttle + late);
    if ($("sum-tax")) $("sum-tax").textContent = fmt(tax);
    if ($("sum-total")) $("sum-total").textContent = fmt(total);
  }

  form.addEventListener("input", updateSummary);
  form.addEventListener("change", updateSummary);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateSummary();
    const data = Object.fromEntries(new FormData(form));
    const code = `HL-${Math.floor(100000 + Math.random() * 900000)}`;
    let box = document.getElementById("stay-receipt");
    if (!box) {
      box = document.createElement("div");
      box.id = "stay-receipt";
      box.className = "demo-receipt";
      box.setAttribute("role", "status");
      form.after(box);
    }
    box.innerHTML = `<strong>Demo reservation prepared (${code})</strong><p style="margin:6px 0 0">${data.guest_name || "Guest"} · ${data.room || "Room"} for ${data.nights || 2} nights starting ${data.checkin || "selected date"} · Estimated total <b>${$("sum-total")?.textContent || ""}</b>. Practice mode only — no card was charged.</p>`;
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  updateSummary();
})();
