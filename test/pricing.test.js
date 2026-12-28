/* Pricing regressions for the booking form and visualizer.
   A wall already inside The Photo Corner is not charged again.
   A wall added to chairs or loose tables is the seating-order add-on.
   A wall on its own stays at the standalone price. */
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  fs.readFileSync("js/data.js", "utf8") + "\n" + fs.readFileSync("js/pricing.js", "utf8"),
  sandbox
);
const { PACKAGES, ITEMS, BUSINESS, CONFIRMATION, TABLE_CLOTH, POLICY, FAQ, DELIVERY_ZONES, HelloMayaPricing } = vm.runInContext(
  "({ PACKAGES, ITEMS, BUSINESS, CONFIRMATION, TABLE_CLOTH, POLICY, FAQ, DELIVERY_ZONES, HelloMayaPricing })",
  sandbox
);
const { buildQuote } = HelloMayaPricing;
const catalog = { packages: PACKAGES, items: ITEMS, business: BUSINESS };

function quoteDesign(packageId, counts, location, extraWallConfirmed) {
  return buildQuote(catalog, {
    packageId,
    counts,
    countMode: "design",
    location,
    extraWallConfirmed: !!extraWallConfirmed,
  });
}

function chargedWall(quote) {
  return quote.lines.filter(line => line.kind === "addon" || (line.kind === "item" && /Flower Wall/.test(line.label)));
}

const byId = id => PACKAGES.find(p => p.id === id);
const item = id => ITEMS.find(i => i.id === id);

assert.strictEqual(byId("pkg1").price, 349, "Essentials test price");
assert.strictEqual(byId("pkg2").price, 449, "Styled test price");
assert.strictEqual(byId("pkg3").price, 849, "Signature test price");
assert.strictEqual(byId("pkg-photo").price, 749, "Photo Corner test price");
assert.strictEqual(byId("pkg-kids-4").price, 95);
assert.strictEqual(byId("pkg-kids-8").price, 190);
for (const id of ["pkg-essentials-wall", "pkg-styled-wall", "pkg4", "pkg-kids-backdrop"]) {
  assert.strictEqual(byId(id).paused, true, id + " stays paused");
  assert.strictEqual(byId(id).price, undefined, id + " has no published price");
}
assert.ok(!/cushioned/i.test(byId("pkg-kids-8").items.join(" ")));
assert.ok(byId("pkg-kids-8").items.some(line => /no seat cushion/.test(line)));
assert.strictEqual(item("wall-blush").price, 675);
assert.strictEqual(item("wall-white").price, 675);
assert.strictEqual(item("wall-blush").addonPrice, 395);
assert.strictEqual(item("wall-white").addonPrice, 395);
assert.strictEqual(item("chair-adult").price, 15);
assert.strictEqual(item("chair-kids").price, 10);
assert.strictEqual(item("table-adult").price, 75);
assert.strictEqual(item("table-kids").price, 55);
assert.strictEqual(item("cake-stand").price, 50);
assert.strictEqual(item("cake-stand").unit, "plinth");
assert.ok(item("cake-stand").spaceNote.includes("40 cm, 60 cm, 80 cm and 100 cm"));
assert.ok(item("cake-stand").spaceNote.includes("40 cm diameter"));
assert.ok(PACKAGES.every(pkg => !(pkg.includes && pkg.includes["cake-stand"])));

assert.strictEqual(DELIVERY_ZONES.map(zone => zone.fee).join(","), "0,150,250,250");
assert.strictEqual(DELIVERY_ZONES.find(zone => zone.id === "far").fee, 250);
assert.strictEqual(DELIVERY_ZONES.find(zone => zone.id === "local").minimum, 350);
assert.strictEqual(DELIVERY_ZONES.find(zone => zone.id === "central").minimum, 500);
assert.ok(DELIVERY_ZONES.find(zone => zone.id === "nearby").communities.includes("Arabian Ranches 1, 2 and 3 (including Mira, Reem and the other Ranches villages)"));
assert.ok(DELIVERY_ZONES.find(zone => zone.id === "central").communities.includes("Downtown Dubai"));
assert.ok(DELIVERY_ZONES.find(zone => zone.id === "far").communities.includes("Palm Jumeirah"));
assert.ok(BUSINESS.deliveryRule.includes("AED 150 for nearby communities"));
assert.ok(BUSINESS.deliveryRule.includes("AED 250 for central Dubai"));
assert.ok(BUSINESS.deliveryRule.includes("AED 250 for the far side of Dubai"));
assert.ok(BUSINESS.minimumOrder.includes("AED 350"));
assert.ok(BUSINESS.minimumOrder.includes("AED 500"));
assert.ok(BUSINESS.wallOffer.includes("AED 395"));
assert.ok(!/until|January/.test(BUSINESS.wallOffer));

