/* ─── Hello Maya Events — nav, packages, booking ─── */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const R = HelloMayaRender;
  const AED = R.AED;
  const catalog = { packages: PACKAGES, items: ITEMS, business: BUSINESS };

  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── shared wording, so the delivery rule cannot drift ── */
  document.querySelectorAll("[data-delivery-copy]").forEach(el => {
    el.textContent = BUSINESS.deliveryRule;
  });
  document.querySelectorAll("[data-rental-copy]").forEach(el => {
    el.textContent = BUSINESS.rentalNote;
  });
  document.querySelectorAll("[data-wall-copy]").forEach(el => {
    el.textContent = BUSINESS.wallOffer;
  });
  document.querySelectorAll("[data-response-copy]").forEach(el => {
    el.textContent = BUSINESS.responseNote;
  });
  document.querySelectorAll("[data-cloth-deposit]").forEach(el => {
    el.textContent = TABLE_CLOTH.public;
  });
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(link => {
    const extra = link.search || "";
    link.href = `https://wa.me/${BUSINESS.whatsapp}${extra}`;
  });
  document.querySelectorAll("[data-whatsapp-display]").forEach(el => {
    el.textContent = BUSINESS.whatsappDisplay;
  });
  const heroFrom = $("#heroFromPrice");
  if (heroFrom) heroFrom.textContent = AED(R.adultFrom());

  /* ── instagram carousel ── */
  const igTrack = $("#igTrack");
  if (INSTAGRAM_POSTS.length) {
    igTrack.classList.add("ig__track--embeds");
    igTrack.innerHTML = INSTAGRAM_POSTS.map(url => {
      const clean = url.split("?")[0].replace(/\/?$/, "/");
      return `<div class="ig__tile ig__tile--embed">
        <iframe src="${clean}embed/" loading="lazy" frameborder="0" scrolling="no" allowtransparency="true" title="Instagram post"></iframe>
      </div>`;
    }).join("");
  } else if (!igTrack.childElementCount) {
    igTrack.innerHTML = R.igTiles();
  }
  const igStep = () => {
    const tile = igTrack.querySelector(".ig__tile");
    return tile ? tile.getBoundingClientRect().width + 16 : 300;
  };
  $("#igPrev").addEventListener("click", () => igTrack.scrollBy({ left: -igStep(), behavior: "smooth" }));
  $("#igNext").addEventListener("click", () => igTrack.scrollBy({ left: igStep(), behavior: "smooth" }));

  /* ── flower wall space notes ── */
  const wallSpace = $("#wallSpace");
  if (wallSpace) wallSpace.textContent = SPACE.flowerWall;
  const cakeStandSpace = $("#cakeStandSpace");
  if (cakeStandSpace) cakeStandSpace.textContent = SPACE.cakeStand;

  /* ── rental terms (page + dialog share one source) and FAQ ── */
  if (!$("#termsBody").childElementCount) $("#termsBody").innerHTML = R.termsMarkup();
  $("#termsDialogBody").innerHTML = R.termsMarkup();
  if (!$("#faqList").childElementCount) $("#faqList").innerHTML = R.faqMarkup();
  const termsDialog = $("#termsDialog");
  function openTerms() {
    if (typeof termsDialog.showModal === "function") termsDialog.showModal();
  }
  document.querySelectorAll("[data-open-terms]").forEach(el => {
    el.addEventListener("click", event => {
      event.preventDefault();
      openTerms();
    });
  });

  /* ── yes / no dialog for a second flower wall ── */
  const confirmDialog = $("#confirmDialog");
  const confirmText = $("#confirmText");
  function askYesNo(message) {
    confirmText.textContent = message;
    const yesBtn = $("#confirmYes");
    const noBtn = $("#confirmNo");
    return new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        yesBtn.removeEventListener("click", onYes);
        noBtn.removeEventListener("click", onNo);
        confirmDialog.removeEventListener("cancel", onCancel);
        if (confirmDialog.open) confirmDialog.close();
        resolve(value);
      };
      const onYes = () => finish(true);
      const onNo = () => finish(false);
      const onCancel = event => {
        event.preventDefault();
        finish(false);
      };
      yesBtn.addEventListener("click", onYes);
      noBtn.addEventListener("click", onNo);
      confirmDialog.addEventListener("cancel", onCancel);
      confirmDialog.showModal();
    });
  }

  /* ── package cards ── */
  const grid = $("#packagesGrid");
  const kidsGrid = $("#kidsGrid");
  if (!grid.childElementCount) grid.innerHTML = livePackages().filter(p => !p.children).map(R.packageCard).join("");
  if (!kidsGrid.childElementCount) kidsGrid.innerHTML = livePackages().filter(p => p.children).map(R.packageCard).join("");
  const zoneBox = $("#deliveryZones");
  if (zoneBox && !zoneBox.childElementCount) zoneBox.innerHTML = R.deliveryZonesMarkup();
  document.querySelectorAll("[data-minimum-copy]").forEach(el => {
    el.textContent = BUSINESS.minimumOrder;
  });

  async function onPackagePick(event) {
    const btn = event.target.closest("[data-pick-pkg]");
    if (!btn) return;
    await setPackage(btn.dataset.pickPkg);
    const next = packageIncludesWall() ? $('#bkWallChoice input') : $('#extras');
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "start" });
  }
  grid.addEventListener("click", onPackagePick);
  kidsGrid.addEventListener("click", onPackagePick);

  /* ── booking state ──
     qty is add-ons on top of the selected package, not the pieces
     already inside it. wallColour is the one wall a package includes. */
  const state = {
    packageId: null,
    wallColour: null,
    extraWallConfirmed: false,
    notice: "",
    qty: Object.fromEntries(ITEMS.map(i => [i.id, 0])),
  };

  const itemsBox = $("#bookingItems");
  const wallChoices = ITEMS.filter(i => i.unit === "wall");

  itemsBox.innerHTML = `
    <p class="bk-delivery">${BUSINESS.rentalNote}</p>
    <div class="bk-group" role="radiogroup" aria-label="Collections">
      <h4>Collections (choose one, optional)</h4>
      <label class="bk-pkg" data-pkg="">
        <input type="radio" name="bkPkg" value="" checked>
        <div><div class="bk-pkg__name">No package</div><div class="bk-pkg__detail">I'll choose individual pieces below</div></div>
      </label>
      ${livePackages().map(p => `
        <label class="bk-pkg" data-pkg="${p.id}">
          <input type="radio" name="bkPkg" value="${p.id}">
          <div><div class="bk-pkg__name">${p.name}</div>
               <div class="bk-pkg__detail">${p.summary}${packageClothBit(p)}</div></div>
          <span class="bk-pkg__price">${AED(p.price)}</span>
        </label>`).join("")}
    </div>
    <div class="bk-wall" id="bkWallChoice" role="radiogroup" aria-label="Included wall colour" hidden>
      <h4>Included flower wall</h4>
      <p>This collection includes one wall. Choose the colour. It is not charged again. ${BUSINESS.wallOffer}</p>
      ${wallChoices.map(wall => `
        <label>
          <input type="radio" name="wallColour" value="${wall.id}">
          <span>${wall.name.replace("Flower Wall — ", "")}</span>
        </label>`).join("")}
    </div>
    <div class="bk-group">
      <h4 id="extras" tabindex="-1">Individual pieces and add-ons</h4>
      <a class="continue" href="#event-details" id="continue">Continue to event details</a>
      <p class="bk-hint">Pieces already in your collection aren't charged twice, so use these rows for extras only.</p>
      ${ITEMS.map(i => `
        <div class="bk-row">
          <div class="bk-row__info">
            <div class="bk-row__name">${i.name}</div>
            <div class="bk-row__price">${i.unit === "wall" ? BUSINESS.wallOffer : `${AED(i.price)} / ${i.unit}`}</div>
            ${i.detail ? `<div class="bk-row__note">${i.detail}</div>` : ""}
            ${i.spaceNote ? `<div class="bk-row__note">${i.spaceNote}</div>` : ""}
            ${i.unit === "table" ? `<div class="bk-row__note">Refundable cloth deposit ${AED(TABLE_CLOTH.perCloth)}, shown separately.</div>` : ""}
            ${i.id === "cake-stand" ? `<div class="bk-row__note">No table cloth deposit on plinths.</div>` : ""}
          </div>
          <div class="bk-qty">
            <button type="button" data-dec="${i.id}" aria-label="Less ${i.name}">−</button>
            <input type="number" aria-label="Extra quantity for ${i.name}" id="qty-${i.id}" data-qty="${i.id}" value="0" min="0" max="${i.max}" inputmode="numeric">
            <button type="button" data-inc="${i.id}" aria-label="More ${i.name}">+</button>
          </div>
        </div>`).join("")}
      <label class="bk-row">Extra adult place settings · ${AED(TABLEWARE_PER_GUEST)} each
        <input type="number" id="settings" form="bookingForm" value="0" min="0" max="1000" inputmode="numeric">
      </label>
    </div>`;

  function packageClothBit(p) {
    const count = ((p.includes && p.includes["table-adult"]) || 0) + ((p.includes && p.includes["table-kids"]) || 0);
    if (!count) return "";
    return ` · ${AED(count * TABLE_CLOTH.perCloth)} refundable cloth deposit`;
  }
  function clothPhrase(count) {
    if (count === 1) return `1 table cloth at ${AED(TABLE_CLOTH.perCloth)}`;
    return `${count} table cloths at ${AED(TABLE_CLOTH.perCloth)} each`;
  }

  function currentPackage() {
    return PACKAGES.find(p => p.id === state.packageId) || null;
  }
  function packageIncludesWall() {
    return HelloMayaPricing.wallCredit(currentPackage()) > 0;
  }
  function itemById(id) {
    return ITEMS.find(i => i.id === id);
  }
  function wallExtraUnit(item) {
    const pkg = currentPackage();
    const seating = HelloMayaPricing.orderHasSeating(pkg, state.qty, ITEMS);
    return seating && item.addonPrice ? item.addonPrice : item.price;
  }

  function syncQtyInputs() {
    ITEMS.forEach(i => {
      const input = $(`#qty-${i.id}`);
      if (input) input.value = state.qty[i.id];
    });
  }
  function syncWallChoice() {
    const box = $("#bkWallChoice");
    box.hidden = !packageIncludesWall();
    box.querySelectorAll('input[name="wallColour"]').forEach(input => {
      input.checked = input.value === state.wallColour;
    });
  }
  function syncPackageUI() {
    itemsBox.querySelectorAll(".bk-pkg").forEach(el => {
      const match = (el.dataset.pkg || "") === (state.packageId || "");
      el.classList.toggle("selected", match);
      el.querySelector("input").checked = match;
    });
    syncWallChoice();
  }
  function showNotice(text) {
    state.notice = text || "";
    const note = $("#bookingNotice");
    note.hidden = !state.notice;
    note.textContent = state.notice;
  }

  function releaseIncludedWall() {
    const pkg = currentPackage();
    if (!pkg || !HelloMayaPricing.wallCredit(pkg) || !state.wallColour) return;
    const item = itemById(state.wallColour);
    state.qty[state.wallColour] = Math.min(item.max, (state.qty[state.wallColour] || 0) + 1);
    state.wallColour = null;
    state.extraWallConfirmed = false;
  }

  async function absorbIncludedWall() {
    const pkg = currentPackage();
    if (!pkg || !HelloMayaPricing.wallCredit(pkg)) {
      state.wallColour = null;
      state.extraWallConfirmed = false;
      return;
    }
    const held = ITEMS.filter(i => i.unit === "wall" && state.qty[i.id] > 0);
    if (!held.length) return;
    const included = held[0];
    state.wallColour = included.id;
    state.qty[included.id] = Math.max(0, state.qty[included.id] - 1);
    const extras = ITEMS.filter(i => i.unit === "wall" && state.qty[i.id] > 0);
    if (!extras.length) {
      state.extraWallConfirmed = false;
      return;
    }
    const amount = extras.reduce((sum, i) => sum + state.qty[i.id] * wallExtraUnit(i), 0);
    const names = extras.map(i => i.name).join(" and ");
    const ok = await askYesNo(
      `${pkg.name} already includes one flower wall (${included.name}). Add ${names} as an extra for ${AED(amount)}?`
    );
    if (!ok) extras.forEach(i => { state.qty[i.id] = 0; });
    state.extraWallConfirmed = ok;
  }

  let choosing = false;

  async function setPackage(pkgId) {
    const nextId = pkgId || null;
    if (nextId === state.packageId) {
      syncPackageUI();
      renderSummary();
      return;
    }
    if (choosing) return;
    choosing = true;
    try {
      releaseIncludedWall();
      state.packageId = nextId;
      state.extraWallConfirmed = false;
      await absorbIncludedWall();
      syncPackageUI();
      syncQtyInputs();
      renderSummary();
    } finally {
      choosing = false;
    }
  }

  async function setQty(id, desired) {
    if (choosing) {
      syncQtyInputs();
      return;
    }
    const item = itemById(id);
    let next = parseInt(desired, 10);
    if (isNaN(next) || next < 0) next = 0;
    if (next > item.max) showNotice(item.unit === "wall"
      ? "Only one wall in each colour can be requested."
      : "For more than 1,000 pieces, include the extra quantity in your notes.");
    next = Math.min(item.max, next);
    const prev = state.qty[id];
    if (next === prev) {
      syncQtyInputs();
      return;
    }

    if (item.unit === "wall" && next > prev && packageIncludesWall()) {
      choosing = true;
      const pkg = currentPackage();
      try {
        if (!state.wallColour) {
          state.wallColour = id;
          syncWallChoice();
          showNotice(`${item.name} is the wall included in ${pkg.name}, so it is not added to the total.`);
          syncQtyInputs();
          renderSummary();
          return;
        }
        if (state.wallColour === id) {
          showNotice(`${item.name} is already included in ${pkg.name}. Only one of each wall is available — you can add the other colour as an extra.`);
          syncQtyInputs();
          return;
        }
        if (!state.extraWallConfirmed) {
          const ok = await askYesNo(
            `${pkg.name} already includes one flower wall. Add the ${item.name} as an extra for ${AED(wallExtraUnit(item))}?`
          );
          if (!ok) {
            syncQtyInputs();
            return;
          }
          state.extraWallConfirmed = true;
        }
      } finally {
        choosing = false;
      }
    }

    state.qty[id] = next;
    if (item.unit === "wall" && !ITEMS.some(i => i.unit === "wall" && state.qty[i.id] > 0)) {
      state.extraWallConfirmed = false;
    }
    syncQtyInputs();
    renderSummary();
  }

  itemsBox.addEventListener("click", event => {
    const inc = event.target.closest("[data-inc]");
    const dec = event.target.closest("[data-dec]");
    if (inc) setQty(inc.dataset.inc, state.qty[inc.dataset.inc] + 1);
    if (dec) setQty(dec.dataset.dec, state.qty[dec.dataset.dec] - 1);
  });
  itemsBox.addEventListener("change", event => {
    if (event.target.name === "bkPkg") setPackage(event.target.value || null);
    if (event.target.name === "wallColour") {
      const id = event.target.value;
      if (state.qty[id] > 0) {
        showNotice("That colour is already an extra. Remove it below, or keep it as the paid wall and choose the other colour as the one included.");
        syncWallChoice();
        return;
      }
      state.wallColour = id;
      showNotice("");
      renderSummary();
    }
  });
  itemsBox.addEventListener("input", event => {
    const id = event.target.dataset ? event.target.dataset.qty : null;
    if (!id) return;
    setQty(id, event.target.value);
  });
  itemsBox.addEventListener("focusout", event => {
    const id = event.target.dataset ? event.target.dataset.qty : null;
    if (id) event.target.value = state.qty[id];
  });
  itemsBox.addEventListener("focusin", event => {
    if (event.target.dataset && event.target.dataset.qty) event.target.select();
  });

  /* Visualizer counts are everything in the design, including pieces
     the package already contains. Convert them to add-ons first. */
  window.applyVisualizerCounts = async function (counts) {
    if (choosing) return;
    choosing = true;
    try {
    const plan = HelloMayaPricing.designToExtras(catalog, state.packageId, counts, state.wallColour);
    const pkg = currentPackage();
    if (plan.extraWalls.length && pkg) {
      const includedName = plan.wallColour ? itemById(plan.wallColour).name : "one flower wall";
      const extraLabel = plan.extraWalls.map(wall => wall.name).join(" and ");
      const amount = plan.extraWalls.reduce((sum, wall) => sum + wall.amount, 0);
      const ok = await askYesNo(
        `${pkg.name} already includes one flower wall (${includedName}). Your design also has ${extraLabel}. Add it as an extra for ${AED(amount)}? If you choose no, only the included wall is kept.`
      );
      if (ok) {
        plan.extraWalls.forEach(wall => { plan.extras[wall.id] = wall.qty; });
        state.extraWallConfirmed = true;
      } else {
        state.extraWallConfirmed = false;
      }
    } else {
      state.extraWallConfirmed = plan.extraWalls.length > 0;
    }
    if (plan.wallColour) state.wallColour = plan.wallColour;
    ITEMS.forEach(i => {
      state.qty[i.id] = Math.min(i.max, plan.extras[i.id] || 0);
    });
    const notes = [];
    if (pkg && HelloMayaPricing.wallCredit(pkg)) {
      notes.push(`Pieces already in ${pkg.name} are not charged again.`);
    }
    plan.capped.forEach(entry => {
      notes.push(`Only ${entry.kept} × ${entry.name} can be included in this estimate.`);
    });
    showNotice(notes.join(" "));
    syncPackageUI();
    syncQtyInputs();
    renderSummary();
    document.getElementById("book").scrollIntoView({ behavior: "smooth" });
    } finally {
      choosing = false;
    }
  };

  /* ── summary & total ── */
  const summaryBox = $("#bookingSummary");
  const locationSel = $("#bkLocation");
  $("#settings").addEventListener("input", renderSummary);
  $("#bkDuration").addEventListener("change", renderSummary);
  locationSel.innerHTML = '<option value="">Choose your area</option><option value="unsure">Unsure · confirm my area</option>' + DELIVERY_ZONES.map(zone => {
    const fee = zone.fee ? `${AED(zone.fee)} delivery and collection` : "free delivery and collection";
    return `<option value="${zone.id}">${zone.id === "local" ? "Damac Hills 2 only" : zone.name}: ${fee}</option>`;
  }).join("");
  locationSel.addEventListener("change", renderSummary);

  function selectionForQuote() {
    return {
      packageId: state.packageId,
      counts: state.qty,
      countMode: "extras",
      wallColour: state.wallColour,
      extraWallConfirmed: state.extraWallConfirmed,
      location: locationSel.value,
      settings: $("#settings").validity.valid ? Number($("#settings").value) : 0,
    };
  }

  const dateInput = $("#bkDate");
  const timeInput = $("#bkTime");
  const month = $("#bkMonth");
  const period = $("#bkPeriod");
  const preliminary = () => dateInput.disabled || timeInput.disabled || !dateInput.value || !timeInput.value;

  function syncPreferences() {
    for (const [toggle, exact, preference] of [
      [$("#dateFlexible"), dateInput, month],
      [$("#timeFlexible"), timeInput, period],
    ]) {
      exact.disabled = exact.parentElement.hidden = toggle.checked;
      preference.disabled = preference.parentElement.hidden = !toggle.checked;
    }
    syncClosureDate();
  }

  function refreshMonths(min) {
    if (month.dataset.min === min) return;
    month.dataset.min = min;
    const previous = month.value;
    month.options.length = 1;
    const start = new Date(min + "T00:00:00Z");
    const format = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    for (let i = 0; i < 24; i++) {
      const first = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
      const label = format.format(first) + (!i && start.getUTCDate() > 1 ? " (from " + start.getUTCDate() + ")" : "");
      month.add(new Option(label, first.toISOString().slice(0, 7)));
    }
    month.value = previous;
    if (month.selectedIndex < 0) month.selectedIndex = 0;
  }

  function validateContact() {
    const guests = $("#bkGuests");
    const range = guests.value.trim().match(/^([1-9]\d{0,8})(?:\s*[-–]\s*([1-9]\d{0,8}))?$/);
    const invalid = guests.value && (!range || (range[2] && Number(range[2]) < Number(range[1])));
    guests.setCustomValidity(invalid ? "Enter a positive guest count or an increasing range, for example 15–20." : "");
    const phone = $("#bkPhone");
    const digits = phone.value.replace(/[^0-9٠-٩۰-۹]/g, "");
    const valid = /^\+?[0-9٠-٩۰-۹ ().-]+$/.test(phone.value.trim()) && digits.length >= 7 && digits.length <= 15;
    phone.setCustomValidity(phone.value && !valid ? "Enter a phone number with 7 to 15 digits." : "");
  }
  $("#bookingForm").addEventListener("input", validateContact);
  const today = () => HelloMayaClosure.dubaiDateString(new Date());
  function reviewNote(quote) {
    return quote.review.length ? "Stock check required for " + quote.review.join(", ") + ". We may need to source pieces and revise the price." : "";
  }
  function clearRetry() {
    $("#retry").hidden = true;
    $("#retry a").removeAttribute("href");
  }
  $("#bookingForm").addEventListener("input", clearRetry);
  function renderSummary() {
    clearRetry();
    const quote = HelloMayaPricing.buildQuote(catalog, selectionForQuote());
    const hasSelection = quote.lines.length > 0;
    $("#continue").textContent = (hasSelection ? (currentPackage()?.name || "Rentals") + " · " + AED(quote.rental) + " before delivery · " : "") + "Continue to details";
    if (!hasSelection) {
      summaryBox.innerHTML = `<span class="empty">Nothing selected yet — choose a collection or pieces above.</span>`;
      return;
    }
    const deliveryText = !quote.zone ? "To confirm" : quote.delivery
      ? AED(quote.delivery)
      : "Free";
    const deliveryWhere = quote.zone?.id === "local" ? "Damac Hills 2" : quote.zone?.name || "Dubai";
    const minimumNote = quote.belowMinimum
      ? `<p class="booking__minimum">${BUSINESS.minimumOrder} This selection is ${AED(quote.rental)} before delivery, under the ${AED(quote.minimum)} minimum for ${quote.zone.name}. Add ${AED(quote.minimum - quote.rental)} in rentals to meet the minimum. You can ask us for suggestions. No waiver is assumed.</p>`
      : "";
    const depositBlock = quote.cloths
      ? `<div class="deposit"><span>Refundable table cloth deposit</span><span>${AED(quote.clothDeposit)}</span></div>
         <p class="booking__deposit-note">${clothPhrase(quote.cloths)}. Not included in the estimated total.</p>`
      : `<p class="booking__deposit-note">No table cloth on this selection, so there is no cloth deposit.</p>`;
    const payment = !preliminary() && HelloMayaPricing.confirmationEstimate(quote, today(), dateInput.value);
    const extended = $("#bkDuration").value === "More than 8 hours";
    summaryBox.innerHTML = `
      <ul>
        ${quote.lines.map(line => `
          <li class="${line.kind === "included" ? "is-included" : ""}">
            <span>${line.label}</span>
            <span>${line.amount ? AED(line.amount) : "Included"}</span>
          </li>`).join("")}
        <li><span>Rental subtotal</span><span>${AED(quote.rental)}</span></li>
        <li><span>Delivery and collection, ${deliveryWhere}</span><span>${deliveryText}</span></li>
      </ul>
      <div class="total"><span>${quote.zone ? "Estimated total" : "Rentals only"}</span><span>${AED(quote.total)}</span></div>
      ${depositBlock}
      ${minimumNote}
      ${!quote.zone ? `<p class="booking__minimum">${BUSINESS.minimumOrder} Delivery and zone to confirm.</p>` : ""}
      ${quote.review.length ? `<p class="booking__minimum">${reviewNote(quote)}</p>` : ""}
      ${extended ? "<p>Extra time beyond 8 hours is quoted separately.</p>" : ""}
      ${payment && !extended && !HelloMayaClosure.isClosureDate(dateInput.value) ? `<p>Estimated confirmation payment if available: <strong>${AED(payment.amount)}</strong> (${payment.half ? "50%" : "100%"} of rental and delivery plus any cloth deposit).</p>` : ""}
      ${preliminary() ? "<p>Preliminary enquiry only. We’ll need an exact date and time before quoting.</p>" : ""}
      <p>${CONFIRMATION.held} No automatic hold.</p>`;
  }
  renderSummary();

  const closureWarn = $("#bkClosureWarn");
  function syncClosureDate() {
    const local = today();
    const policy = HelloMayaClosure;
    dateInput.min = local > policy.FIRST ? local : policy.FIRST;
    document.querySelectorAll("[data-closure-notice]").forEach(el => {
      el.hidden = !policy.closureNoticeVisible(local);
      el.textContent = policy.MESSAGE;
    });
    refreshMonths(dateInput.min);
    const closed = !dateInput.disabled && !!dateInput.value &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput.value) || dateInput.value < dateInput.min);
    closureWarn.textContent = local > policy.FIRST ? "Choose today or a later date in Dubai." : policy.MESSAGE;
    dateInput.setCustomValidity(closed ? closureWarn.textContent : "");
    closureWarn.hidden = !closed;
    if (closed) dateInput.setAttribute("aria-describedby", "bkClosureWarn");
    else dateInput.removeAttribute("aria-describedby");
    renderSummary();
    return closed;
  }
  syncPreferences();
  $("#dateFlexible").addEventListener("change", syncPreferences);
  $("#timeFlexible").addEventListener("change", syncPreferences);
  window.addEventListener("pageshow", syncPreferences);
  dateInput.addEventListener("input", syncClosureDate);
  dateInput.addEventListener("change", syncClosureDate);
  timeInput.addEventListener("input", renderSummary);
  window.addEventListener("focus", () => {
    if (dateInput.min !== (today() > HelloMayaClosure.FIRST ? today() : HelloMayaClosure.FIRST)) syncClosureDate();
  });

  /* ── submit → WhatsApp enquiry. This does not reserve the date. ── */
  $("#bookingForm").addEventListener("submit", event => {
    event.preventDefault();
    syncPreferences();
    validateContact();
    if (!event.currentTarget.reportValidity()) return;
    const quote = HelloMayaPricing.buildQuote(catalog, selectionForQuote());
    showNotice("");
    if (!quote.lines.length) {
      showNotice("Choose a package or at least one item first.");
      itemsBox.querySelector("input").focus();
      $("#bookingNotice").scrollIntoView({block:"center"});
      return;
    }
    if (packageIncludesWall() && !state.wallColour) {
      showNotice("Please choose the included flower wall colour.");
      $("#bkWallChoice input").focus();
      $("#bkWallChoice").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const dateStr = dateInput.disabled || !dateInput.value
      ? "TBC" + (!month.disabled && month.value ? " — preferred month: " + month.selectedOptions[0].text : "")
      : new Date(dateInput.value + "T00:00:00")
      .toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const guests = $("#bkGuests").value.trim();

    const msg = [
      preliminary()
        ? `Hi ${BUSINESS.name}! Preliminary enquiry only. My schedule is undecided. Please help me plan.`
        : `Hi ${BUSINESS.name}! I'd like to check availability for my event.`,
      ``,
      ...quote.lines.map(line => `• ${line.label} — ${line.amount ? AED(line.amount) : "Included"}`),
      `Rental subtotal: ${AED(quote.rental)}`,
      quote.zone ? `• Delivery and collection: ${quote.delivery ? AED(quote.delivery) : "Free"} (${quote.zone.name})` : "Delivery and minimum to confirm",
      quote.zone ? `Estimated total: ${AED(quote.total)}` : BUSINESS.minimumOrder,
      reviewNote(quote) || null,
      quote.cloths
        ? `Refundable table cloth deposit: ${AED(quote.clothDeposit)} (${clothPhrase(quote.cloths)}, separate from the rental total)`
        : "Refundable table cloth deposit: AED 0 (no table cloth on this selection)",
      quote.belowMinimum ? `${BUSINESS.minimumOrder} This selection is ${AED(quote.rental)} before delivery, under the ${AED(quote.minimum)} minimum for ${quote.zone.name}.` : null,
      ``,
      "Requested details (unverified)",
      `Date: ${dateStr}`,
      "Start time (Dubai): " + (timeInput.disabled || !timeInput.value
        ? "TBC" + (!period.disabled && period.value ? " — preference: " + period.value : "")
        : timeInput.value),
      `Duration: ${$("#bkDuration").value}`,
      BUSINESS.rentalNote,
      `Event type: ${$("#bkType").value}`,
      guests ? `Guests: ${guests}` : "Guests: TBC",
      `Location: ${locationSel.options[locationSel.selectedIndex].text}${$("#bkAddress").value ? " — " + $("#bkAddress").value : ""}`,
      ``,
      `Name: ${$("#bkName").value}`,
      `Phone: ${$("#bkPhone").value}`,
      $("#bkNotes").value ? `Notes: ${$("#bkNotes").value}` : null,
      ``,
      preliminary() ? "This estimate is for planning only. No quotation, booking or hold requested." :
      "Please confirm the date, stock and delivery zone before quoting. I understand this enquiry does not reserve anything.",
    ].filter(line => line !== null).join("\n");

    const url = `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(msg)}`;
    $("#retry a").href = url;
    $("#retry").hidden = false;
    window.open(url, "_blank", "noopener");
  });

  /* The visualizer is below the fold and not needed for the first paint. */
  const vizSection = $("#visualizer");
  let vizLoaded = false;
  function loadVisualizer() {
    if (vizLoaded || !vizSection) return;
    vizLoaded = true;
    const script = document.createElement("script");
    script.src = "js/visualizer.js";
    script.async = true;
    script.onerror = () => {
      $("#vizStatus").textContent = "The preview could not load. You can still choose pieces in the enquiry form below.";
    };
    document.body.appendChild(script);
  }
  if (vizSection) {
    if (location.hash === "#visualizer") loadVisualizer();
    if ("IntersectionObserver" in window) {
      const watcher = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        loadVisualizer();
        watcher.disconnect();
      }, { rootMargin: "700px 0px" });
      watcher.observe(vizSection);
    } else {
      loadVisualizer();
    }
  }
})();
