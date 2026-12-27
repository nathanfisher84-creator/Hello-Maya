/* Quote math shared by the booking form, the visualizer, and node tests.
   Package inclusions are credited before anything is charged.
   A flower wall inside a package is not billed again. A further wall is an
   add-on only after the customer confirms. addonPrice applies when the order
   includes seating or a loose table. Photo Corner’s cake table alone
   does not qualify a second wall for the add-on price.
   Each adult or children's table counts as one table cloth. The refundable
   cloth deposit is returned on its own and is not added to the rental total. */
(function (root) {
  "use strict";

  function isWallItem(item) {
    return item.unit === "wall";
  }

  function packageById(packages, id) {
    if (!id) return null;
    return packages.find(p => p.id === id) || null;
  }

  function wallCredit(pkg) {
    return (pkg && pkg.includes && pkg.includes["flower-wall"]) || 0;
  }

  function orderHasSeating(pkg, counts, items) {
    const includes = (pkg && pkg.includes) || {};
    // Package tables are credited before this check. The Photo Corner cake
    // table alone is not seating. Any loose adult or child table qualifies.
    const seated = ["chair-adult", "chair-kids"];
    if (seated.some(id => (includes[id] || 0) > 0)) return true;
    return (items || []).some(item => {
      if (item.unit !== "chair" && item.unit !== "table") return false;
      return (counts && counts[item.id] || 0) > 0;
    });
  }

  function wallUnitPrice(item, seatingOrder) {
    if (isWallItem(item) && seatingOrder && item.addonPrice) return item.addonPrice;
    return item.price;
  }

  /* One cloth per rented table. Package tables and extra tables both count.
     In extras mode, counts are add-ons on top of the package. */
  function tableClothCount(pkg, counts) {
    const includes = (pkg && pkg.includes) || {};
    const extra = counts || {};
    return ["table-adult", "table-kids"].reduce((sum, id) => {
      return sum + (Number(includes[id]) || 0) + (Number(extra[id]) || 0);
    }, 0);
  }

  function clothDepositFor(pkg, counts) {
    if (typeof TABLE_CLOTH === "undefined" || !TABLE_CLOTH || !TABLE_CLOTH.perCloth) {
      throw new Error("Table cloth deposit is not configured");
    }
    const cloths = tableClothCount(pkg, counts);
    return { cloths, clothDeposit: cloths * TABLE_CLOTH.perCloth };
  }

  function zoneFor(catalog, location) {
    const zones = (catalog.business && catalog.business.zones) || [];
    return zones.find(zone => zone.id === location) || null;
  }

  /**
   * Turn a visualizer design (absolute sticker counts) into add-on
   * quantities. Pieces already inside the selected package become zero
   * add-ons. Wall inventory is capped at each item's max (one of each).
   *
   * extraWalls are walls beyond the package's included wall. They are not
   * copied into extras until the customer confirms them.
   */
  function designToExtras(catalog, packageId, designCounts, preferredWallId) {
    const pkg = packageById(catalog.packages, packageId);
    const includes = Object.assign({}, (pkg && pkg.includes) || {});
    let credit = wallCredit(pkg);
    const extras = {};
    const capped = [];
    let wallColour = null;
    const extraWalls = [];
    const wallRows = [];

    catalog.items.forEach(item => {
      const requested = Math.max(0, designCounts[item.id] || 0);
      const kept = Math.min(requested, item.max);
      if (requested > kept) {
        capped.push({
          id: item.id,
          name: item.name,
          requested,
          kept,
        });
      }

      if (isWallItem(item)) {
        extras[item.id] = 0;
        wallRows.push({ item, kept });
        return;
      }

      const covered = Math.min(kept, includes[item.id] || 0);
      extras[item.id] = kept - covered;
    });

    /* Prefer the colour already chosen on the package, then catalogue order. */
    const ordered = [];
    if (preferredWallId) {
      const preferred = wallRows.find(row => row.item.id === preferredWallId && row.kept > 0);
      if (preferred) ordered.push(preferred);
    }
    wallRows.forEach(row => {
      if (!ordered.includes(row)) ordered.push(row);
    });

    ordered.forEach(({ item, kept }) => {
      const covered = Math.min(kept, credit);
      credit -= covered;
      if (covered && !wallColour) wallColour = item.id;
      const remainder = kept - covered;
      /* A further wall is held for confirmation only when the package
         already includes one. Otherwise the wall is a normal product. */
      if (wallCredit(pkg) > 0) {
        if (remainder > 0) {
          extraWalls.push({
            id: item.id,
            qty: remainder,
            name: item.name,
            amount: remainder * wallUnitPrice(item, orderHasSeating(pkg, extras, catalog.items)),
          });
        }
      } else {
        extras[item.id] = remainder;
      }
    });

    return { extras, wallColour, extraWalls, capped };
  }

  /**
   * selection.countMode "extras": counts are add-ons on top of the package.
   * selection.countMode "design": counts are absolute design quantities.
   * selection.extraWallConfirmed: bill walls beyond the included one.
   * selection.wallColour: included wall item id (extras mode).
   * selection.location: a delivery zone id (local, nearby, central, far).
   */
  function buildQuote(catalog, selection) {
    const mode = selection.countMode || "extras";
    if (mode === "design") {
      const plan = designToExtras(
        catalog,
        selection.packageId,
        selection.counts || {},
        selection.wallColour
      );
      const counts = Object.assign({}, plan.extras);
      if (selection.extraWallConfirmed) {
        plan.extraWalls.forEach(wall => {
          counts[wall.id] = (counts[wall.id] || 0) + wall.qty;
        });
      }
      const quote = buildQuote(catalog, {
        packageId: selection.packageId,
        settings: selection.settings,
        counts,
        countMode: "extras",
        wallColour: plan.wallColour || selection.wallColour,
        location: selection.location,
        extraWallConfirmed: !!selection.extraWallConfirmed,
      });
      quote.unconfirmedWalls = selection.extraWallConfirmed ? [] : plan.extraWalls;
      quote.capped = plan.capped;
      return quote;
    }

    const pkg = packageById(catalog.packages, selection.packageId);
    const lines = [];
    if (pkg) lines.push({ label: pkg.name, amount: pkg.price, kind: "package" });

    if (wallCredit(pkg)) {
      const colour = catalog.items.find(item => item.id === selection.wallColour);
      lines.push({
        label: colour
          ? `${colour.name} (included in ${pkg.name})`
          : `Flower wall (included in ${pkg.name}, choose Blush Pink or White Rose Garden)`,
        amount: 0,
        kind: "included",
      });
    }

    const seatingOrder = orderHasSeating(pkg, selection.counts, catalog.items);
    catalog.items.forEach(item => {
      const requested = selection.counts[item.id] || 0;
      const includedColour = wallCredit(pkg) && item.id === selection.wallColour;
      const qty = isWallItem(item) ? Math.min(requested, includedColour ? 0 : 1) : requested;
      if (qty <= 0) return;
      const additionalWall = isWallItem(item) && wallCredit(pkg) > 0;
      const unit = wallUnitPrice(item, seatingOrder);
      const addedWall = isWallItem(item) && unit !== item.price && !additionalWall;
      lines.push({
        label: `${qty} × ${item.name}${additionalWall ? " (additional wall)" : ""}${addedWall ? " (added to this seating order)" : ""}`,
        amount: qty * unit,
        kind: additionalWall || addedWall ? "addon" : "item",
      });
    });

    const review = [];
    for (const item of catalog.items) {
      const requested = (pkg?.includes[item.id] || 0) + (selection.counts[item.id] || 0);
      if (requested > item.owned) review.push(requested + " × " + item.name);
    }
    const settings = selection.settings || 0;
    if (settings) lines.push({ label: settings + " × extra adult place setting", amount: settings * TABLEWARE_PER_GUEST, kind: "item" });
    if (settings || pkg?.id === "pkg3") review.push("adult tableware");
    const zone = zoneFor(catalog, selection.location);
    const delivery = zone ? zone.fee : 0;
    const rental = lines.reduce((sum, line) => sum + line.amount, 0);
    const minimum = zone ? zone.minimum : 0;
    const cloth = clothDepositFor(pkg, selection.counts);
    return {
      review,
      lines,
      delivery,
      rental,
      minimum,
      belowMinimum: !!(zone && rental < minimum),
      zone,
      total: rental + delivery,
      cloths: cloth.cloths,
      clothDeposit: cloth.clothDeposit,
      unconfirmedWalls: [],
      capped: [],
    };
  }

  // ISO calendar dates, independent of the visitor's clock and daylight saving.
  function confirmationEstimate(quote, today, eventDate) {
    if (!quote.zone || quote.belowMinimum || !eventDate || eventDate < today) return null;
    const days = (Date.parse(eventDate) - Date.parse(today)) / 86400000;
    const half = days > 7 && quote.total > 500;
    return { half, amount: quote.total * (half ? 0.5 : 1) + quote.clothDeposit };
  }

  const api = { confirmationEstimate, buildQuote, designToExtras, isWallItem, wallCredit, wallUnitPrice, orderHasSeating, tableClothCount };
  root.HelloMayaPricing = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