/* Photo Corner's included wall is not charged again. */
const repro = quoteDesign("pkg-photo", { "wall-white": 1, "table-adult": 1 }, "nearby", false);
assert.strictEqual(repro.total, 749 + 150, "included wall is not charged again");
assert.strictEqual(repro.delivery, 150);
assert.strictEqual(chargedWall(repro).length, 0);
assert.ok(repro.lines.some(line => line.kind === "included" && /White Rose/.test(line.label)));

const reproHome = quoteDesign("pkg-photo", { "wall-white": 1, "table-adult": 1 }, "local", false);
assert.strictEqual(reproHome.total, 749);
assert.strictEqual(reproHome.delivery, 0);

/* Central delivery adds 250. */
const central = quoteDesign("pkg1", {}, "central", false);
assert.strictEqual(central.delivery, 250);
assert.strictEqual(central.total, 349 + 250);

/* Seating-order wall add-on. */
assert.strictEqual(quoteDesign("pkg1", { "wall-blush": 1 }, "local", false).total, 744);
assert.strictEqual(quoteDesign("pkg3", { "wall-white": 1 }, "local", false).total, 1244);
assert.strictEqual(quoteDesign("pkg-kids-8", { "wall-white": 1 }, "local", false).total, 585);
assert.strictEqual(quoteDesign("pkg1", { "wall-blush": 1, "wall-white": 1 }, "local", false).total, 1139);
assert.strictEqual(quoteDesign(null, { "table-adult": 1, "wall-white": 1 }, "local", false).total, 470);
assert.strictEqual(quoteDesign(null, { "chair-adult": 2, "wall-blush": 1 }, "local", false).total, 30 + 395);
assert.strictEqual(quoteDesign(null, { "wall-white": 1 }, "local", false).total, 675);
assert.strictEqual(quoteDesign(null, { "wall-white": 1, "wall-blush": 1 }, "local", false).total, 675 + 675);

/* Photo Corner has no seating, so the other wall is full price, and only after confirmation. */
const twoWalls = quoteDesign("pkg-photo", { "wall-blush": 1, "wall-white": 1, "table-adult": 1 }, "local", false);
assert.strictEqual(twoWalls.total, 749);
assert.strictEqual(twoWalls.unconfirmedWalls.length, 1);
assert.strictEqual(twoWalls.unconfirmedWalls[0].amount, 675);
const twoWallsYes = quoteDesign("pkg-photo", { "wall-blush": 1, "wall-white": 1, "table-adult": 1 }, "local", true);
assert.strictEqual(twoWallsYes.total, 749 + 675);
assert.strictEqual(twoWallsYes.unconfirmedWalls.length, 0);

const duplicate = quoteDesign("pkg-photo", { "wall-white": 2, "table-adult": 1 }, "local", true);
assert.strictEqual(duplicate.total, 749);
assert.strictEqual(duplicate.capped.length, 1);

/* Minimum order is a note, not a block. Essentials is under both minimums. */
const underLocal = quoteDesign("pkg1", {}, "local", false);
assert.strictEqual(underLocal.belowMinimum, true);
assert.strictEqual(underLocal.minimum, 350);
assert.ok(underLocal.lines.length > 0);
const underElsewhere = quoteDesign("pkg2", {}, "far", false);
assert.strictEqual(underElsewhere.belowMinimum, true);
assert.strictEqual(underElsewhere.minimum, 500);
assert.strictEqual(underElsewhere.delivery, 250);
const meets = quoteDesign("pkg3", {}, "nearby", false);
assert.strictEqual(meets.belowMinimum, false);
assert.strictEqual(meets.total, 849 + 150);

/* Children's package inclusions are not charged again. */
const kidsExact = quoteDesign("pkg-kids-4", { "table-kids": 1, "chair-kids": 4 }, "local", false);
assert.strictEqual(kidsExact.total, 95);
assert.strictEqual(kidsExact.belowMinimum, true);

/* Table cloth deposit is AED 50 per cloth, including kids' covers,
   and stays out of the rental total. */
