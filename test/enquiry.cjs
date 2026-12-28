// Optional Chromium smoke test. Run against a local dist server with playwright-core.
// The page can only GET same-origin resources. Capture drafts without opening WhatsApp.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.env.SITE_URL || "http://127.0.0.1:3312/";
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  try {
    for (const width of [320, 375, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 812 }, reducedMotion: "reduce" });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.setDefaultTimeout(6000);
      await page.route("**/*", route => route.request().method() === "GET" &&
        route.request().url().startsWith(base) ? route.continue() : route.abort());
      await page.clock.setFixedTime(new Date("2027-01-03T20:15:00Z"));
      await page.addInitScript(() => { window.open = url => { window.draft = url; }; });
      await page.goto(base);
      await page.click('.hero a[href="#faq"]');
      await page.focus("#guide summary");
      await page.keyboard.press("Enter");
      for (const [query, answer] of [
        ["Can I cancel my booking?", /cancellation policy.*48 hours/is],
        ["Is the tablecloth deposit refundable if I cancel?", /cancellation policy.*ask our team.*table cloth deposit/is],
        ["Is the tablecloth deposit refundable?", /AED 50.*undamaged/s],
        ["Can I book for 10 January?", /12 January 2027.*does not confirm availability/s],
        ["Is 2027-01-12 available?", /12 January 2027.*does not confirm availability/s],
        ["How much is an order for four kids in Downtown Dubai?", /^No matching/],
        ["Do you rent balloons in Dubai?", /^No matching/],
        ["Signature", /party packages.*Signature.*849/s],
        ["What's included in the Signature package?", /party packages.*Signature.*849/s],
        ["Balloons", /^No matching/],
        ["Current offer", /395/], ["Kids", /95/], ["Delivery", /150/],
        ["Date undecided", /preliminary/], ["Cloth deposit", /50/], ["unrelated", /No matching/],
      ]) {
        await page.fill("#guide input", query);
        await page.keyboard.press("Enter");
        assert.match(await page.innerText("#guide [role=status]"), answer, query);
      }
      await page.click("#guide summary");
      await page.click(".nav__cta");
      await page.click("[data-inc=wall-blush]");
      await page.fill("#bkName", "Sandbox");
      await page.fill("#bkPhone", "0000000000");
      await page.selectOption("#bkLocation", "local");
      async function draft() {
        await page.evaluate(() => { window.draft = null; });
        await page.click("#bookingForm button[type=submit]");
        const url = await page.evaluate(() => window.draft);
        if (!url) return "";
        assert.equal(new URL(url).hostname, "wa.me");
        return new URL(url).searchParams.get("text");
      }
      assert.equal(await draft(), "");
      await page.check("#bkTerms");
      const blank = await draft();
      assert.match(blank, /Date: TBC.*Start time \(Dubai\): TBC.*Guests: TBC/s);
      assert.doesNotMatch(blank, /Invalid Date|16:00|payment/i);
      assert.match(blank, /No quotation, booking or hold/);
      await page.fill("#bkDate", "2027-01-11");
      assert.equal(await draft(), "");
      assert(await page.isVisible("#bkClosureWarn"));
      await page.fill("#bkDate", "2027-01-12");
      assert.match(await draft(), /Preliminary.*12 January 2027.*TBC/s);
      await page.fill("#bkTime", "14:30");
      assert.match(await draft(), /12 January 2027.*14:30.*does not reserve/s);
      await page.check("#dateFlexible");
      await page.selectOption("#bkMonth", "2027-02");
      assert.match(await draft(), /TBC.*February 2027.*14:30/s);
      await page.check("#timeFlexible");
      await page.selectOption("#bkPeriod", "Morning");
      for (const bad of ["20-2", "0", "x", "2.5"]) {
        await page.fill("#bkGuests", bad);
        assert.equal(await draft(), "");
      }
      await page.fill("#bkGuests", "10–15");
      const flexible = await draft();
      assert.match(flexible, /February 2027.*Morning.*10–15/s);
      assert.doesNotMatch(flexible, /12 January|14:30/);
      assert.doesNotMatch(await page.innerText("#bookingSummary"), /Estimated confirmation payment/);
      await page.fill("#bkPhone", "bad");
      assert.equal(await draft(), "");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      for (const path of ["", "flower-walls/", "tables/", "chiavari-chairs/", "cake-stands/", "kids-party-rentals/"]) {
        await page.goto(base + path);
        await page.click("#guide summary");
        await page.fill("#guide input", "Cancelling my booking");
        await page.keyboard.press("Enter");
        assert.match(await page.innerText("#guide [role=status]"), /cancellation policy.*48 hours/is);
        await page.fill("#guide input", "Can I book for 12 Jan?");
        for (const [utc, active] of [["2027-01-11T19:59:59Z", true], ["2027-01-11T20:00:00Z", false]]) {
          await page.clock.setFixedTime(new Date(utc));
          await page.keyboard.press("Enter");
          const answer = await page.innerText("#guide [role=status]");
          assert.equal(answer.includes("12 January 2027"), active, path);
          assert.match(answer, /does not confirm availability or hold a date/);
        }
      }
      assert.deepEqual(errors, []);
      console.log(width, "FAQ, enquiry validation and sandbox drafts passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
