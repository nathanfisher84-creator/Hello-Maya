/* ─── Hello Maya Events — shared markup ───
   Used in the browser by main.js, and by build.js to pre-render the same
   HTML into dist/index.html so search engines and AI crawlers that do not
   run JavaScript still see prices, packages, terms and the FAQ. */
var HelloMayaRender = (function () {
  "use strict";

  const AED = n => `AED ${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}`;

  function packageDepositLine(p) {
    const adult = (p.includes && p.includes["table-adult"]) || 0;
    const kids = (p.includes && p.includes["table-kids"]) || 0;
    const count = adult + kids;
    if (!count) return "";
    const what = kids && !adult
      ? (kids === 1 ? "the kids' table cover" : `${kids} kids' table covers`)
      : `${count} ${count === 1 ? "table cloth" : "table cloths"}`;
    return `<p class="package__deposit">${AED(count * TABLE_CLOTH.perCloth)} refundable deposit for ${what}, separate from this price.</p>`;
  }

  function packageCard(p) {
    return `
    <article class="package ${p.featured ? "package--featured" : ""} ${p.children ? "package--kids" : ""}">
      ${p.tag ? `<span class="package__tag">${p.tag}</span>` : ""}
      <h3>${p.name}</h3>
      <div class="package__price">${AED(p.price)}<small> / event</small></div>
      ${p.seats ? `<p class="package__meta">Seats ${p.seats} children</p>` : ""}
      <ul>${p.items.map(i => `<li>${i}</li>`).join("")}</ul>
      ${p.notes && p.notes.length ? `<details class="package__notes"><summary>Details</summary>${p.notes.map(n => `<p>${n}</p>`).join("")}</details>` : ""}
      <p class="package__rule">Minimum before delivery: AED 350 in Damac Hills 2 or AED 500 elsewhere in Dubai.</p>
      ${packageDepositLine(p)}
      <button class="btn btn--ghost" data-pick-pkg="${p.id}">Choose ${p.name}</button>
    </article>`;
  }

  function termsMarkup() {
    return `
      <div class="policy">
        ${POLICY.points.map(point => `
          <article>
            <h3>${point.title}</h3>
            <p>${point.body}</p>
          </article>`).join("")}
      </div>`;
  }

  function faqMarkup() {
    return FAQ.map(item => `
      <details class="faq__item">
        <summary><h3>${item.q}</h3></summary>
        <p>${item.a}</p>
      </details>`).join("");
  }

  function igTiles() {
    const igUrl = `https://www.instagram.com/${BUSINESS.instagram}/`;
    return INSTAGRAM_PHOTOS.map(photo => `
      <a class="ig__tile" href="${igUrl}" target="_blank" rel="noopener">
        <img src="${photo.src}" alt="${photo.alt}" loading="lazy" decoding="async" width="${photo.width || 600}" height="${photo.height || 600}">
        <span class="ig__overlay">
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.35" fill="currentColor"/></svg>
          View on Instagram
        </span>
      </a>`).join("");
  }

  const adultFrom = () => Math.min(...livePackages().filter(p => !p.children).map(p => p.price));

  function deliveryZonesMarkup() {
    return DELIVERY_ZONES.map(zone => `
      <details class="zone">
        <summary><strong>${zone.name}</strong> AED ${zone.fee.toLocaleString("en-US")}. ${zone.covers}</summary>
        <ul>${zone.communities.map(place => `<li>${place}</li>`).join("")}</ul>
      </details>`).join("");
  }

  return { AED, packageCard, termsMarkup, faqMarkup, igTiles, adultFrom, deliveryZonesMarkup };
})();