assert.strictEqual(TABLE_CLOTH.perCloth, 50);
assert.strictEqual(TABLE_CLOTH.effective, "21 November 2026");
assert.ok(TABLE_CLOTH.summary.includes("AED 50 per table cloth"));
assert.ok(TABLE_CLOTH.summary.includes("kids' table covers"));
assert.ok(TABLE_CLOTH.summary.includes("does not apply to cake stand plinths"));
assert.ok(FAQ.some(entry => entry.q === "How much is a cake stand or cylinder plinth?" && entry.a.includes("AED 50 each") && entry.a.includes("not included in any collection")));
assert.ok(TABLE_CLOTH.separate.includes("separately from the rental total"));
assert.ok(TABLE_CLOTH.separate.includes("confirmation payment"));
assert.ok(TABLE_CLOTH.separate.includes("refunded in full"));
assert.ok(TABLE_CLOTH.acceptance.includes("PDF quotation"));
const depositPoint = POLICY.points.find(p => p.title === "Table cloth deposit");
assert.ok(depositPoint);
assert.ok(depositPoint.body.includes(TABLE_CLOTH.public));
assert.ok(FAQ.some(item => item.q === "Is there a deposit on the table cloth?" && item.a.includes(TABLE_CLOTH.terms)));

const essentialsCloth = quoteDesign("pkg1", {}, "local", false);
assert.strictEqual(essentialsCloth.total, 349);
assert.strictEqual(essentialsCloth.cloths, 2);
assert.strictEqual(essentialsCloth.clothDeposit, 100);
assert.strictEqual(essentialsCloth.rental + essentialsCloth.delivery, essentialsCloth.total);

const photoCloth = quoteDesign("pkg-photo", { "wall-white": 1, "table-adult": 1 }, "local", false);
assert.strictEqual(photoCloth.total, 749);
assert.strictEqual(photoCloth.cloths, 1);
assert.strictEqual(photoCloth.clothDeposit, 50);

const kidsCloth = quoteDesign("pkg-kids-8", {}, "local", false);
assert.strictEqual(kidsCloth.total, 190);
assert.strictEqual(kidsCloth.cloths, 2);
assert.strictEqual(kidsCloth.clothDeposit, 100);
assert.strictEqual(kidsExact.cloths, 1);
assert.strictEqual(kidsExact.clothDeposit, 50);

const mixedCloth = buildQuote(catalog, {
  packageId: "pkg1",
  counts: { "table-adult": 1, "table-kids": 1 },
  countMode: "extras",
  location: "local",
});
assert.strictEqual(mixedCloth.cloths, 4);
assert.strictEqual(mixedCloth.clothDeposit, 200);
assert.strictEqual(mixedCloth.total, 349 + 75 + 55);
assert.notStrictEqual(mixedCloth.total, mixedCloth.rental + mixedCloth.delivery + mixedCloth.clothDeposit);

const designExtraCloth = quoteDesign("pkg1", { "table-adult": 3, "chair-adult": 16 }, "local", false);
assert.strictEqual(designExtraCloth.cloths, 3);
assert.strictEqual(designExtraCloth.clothDeposit, 150);
assert.strictEqual(designExtraCloth.total, 349 + 75);

const alaKids = buildQuote(catalog, {
  packageId: null,
  counts: { "table-kids": 2, "chair-kids": 3 },
  countMode: "extras",
  location: "local",
});
assert.strictEqual(alaKids.cloths, 2);
assert.strictEqual(alaKids.clothDeposit, 100);
assert.strictEqual(alaKids.total, 55 * 2 + 10 * 3);

const wallOnly = quoteDesign(null, { "wall-white": 1 }, "local", false);
assert.strictEqual(wallOnly.cloths, 0);
assert.strictEqual(wallOnly.clothDeposit, 0);
assert.strictEqual(wallOnly.total, 675);

const plinthsOnly = quoteDesign(null, { "cake-stand": 4 }, "local", false);
assert.strictEqual(plinthsOnly.total, 200);
assert.strictEqual(plinthsOnly.cloths, 0);
assert.strictEqual(plinthsOnly.clothDeposit, 0);
assert.strictEqual(plinthsOnly.belowMinimum, true);
assert.ok(plinthsOnly.lines.some(line => line.label === "4 × Cake stand / cylinder plinth" && line.amount === 200));

const plinthsWithEssentials = quoteDesign("pkg1", { "cake-stand": 2 }, "local", false);
assert.strictEqual(plinthsWithEssentials.total, 349 + 100);
assert.strictEqual(plinthsWithEssentials.cloths, 2);
assert.strictEqual(plinthsWithEssentials.clothDeposit, 100);

const plinthsNearby = quoteDesign(null, { "cake-stand": 4 }, "nearby", false);
assert.strictEqual(plinthsNearby.total, 200 + 150);
assert.strictEqual(plinthsNearby.belowMinimum, true);

const page = fs.readFileSync("index.html", "utf8");
const main = fs.readFileSync("js/main.js", "utf8");
const data = fs.readFileSync("js/data.js", "utf8");
const built = fs.readFileSync("build.js", "utf8");
const render = fs.readFileSync("js/render.js", "utf8");
const sources = page + main + data + built + render;
assert.ok(page.includes("packages--seating"));
assert.ok(page.includes("data-wall-copy"));
assert.ok(fs.readFileSync("dist/index.html", "utf8").includes(BUSINESS.wallOffer));
assert.ok(data.includes("There is a minimum order of AED 350 for delivery in Damac Hills 2"));
assert.ok(page.includes("data-minimum-copy"));
assert.ok(page.includes('id="deliveryZones"'));
assert.ok(page.includes('value="central"'));
assert.ok(!/AED 150 elsewhere/i.test(sources));
assert.ok(!/any booking/i.test(sources));
assert.ok(!/\b550\b/.test(data + page + main));
assert.ok(!/\b649\b/.test(data));
assert.ok(!/\b899\b/.test(data));
assert.ok(!/\b999\b/.test(data));
assert.ok(!/\b1199\b/.test(data));
assert.ok(!/\b729\b/.test(data));
assert.ok(!/Essentials with Wall|Styled with Wall|The Grand|Little Backdrop/.test(page));
assert.ok(CONFIRMATION.cancel.includes("confirmation payment is refunded in full"));
assert.ok(CONFIRMATION.quotation.includes("PDF quotation"));
assert.ok(page.includes("AED 50 per table cloth"));
assert.ok(page.includes("kids' table covers"));
assert.ok(page.includes("/cake-stands/"));
assert.ok(page.includes("AED 50 each"));
assert.ok(data.includes("Cake stand / cylinder plinth"));
assert.ok(main.includes("No table cloth deposit on plinths"));
assert.ok(page.includes("walls--single"));
assert.ok(page.includes(TABLE_CLOTH.acceptance));
assert.ok(page.includes("data-cloth-deposit"));
assert.ok(main.includes("quote.clothDeposit"));
assert.ok(main.includes("separate from the rental total"));
assert.ok(render.includes("package__deposit"));
assert.ok(!/—/.test(BUSINESS.wallOffer + BUSINESS.deliveryRule + BUSINESS.minimumOrder));
const copy = page + main + data + render;
assert.ok(!/\bVAT\b/.test(copy));
assert.ok(!/Licensed/i.test(copy));
assert.ok(!/\bNathan\b/.test(copy));
assert.ok(!/\bAnne\b/.test(copy));

console.log("pricing tests passed");

const extrasQuote = (packageId, counts, location = "local", settings = 0) =>
  buildQuote(catalog, {packageId, counts, location, settings});
const party = extrasQuote("pkg-kids-8", {"chair-kids":8, "table-kids":2, "wall-blush":1});
assert.strictEqual(party.rental, 775);
assert.strictEqual(party.cloths, 4);
assert.strictEqual(party.clothDeposit, 200);
assert.strictEqual(party.review.length, 1);
assert.match(party.review[0], /^4 × Kids' table/);
assert.strictEqual(party.belowMinimum, false);
assert.strictEqual(extrasQuote("pkg1", {"chair-adult":14}).rental, 559);
assert.match(extrasQuote("pkg1", {"chair-adult":14}).review[0], /^30 ×/);
assert.strictEqual(extrasQuote(null, {"chair-adult":30}).rental, 450);
assert.strictEqual(extrasQuote(null, {"chair-adult":30}).review.length, 1);
assert.strictEqual(extrasQuote("pkg1", {"chair-adult":9,"table-adult":1,"chair-kids":20,"table-kids":3,"cake-stand":4}).review.length, 0);
assert.strictEqual(extrasQuote("pkg1", {"chair-adult":10,"table-adult":2,"chair-kids":21,"table-kids":4,"cake-stand":5}).review.length, 5);
assert.strictEqual(extrasQuote("pkg3", {}, "local", 2).total, 899);
assert.strictEqual(extrasQuote("pkg3", {}, "local", 2).review.length, 1);
assert.strictEqual(extrasQuote(null, {"cake-stand":7}).belowMinimum, false);
assert.strictEqual(extrasQuote(null, {"cake-stand":7},"nearby").belowMinimum, true);
const exact = extrasQuote(null, {"cake-stand":10});
const pay = (quote, day) => HelloMayaPricing.confirmationEstimate(quote,"2027-01-12","2027-01-"+day);
assert.strictEqual(pay(party,19).amount,975);
assert.strictEqual(pay(party,20).amount,587.5);
assert.strictEqual(pay(exact,20).amount,500);
assert.strictEqual(pay(extrasQuote(null, {"cake-stand":10}, "nearby"),20).amount,325);
assert.strictEqual(pay(extrasQuote("pkg2",{},"nearby"),20),null);
assert.strictEqual(pay(extrasQuote("pkg2",{},"unsure"),20),null);
assert.strictEqual(quoteDesign("pkg-photo", {"chair-kids":1,"wall-blush":1,"wall-white":1},"local",true).total,749+10+395);
console.log("stock, minimum and payment tests passed");

// The Photo Corner cake table counts for linen, but only a separate table
// or chairs activate the lower wall rate. Exercise both input modes.
for (const [table, rental] of [["table-adult",470],["table-kids",450]]) {
  const items = {[table]:1, "wall-white":1};
  for (const q of [extrasQuote(null, items), quoteDesign(null, items, "local", false)]) {
    assert.strictEqual(q.rental, rental);
    assert.strictEqual(q.belowMinimum, false);
    assert.strictEqual(q.clothDeposit, 50);
    assert.strictEqual(pay(q,20).amount, rental + 50);
  }
  const nearby = extrasQuote(null, items, "nearby");
  assert.strictEqual(nearby.total, rental + 150);
  assert.strictEqual(nearby.belowMinimum, true);
  assert.strictEqual(pay(nearby,20), null);
}
const photo = (counts, location = "local") => buildQuote(catalog, {
  packageId:"pkg-photo", counts, location, wallColour:"wall-white", extraWallConfirmed:true
});
const both = {"wall-white":1, "wall-blush":1};
for (const [extra, rental, security] of [
  [{},1424,50], [{"table-adult":1},1219,100], [{"table-kids":1},1199,100],
  [{"chair-adult":1},1159,50], [{"chair-kids":1},1154,50]
]) {
  const design = {...both,...extra, "table-adult":1+(extra["table-adult"]||0)};
  const pending = quoteDesign("pkg-photo", design, "nearby", false);
  assert.strictEqual(pending.unconfirmedWalls[0].amount, rental === 1424 ? 675 : 395);
  for (const q of [photo({...both,...extra},"nearby"),quoteDesign("pkg-photo",design,"nearby",true)]) {
    assert.strictEqual(q.rental, rental);
    assert.strictEqual(q.total, rental+150);
    assert.strictEqual(q.belowMinimum, false);
    assert.strictEqual(q.clothDeposit, security);
    assert.strictEqual(pay(q,19).amount, rental+150+security);
    assert.strictEqual(pay(q,20).amount, (rental+150)/2+security);
    assert.strictEqual(chargedWall(q).length,1);
  }
}
assert.strictEqual(photo({"wall-white":2}).rental,749);
assert.strictEqual(photo({"wall-blush":2}).rental,1424);
assert.strictEqual(extrasQuote(null, {...both, "table-kids":1}).rental,845);
console.log("loose tables, Photo Corner, wall colours, delivery and confirmation passed");

const catalogue = JSON.parse(fs.readFileSync("dist/catalogue.json", "utf8"));
const spec = JSON.parse(fs.readFileSync("dist/.well-known/openapi.json", "utf8"));
assert.deepStrictEqual(Object.keys(spec.paths), ["/catalogue.json"]);
assert.deepStrictEqual(Object.keys(spec.paths["/catalogue.json"]), ["get"]);
assert.strictEqual(catalogue.enquiry, BUSINESS.site + "#book");
assert.strictEqual(catalogue.flowerWallOffer, BUSINESS.wallOffer);
assert.deepStrictEqual(catalogue.packages.map(p => p.price), [349,449,849,749,95,190]);
assert.deepStrictEqual(catalogue.delivery.map(z => [z.minimumRental,z.fee]), [[350,0],[500,150],[500,250],[500,250]]);
assert.strictEqual(catalogue.refundablePerSuppliedCloth, 50);
assert.ok(!/whatsappDisplay|971585|"(max|stock|phone|email|bookings|customer|token|address)"|\/admin\/|\/api\//i.test(JSON.stringify(catalogue)));
for (const pagePath of ["", "flower-walls/", "kids-party-rentals/", "tables/", "cake-stands/", "chiavari-chairs/"]) {
  const html = fs.readFileSync("dist/" + pagePath + "index.html", "utf8");
  assert.ok(html.includes('rel="service-desc" href="/.well-known/openapi.json"'));
  assert.ok(html.includes('href="/catalogue.json"'));
  assert.ok(html.includes('id="guide"'));
  assert.ok(html.includes(BUSINESS.responseNote));
}
console.log("Public catalogue and discovery passed");
