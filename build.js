/* Build script for Vercel (or any static host). Writes the site to dist/.

   1. Copies the static files.
   2. Pre-renders everything main.js would fill in (packages, prices, terms,
      FAQ, delivery wording) into dist/index.html, using the same data.js and
      render.js the browser uses. Crawlers that do not run JavaScript, which
      includes most AI assistants, then see the full page.
   3. Writes rental pages with their own titles, FAQ and Product offers.
   4. Adds JSON-LD structured data (Organization, offers, FAQ).
   5. Generates robots.txt, sitemap.xml and llms.txt. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const OUT = "dist";
const COPY = [
  "index.html",
  "css",
  "js",
  "admin",
  "assets",
  "favicon.svg",
  "favicon-32.png",
  "apple-touch-icon.png",
  "logo-512.png",
];

/* ── load the same data the browser uses ── */
const sandbox = {};
vm.createContext(sandbox);
const { BUSINESS, ITEMS, PACKAGES, POLICY, FAQ, INSTAGRAM_PHOTOS, SPACE, KIDS_AGE_NOTE, CONFIRMATION, TABLE_CLOTH, DELIVERY_ZONES, TABLEWARE_PER_GUEST, livePackages, R } = vm.runInContext(
  ["js/data.js", "js/render.js"].map(f => fs.readFileSync(f, "utf8")).join("\n;\n") +
    "\n;({ BUSINESS, ITEMS, PACKAGES, POLICY, FAQ, INSTAGRAM_PHOTOS, SPACE, KIDS_AGE_NOTE, CONFIRMATION, TABLE_CLOTH, DELIVERY_ZONES, TABLEWARE_PER_GUEST, livePackages, R: HelloMayaRender })",
  sandbox
);
const SITE = BUSINESS.site;
const closure = require("./js/closure.js");
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,500&family=Jost:wght@300;400;500;600&display=swap";
const SAME_AS = "https://instagram.com/hellomaya_dxb";
const ALLOWED_PRICES = new Set([...ITEMS.map(i => i.price), ...livePackages().map(p => p.price)]);

/* ── pre-render ── */
function fillId(html, id, inner) {
  const re = new RegExp(`(<(\\w+)[^>]*\\bid="${id}"[^>]*>)(?:\\s*<!--[^]*?-->\\s*)?(</\\2>)`);
  if (!re.test(html)) throw new Error(`prerender: #${id} not found or not empty`);
  return html.replace(re, (_, open, _tag, close) => open + inner + close);
}
function fillAttr(html, attr, text) {
  const re = new RegExp(`(<(\\w+)[^>]*\\b${attr}\\b[^>]*>)(</\\2>)`, "g");
  return html.replace(re, (_, open, _tag, close) => open + text + close);
}

function prerender(html) {
  html = fillAttr(html, "data-delivery-copy", BUSINESS.deliveryRule);
  html = fillAttr(html, "data-minimum-copy", BUSINESS.minimumOrder);
  html = fillAttr(html, "data-rental-copy", BUSINESS.rentalNote);
  html = fillAttr(html, "data-wall-copy", BUSINESS.wallOffer);
  html = fillAttr(html, "data-response-copy", BUSINESS.responseNote);
  html = fillAttr(html, "data-cloth-deposit", TABLE_CLOTH.public);
  html = fillId(html, "heroFromPrice", R.AED(R.adultFrom()));
  html = fillId(html, "wallSpace", SPACE.flowerWall);
  html = fillId(html, "cakeStandSpace", SPACE.cakeStand);
  html = fillId(html, "packagesGrid", livePackages().filter(p => !p.children).map(R.packageCard).join(""));
  html = fillId(html, "kidsGrid", livePackages().filter(p => p.children).map(R.packageCard).join(""));
  html = fillId(html, "deliveryZones", R.deliveryZonesMarkup());
  html = fillId(html, "igTrack", R.igTiles());
  html = fillId(html, "faqList", R.faqMarkup());
  html = fillId(html, "termsBody", R.termsMarkup());
  html = fillId(html, "year", String(new Date().getFullYear()));
  return html;
}

/* ── structured data ── */
const abs = p => new URL(p, SITE).href;
const strip = s => s.replace(/<[^>]+>/g, "");
const esc = s => String(s)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

function itemById(id) {
  const item = ITEMS.find(i => i.id === id);
  if (!item) throw new Error("Missing item " + id);
  return item;
}
function pkgById(id) {
  const pkg = PACKAGES.find(p => p.id === id);
  if (!pkg) throw new Error("Missing package " + id);
  return pkg;
}

const COLLECTION_FEE_SENTENCE = "That fee covers one delivery and one collection.";
const COLLECTION_TIME_SENTENCE = "We agree the collection time when the booking is confirmed.";

function deliveryTerms() {
  if (!BUSINESS.deliveryRule.includes(COLLECTION_FEE_SENTENCE)) {
    throw new Error("Delivery rule no longer states that collection is included");
  }
  if (!Array.isArray(DELIVERY_ZONES) || DELIVERY_ZONES.map(zone => zone.fee).join(",") !== "0,150,250,250") {
    throw new Error("Delivery zones must be the four Dubai fees");
  }
  const point = POLICY.points.find(p => p.title === "Delivery, rental time and collection");
  if (!point || !point.body.includes(COLLECTION_TIME_SENTENCE) || !point.body.includes(BUSINESS.deliveryRule)) {
    throw new Error("Rental terms no longer state collection by the business");
  }
  return DELIVERY_ZONES;
}

// Rentals are quoted for a date, not retail stock shipped to a buyer.
function rentalFields() {
  return {
    businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
    description: "Rental subject to date and stock checks. " + BUSINESS.minimumOrder,
  };
}
const PRODUCT_PAGE = {
  "wall-blush": "flower-walls/",
  "wall-white": "flower-walls/",
  "chair-adult": "chiavari-chairs/",
  "table-adult": "tables/",
  "chair-kids": "kids-party-rentals/",
  "table-kids": "kids-party-rentals/",
  "cake-stand": "cake-stands/",
  "pkg-kids-4": "kids-party-rentals/",
  "pkg-kids-8": "kids-party-rentals/",
};
const PRODUCT_IMAGE = {
  "wall-blush": "assets/img/wall-blush.webp",
  "wall-white": "assets/img/wall-whiterose.webp",
  "chair-adult": "assets/img/setup-blue-runner.webp",
  "table-adult": "assets/img/setup-blue-runner.webp",
  "chair-kids": "assets/img/setup-kids-pink.webp",
  "table-kids": "assets/img/setup-kids-pink.webp",
  "cake-stand": "assets/img/cake-stands-empty.webp",
  "pkg-kids-4": "assets/img/setup-kids-pink.webp",
  "pkg-kids-8": "assets/img/setup-kids-safari.webp",
};

function offerFields(price, pageUrl) {
  if (!ALLOWED_PRICES.has(price)) throw new Error("Refusing price that is not on the site: " + price);
  return {
    "@type": "Offer",
    price,
    priceCurrency: "AED",
    ...rentalFields(),
    url: pageUrl,
    itemCondition: "https://schema.org/UsedCondition",
    areaServed: { "@type": "City", name: "Dubai" },
    seller: { "@type": "Organization", name: BUSINESS.name },
  };
}

function businessNode() {
  return {
    "@type": "Organization",
    "@id": SITE + "#business",
    name: BUSINESS.name,
    description: "Flower wall, Chiavari chair, table and cake stand rental with delivery, setup and collection for parties and events in Dubai.",
    url: SITE,
    logo: abs("logo-512.png"),
    image: INSTAGRAM_PHOTOS.map(p => abs(p.src)),
    telephone: "+" + BUSINESS.whatsapp,
    areaServed: [
      { "@type": "City", name: "Dubai" },
      { "@type": "Place", name: "Damac Hills 2, Dubai" },
    ],
    sameAs: [SAME_AS],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: "+" + BUSINESS.whatsapp,
      url: `https://wa.me/${BUSINESS.whatsapp}`,
      availableLanguage: ["English"],
      areaServed: "AE",
    },
    knowsAbout: ["Flower wall rental", "Chiavari chair rental", "Party table rental", "Cake stand rental", "Kids party furniture rental", "Event styling"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Party rentals",
      itemListElement: [
        ...livePackages().map(p => ({
          "@type": "Offer",
          price: p.price,
          priceCurrency: "AED",
          url: p.children ? abs("kids-party-rentals/") : `${SITE}#packages`,
          ...rentalFields(),
          itemOffered: {
            "@type": "Service",
            name: `${p.name} collection`,
            description: p.items.map(strip).join("; "),
            areaServed: { "@type": "City", name: "Dubai" },
          },
        })),
        ...ITEMS.map(i => ({
          ...offerFields(i.price, abs(PRODUCT_PAGE[i.id])),
          itemOffered: { "@id": `${SITE}#product-${i.id}` },
        })),
      ],
    },
  };
}

function faqNode(faqs, id) {
  return {
    "@type": "FAQPage",
    "@id": id,
    mainEntity: faqs.map(f => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: strip(f.a) },
    })),
  };
}

function offerNode(name, description, price, pageUrl, image, id) {
  return {
    "@type": "Product",
    "@id": id,
    name,
    description,
    image: abs(image),
    brand: { "@type": "Brand", name: BUSINESS.name },
    url: pageUrl,
    offers: offerFields(price, pageUrl),
  };
}

function itemProduct(item, pageUrl, image) {
  return offerNode(
    item.name,
    [item.detail, item.spaceNote].filter(Boolean).join(" ") || item.name,
    item.price,
    pageUrl,
    image,
    `${SITE}#product-${item.id}`
  );
}

function packageProduct(pkg, pageUrl, image) {
  return offerNode(
    pkg.name,
    pkg.items.map(strip).join("; "),
    pkg.price,
    pageUrl,
    image,
    `${SITE}#product-${pkg.id}`
  );
}

function jsonLd(graph) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 1)
    .replace(/</g, "\\u003c");
  const parsed = JSON.parse(json);
  if (!parsed["@context"] || !Array.isArray(parsed["@graph"])) throw new Error("JSON-LD did not parse");
  return { html: `<script type="application/ld+json">\n${json}\n</script>`, data: parsed };
}

function catalogProducts() {
  return ITEMS.map(item => itemProduct(
    item,
    abs(PRODUCT_PAGE[item.id]),
    PRODUCT_IMAGE[item.id]
  ));
}

function structuredData() {
  const website = {
    "@type": "WebSite",
    "@id": SITE + "#website",
    url: SITE,
    name: BUSINESS.name,
    inLanguage: "en-AE",
    publisher: { "@id": SITE + "#business" },
  };
  return jsonLd([
    businessNode(),
    ...catalogProducts(),
    website,
    faqNode(FAQ, SITE + "#faq"),
  ]).html;
}

/* ── rental pages ── */
const IMG = {
  setup: { src: "/assets/img/setup-flowerwall-table.jpg", webp: "/assets/img/setup-flowerwall-table.webp", alt: "Blush flower wall behind a styled party table with white Chiavari chairs in Dubai", width: 372, height: 505 },
  blush: { src: "/assets/img/wall-blush.jpg", webp: "/assets/img/wall-blush.webp", alt: "Blush Pink flower wall backdrop for rent in Dubai", width: 372, height: 420 },
  white: { src: "/assets/img/wall-whiterose.jpg", webp: "/assets/img/wall-whiterose.webp", alt: "White Rose Garden flower wall with ivory roses and greenery", width: 384, height: 420 },
  blue: { src: "/assets/img/setup-blue-runner.jpg", webp: "/assets/img/setup-blue-runner.webp", alt: "Long table with a blue runner and white Chiavari chairs", width: 380, height: 570 },
  kidsPink: { src: "/assets/img/setup-kids-pink.jpg", webp: "/assets/img/setup-kids-pink.webp", alt: "Pink children's party table with kids' Chiavari chairs", width: 372, height: 488 },
  kidsSafari: { src: "/assets/img/setup-kids-safari.jpg", webp: "/assets/img/setup-kids-safari.webp", alt: "Safari-themed children's party table setup", width: 380, height: 488 },
  cakeStands: { src: "/assets/img/cake-stands-empty.jpg", webp: "/assets/img/cake-stands-empty.webp", alt: "White pleated cylinder cake stand plinths with clear round tops", width: 900, height: 900 },
  cakeStandsHero: { src: "/assets/img/cake-stands-hero.jpg", webp: "/assets/img/cake-stands-hero.webp", alt: "White pleated cylinder cake stand plinths with clear round tops", width: 720, height: 918 },
};

function picture(img, lazy) {
  const extra = lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"';
  return `<picture>
        <source srcset="${img.webp}" type="image/webp">
        <img src="${img.src}" alt="${esc(img.alt)}" width="${img.width}" height="${img.height}"${extra}>
      </picture>`;
}

function between(html, start, end) {
  const i = html.indexOf(start);
  const j = html.indexOf(end);
  if (i < 0 || j < 0 || j <= i) throw new Error("Missing marker " + start);
  return html.slice(i + start.length, j).trim();
}

function facts(rows) {
  return `<ul class="facts">${rows.map(([title, body]) => `<li><strong>${esc(title)}</strong>${esc(body)}</li>`).join("")}</ul>`;
}

function faqHtml(faqs) {
  return faqs.map(item => `
      <details class="faq__item">
        <summary><h3>${esc(item.q)}</h3></summary>
        <p>${esc(item.a)}</p>
      </details>`).join("");
}

const PAGE_LINKS = [
  { href: "/", label: "Home" },
  { href: "/flower-walls/", label: "Flower walls" },
  { href: "/chiavari-chairs/", label: "Chiavari chairs" },
  { href: "/tables/", label: "Tables" },
  { href: "/cake-stands/", label: "Cake stands" },
  { href: "/kids-party-rentals/", label: "Kids' party rentals" },
  { href: "/#packages", label: "Packages" },
  { href: "/#book", label: "Check availability" },
];

function related(current) {
  return `<nav class="page-links" aria-label="More rentals">${PAGE_LINKS.map(link => {
    const here = link.href === current ? ' aria-current="page"' : "";
    return `<a href="${link.href}"${here}>${esc(link.label)}</a>`;
  }).join("")}</nav>`;
}

function rentalPages() {
  const blush = itemById("wall-blush");
  const white = itemById("wall-white");
  const adultChair = itemById("chair-adult");
  const kidsChair = itemById("chair-kids");
  const adultTable = itemById("table-adult");
  const kidsTable = itemById("table-kids");
  const cakeStand = itemById("cake-stand");
  const essentials = pkgById("pkg1");
  const styled = pkgById("pkg2");
  const signature = pkgById("pkg3");
  const photo = pkgById("pkg-photo");
  const gathering = pkgById("pkg-kids-4");
  const celebration = pkgById("pkg-kids-8");
  const seating = [essentials, styled, signature];
  const book = `${BUSINESS.responseNote} Check availability on this site. The form opens WhatsApp with your enquiry. ${CONFIRMATION.quotation} ${TABLE_CLOTH.public} ${CONFIRMATION.half} ${CONFIRMATION.full} ${CONFIRMATION.weekend} ${CONFIRMATION.held}`;

  const flowerFaqs = [
    {
      q: "How much does a flower wall cost to rent in Dubai?",
      a: `Our flower walls are ${R.AED(blush.price)} each on their own, with setup included. ${blush.name.replace("Flower Wall — ", "")} and ${white.name.replace("Flower Wall — ", "")} are the same price. ${BUSINESS.wallOffer}`,
    },
    {
      q: "How big is the flower wall?",
      a: SPACE.flowerWall,
    },
    {
      q: "Does a package include a flower wall?",
      a: `${photo.name} is ${R.AED(photo.price)} and includes one wall and one covered table. ${BUSINESS.wallOffer}`,
    },
    {
      q: "Do you deliver the flower wall?",
      a: BUSINESS.deliveryRule + " " + BUSINESS.rentalNote,
    },
    {
      q: "How do I book a flower wall?",
      a: book,
    },
  ];

  const chairFaqs = [
    {
      q: "How much is an adult Chiavari chair?",
      a: `Adult white Chiavari chairs with a cushioned seat are ${R.AED(adultChair.price)} each.`,
    },
    {
      q: "Do children's Chiavari chairs have a cushion?",
      a: `No. Children's Chiavari chairs have no cushion. They are ${R.AED(kidsChair.price)} each.`,
    },
    {
      q: "How many chairs are in a package?",
      a: `${seating.map(p => p.name).join(", ").replace(/, ([^,]+)$/, " and $1")} each include 16 white Chiavari chairs with cushioned seats. ${photo.name} has no chairs. ${gathering.name} includes 4 children's chairs for ${R.AED(gathering.price)}. ${celebration.name} includes 8 children's chairs for ${R.AED(celebration.price)}. Children's chairs have no cushion.`,
    },
    {
      q: "Do you deliver chairs in Dubai?",
      a: BUSINESS.deliveryRule + " " + BUSINESS.rentalNote,
    },
    {
      q: "How do I book chairs?",
      a: book,
    },
  ];

  const tableFaqs = [
    {
      q: "What size is the adult table?",
      a: `${SPACE.tableAdult} The rental is ${R.AED(adultTable.price)} each. A refundable table cloth deposit of AED ${TABLE_CLOTH.perCloth} is charged separately.`,
    },
    {
      q: "What size is the children's table?",
      a: `${SPACE.tableKids} The rental is ${R.AED(kidsTable.price)} each. Kids' table covers are included in the refundable deposit of AED ${TABLE_CLOTH.perCloth} per cloth, charged separately.`,
    },
    {
      q: "Which packages include tables?",
      a: seating.map(p => `${p.name} is ${R.AED(p.price)} and includes 2 adult tables.`).join(" ") + ` ${photo.name} is ${R.AED(photo.price)} and includes 1 covered cake or photo table. ${gathering.name} includes 1 children's table. ${celebration.name} includes 2 children's tables.`,
    },
    {
      q: "Is tableware included?",
      a: `${signature.name} (${R.AED(signature.price)}) includes dinner and dessert plates, cutlery, wine cups, and napkins with rings, for 16 chairs. Tableware is AED ${TABLEWARE_PER_GUEST} a guest. ${essentials.name} is chairs and covered tables only.`,
    },
    {
      q: "Is there a deposit on the table cloth?",
      a: TABLE_CLOTH.terms,
    },
    {
      q: "How do I book tables?",
      a: book + " " + BUSINESS.deliveryRule,
    },
  ];

  const cakeFaqs = [
    {
      q: "How much is a cake stand or cylinder plinth?",
      a: `Cake stand cylinder plinths are ${R.AED(cakeStand.price)} each. They are white pleated cylinders with clear round tops, for cakes, desserts and displays. Heights are 40 cm, 60 cm, 80 cm and 100 cm, and each is 40 cm diameter.`,
    },
    {
      q: "Are cake stands included in a package?",
      a: `No. Cake stand plinths are not included in any collection. You can add them to a collection or book them on their own, subject to the minimum rental of AED 350 in Damac Hills 2 and AED 500 elsewhere, before delivery.`,
    },
    {
      q: "Is there a table cloth deposit on cake stands?",
      a: `No. The table cloth deposit does not apply to cake stand plinths. It is AED ${TABLE_CLOTH.perCloth} per table cloth, including kids' table covers.`,
    },
    {
      q: "Do you deliver cake stands in Dubai?",
      a: BUSINESS.deliveryRule + " " + BUSINESS.minimumOrder + " " + BUSINESS.rentalNote,
    },
    {
      q: "How do I book cake stands?",
      a: book,
    },
  ];

  const kidsFaqs = [
    {
      q: "How much is a kids' party rental?",
      a: `${gathering.name} is ${R.AED(gathering.price)} for ${gathering.summary}. ${celebration.name} is ${R.AED(celebration.price)} for ${celebration.summary}. Little Gathering and Little Celebration are kids' chairs and tables at their standard rates, with no bundle mark-up. Kids' table covers carry a refundable deposit of AED ${TABLE_CLOTH.perCloth} per cloth, shown separately from these prices.`,
    },
    {
      q: "Do the children's chairs have cushions?",
      a: `No. Children's Chiavari chairs have no cushion. They are ${R.AED(kidsChair.price)} each. Adult white Chiavari chairs are the ones with a cushioned seat, at ${R.AED(adultChair.price)} each.`,
    },
    {
      q: "What size is the children's table and chair set?",
      a: SPACE.tableKids + " " + kidsChair.detail,
    },
    {
      q: "What ages are the children's chairs for?",
      a: KIDS_AGE_NOTE,
    },
    {
      q: "Do you deliver for kids' parties?",
      a: BUSINESS.deliveryRule + " " + BUSINESS.rentalNote,
    },
    {
      q: "Is there a deposit on kids' table covers?",
      a: `Yes. Kids' table covers are included. ${TABLE_CLOTH.terms}`,
    },
  ];

  return [
    {
      slug: "flower-walls",
      rate: `${R.AED(blush.addonPrice)} with chairs or tables · ${R.AED(blush.price)} on its own`,
      path: "/flower-walls/",
      title: "Flower Wall Rental in Dubai | Hello Maya Events",
      description: `Freestanding flower walls for parties in Dubai. 240 cm wide and 240 cm high. Blush Pink or White Rose Garden, ${R.AED(blush.price)}, set up for you.`,
      h1: "Flower wall rental in Dubai",
      eyebrow: "Flower wall rental · Dubai",
      image: IMG.setup,
      images: [IMG.setup, IMG.blush, IMG.white],
      faqs: flowerFaqs,
      products: [
        itemProduct(blush, abs(PRODUCT_PAGE[blush.id]), PRODUCT_IMAGE[blush.id]),
        itemProduct(white, abs(PRODUCT_PAGE[white.id]), PRODUCT_IMAGE[white.id]),
        packageProduct(photo, abs("flower-walls/"), "assets/img/setup-flowerwall-table.webp"),
      ],
      main: `
        <p class="hero__sub">Freestanding artificial flower walls for birthdays, baby showers and photo corners. We bring the wall, set it up, and collect it after.</p>
        <div class="hero__actions">
          <a href="/#book" class="btn btn--solid">Check availability</a>
          <a href="/chiavari-chairs/" class="btn btn--ghost">See chairs</a>
        </div>`,
      body: `
        ${facts([
          ["Price", BUSINESS.wallOffer + " Setup is included."],
          ["Size", SPACE.flowerWall],
          ["Blush Pink", blush.detail],
          ["White Rose Garden", white.detail],
        ])}
        <div class="prose">
          <p>${BUSINESS.wallOffer} ${blush.detail} ${white.detail}</p>
          <p>${photo.name} is ${R.AED(photo.price)}. ${photo.summary}. The covered table carries a refundable table cloth deposit of AED ${TABLE_CLOTH.perCloth}, separate from this price.</p>
          <p>${BUSINESS.deliveryRule}</p>
          <p>${BUSINESS.rentalNote}</p>
          <p>People book a wall for birthdays, engagements, baby showers, bridal showers, christenings, cake tables, photo corners and corporate events.</p>
          <p>Pair a wall with <a href="/chiavari-chairs/">Chiavari chairs</a>, <a href="/tables/">tables</a> or <a href="/kids-party-rentals/">kids' party rentals</a>. Or go back <a href="/">home</a> and <a href="/#book">check availability</a>.</p>
        </div>
        <div class="walls">
          <figure class="wall">${picture(IMG.blush, true)}<figcaption><strong>Blush Pink</strong><span>${esc(blush.detail)} · ${esc(R.AED(blush.price))}</span></figcaption></figure>
          <figure class="wall">${picture(IMG.white, true)}<figcaption><strong>White Rose Garden</strong><span>${esc(white.detail)} · ${esc(R.AED(white.price))}</span></figcaption></figure>
        </div>
        ${related("/flower-walls/")}`,
    },
    {
      slug: "chiavari-chairs",
      rate: `Adults ${R.AED(adultChair.price)} · Children ${R.AED(kidsChair.price)}`,
      path: "/chiavari-chairs/",
      title: "Chiavari Chair Rental in Dubai | Hello Maya Events",
      description: `Adult white Chiavari chairs with cushioned seats, ${R.AED(adultChair.price)} each. Children's Chiavari chairs are ${R.AED(kidsChair.price)} and have no cushion. Dubai party rental.`,
      h1: "Chiavari chair rental in Dubai",
      eyebrow: "Chiavari chairs · Dubai",
      image: IMG.blue,
      images: [IMG.blue],
      faqs: chairFaqs,
      products: [itemProduct(adultChair, abs(PRODUCT_PAGE[adultChair.id]), PRODUCT_IMAGE[adultChair.id])],
      main: `
        <p class="hero__sub">White Chiavari chairs for parties at home or at your venue. Adult chairs have a cushioned seat. Children's chairs have no cushion.</p>
        <div class="hero__actions">
          <a href="/#book" class="btn btn--solid">Check availability</a>
          <a href="/tables/" class="btn btn--ghost">See tables</a>
        </div>`,
      body: `
        ${facts([
          ["Adult chair", `${R.AED(adultChair.price)} each. ${adultChair.detail}`],
          ["Children's chair", `${R.AED(kidsChair.price)} each. ${kidsChair.detail}`],
          ["In a collection", "Seating collections include 16 chairs with cushioned seats. The Photo Corner has no chairs."],
          ["Rental time", BUSINESS.rentalNote],
        ])}
        <div class="prose">
          <p>${adultChair.detail} The price is ${R.AED(adultChair.price)} per chair.</p>
          <p>Children's Chiavari chairs are a smaller size. They have no cushion. The price is ${R.AED(kidsChair.price)} per chair. Sets for children are on the <a href="/kids-party-rentals/">kids' party rentals</a> page.</p>
          <p>${seating.map(p => `${p.name} is ${R.AED(p.price)}. ${p.summary}.`).join(" ")} ${photo.name} is ${R.AED(photo.price)}. ${photo.summary}. It has no chairs.</p>
          <p>Seating collections include covered tables. Those prices do not include the refundable table cloth deposit of AED ${TABLE_CLOTH.perCloth} per cloth.</p>
          <p>${BUSINESS.deliveryRule}</p>
          <p>Add a <a href="/flower-walls/">flower wall</a> or <a href="/tables/">tables</a>, or <a href="/#book">check availability</a>. More packages are on the <a href="/">home page</a>.</p>
        </div>
        ${related("/chiavari-chairs/")}`,
    },
    {
      slug: "tables",
      rate: `Covered tables · Adults ${R.AED(adultTable.price)} · Kids ${R.AED(kidsTable.price)}`,
      path: "/tables/",
      title: "Party Table Rental in Dubai | Hello Maya Events",
      description: `Adult tables with a white cover, 180 x 75 cm and 75 cm high, ${R.AED(adultTable.price)}. Children's tables are 122 x 60 cm. Height adjustable to 50, 60 or 70 cm. ${R.AED(kidsTable.price)}.`,
      h1: "Table rental in Dubai",
      eyebrow: "Tables · Dubai",
      image: IMG.blue,
      images: [IMG.blue, IMG.setup],
      faqs: tableFaqs,
      products: [itemProduct(adultTable, abs(PRODUCT_PAGE[adultTable.id]), PRODUCT_IMAGE[adultTable.id])],
      main: `
        <p class="hero__sub">Rectangle tables with white covers for adult parties, and a smaller children's table with an adjustable height.</p>
        <div class="hero__actions">
          <a href="/#book" class="btn btn--solid">Check availability</a>
          <a href="/chiavari-chairs/" class="btn btn--ghost">See chairs</a>
        </div>`,
      body: `
        ${facts([
          ["Adult table", `${SPACE.tableAdult} ${R.AED(adultTable.price)} each.`],
          ["Children's table", `${SPACE.tableKids} ${R.AED(kidsTable.price)} each.`],
          ["Collections", "The 16-chair collections use two adult tables."],
          ["Tableware", `${signature.name} adds plates, cutlery, wine cups and napkins with rings. Tableware is AED ${TABLEWARE_PER_GUEST} a guest.`],
          ["Cloth deposit", `AED ${TABLE_CLOTH.perCloth} per table cloth, including kids' table covers. Refundable, and separate from the rental price.`],
        ])}
        <div class="prose">
          <p>${SPACE.tableAdult} It is ${R.AED(adultTable.price)} per table.</p>
          <p>${SPACE.tableKids} It is ${R.AED(kidsTable.price)} per table. Children's sets are on the <a href="/kids-party-rentals/">kids' party rentals</a> page.</p>
          <p>${TABLE_CLOTH.public}</p>
          <p>${styled.name} is ${R.AED(styled.price)} and adds table décor: runners, florals and finishing touches. ${signature.name} is ${R.AED(signature.price)} and adds place settings for 16 chairs. Tableware is AED ${TABLEWARE_PER_GUEST} a guest. ${photo.name} is ${R.AED(photo.price)}: one flower wall and one covered cake or photo table, with no chairs, décor or place settings.</p>
          <p>${BUSINESS.deliveryRule}</p>
          <p>${BUSINESS.rentalNote}</p>
          <p>See <a href="/chiavari-chairs/">Chiavari chairs</a> and <a href="/flower-walls/">flower walls</a>, or <a href="/#book">check availability</a>.</p>
        </div>
        <div class="walls">
          <figure class="wall">${picture(IMG.setup, true)}<figcaption><strong>Styled table</strong><span>White cover, with chairs and a flower wall</span></figcaption></figure>
        </div>
        ${related("/tables/")}`,
    },
    {
      slug: "cake-stands",
      rate: `${R.AED(cakeStand.price)} per plinth`,
      path: "/cake-stands/",
      title: "Cake Stand Rental in Dubai | Hello Maya Events",
      description: `White pleated cylinder cake stand plinths with clear round tops, ${R.AED(cakeStand.price)} each. Heights 40 cm, 60 cm, 80 cm and 100 cm, each 40 cm diameter. Dubai party rental.`,
      h1: "Cake stand rental in Dubai",
      eyebrow: "Cake stands · Dubai",
      image: IMG.cakeStandsHero,
      images: [IMG.cakeStandsHero, IMG.cakeStands],
      faqs: cakeFaqs,
      products: [itemProduct(cakeStand, abs(PRODUCT_PAGE[cakeStand.id]), PRODUCT_IMAGE[cakeStand.id])],
      main: `
        <p class="hero__sub">White pleated cylinder plinths with clear round tops, for cakes, desserts and displays. Add them to a collection or book them on their own.</p>
        <div class="hero__actions">
          <a href="/#book" class="btn btn--solid">Check availability</a>
          <a href="/tables/" class="btn btn--ghost">See tables</a>
        </div>`,
      body: `
        ${facts([
          ["Price", `${R.AED(cakeStand.price)} each. Not included in any collection.`],
          ["Sizes", SPACE.cakeStand],
          ["Use", cakeStand.detail],
          ["Minimum rental", BUSINESS.minimumOrder],
          ["Cloth deposit", "The table cloth deposit does not apply to cake stand plinths."],
        ])}
        <div class="prose">
          <p>${cakeStand.detail} ${SPACE.cakeStand} The price is ${R.AED(cakeStand.price)} per plinth.</p>
          <p>Cake stand plinths are not included in any collection. You can add them to a collection or book them on their own. ${BUSINESS.minimumOrder}</p>
          <p>The table cloth deposit does not apply to cake stand plinths. ${TABLE_CLOTH.public}</p>
          <p>${BUSINESS.deliveryRule}</p>
          <p>${BUSINESS.rentalNote}</p>
          <p>Pair plinths with a <a href="/flower-walls/">flower wall</a>, <a href="/tables/">tables</a> or <a href="/chiavari-chairs/">Chiavari chairs</a>, or <a href="/#book">check availability</a>. More pieces are on the <a href="/">home page</a>.</p>
        </div>
        <div class="walls walls--single">
          <figure class="wall">${picture(IMG.cakeStands, true)}<figcaption><strong>Cake stand / cylinder plinth</strong><span>40, 60, 80 and 100 cm high · 40 cm diameter · ${esc(R.AED(cakeStand.price))} each</span></figcaption></figure>
        </div>
        ${related("/cake-stands/")}`,
    },
    {
      slug: "kids-party-rentals",
      rate: `4 seats ${R.AED(gathering.price)} · 8 seats ${R.AED(celebration.price)}`,
      path: "/kids-party-rentals/",
      title: "Kids' Party Rentals in Dubai | Hello Maya Events",
      description: `Kids' party rentals in Dubai. Children's Chiavari chairs have no cushion. ${gathering.name} is ${R.AED(gathering.price)} and seats 4. ${celebration.name} is ${R.AED(celebration.price)} and seats 8.`,
      h1: "Kids' party rentals in Dubai",
      eyebrow: "Kids' parties · Dubai",
      image: IMG.kidsPink,
      images: [IMG.kidsPink, IMG.kidsSafari],
      faqs: kidsFaqs,
      products: [
        itemProduct(kidsChair, abs(PRODUCT_PAGE[kidsChair.id]), PRODUCT_IMAGE[kidsChair.id]),
        itemProduct(kidsTable, abs(PRODUCT_PAGE[kidsTable.id]), PRODUCT_IMAGE[kidsTable.id]),
        packageProduct(gathering, abs(PRODUCT_PAGE[gathering.id]), PRODUCT_IMAGE[gathering.id]),
        packageProduct(celebration, abs(PRODUCT_PAGE[celebration.id]), PRODUCT_IMAGE[celebration.id]),
      ],
      main: `
        <p class="hero__sub">Child-sized tables and Chiavari chairs for parties in Dubai. The children's chairs have no cushion. We deliver, set up and collect.</p>
        <div class="hero__actions">
          <a href="/#book" class="btn btn--solid">Check availability</a>
          <a href="/tables/" class="btn btn--ghost">Table sizes</a>
        </div>`,
      body: `
        ${facts([
          [gathering.name, `${R.AED(gathering.price)}. ${gathering.summary}.`],
          [celebration.name, `${R.AED(celebration.price)}. ${celebration.summary}.`],
          ["Children's chair", `${R.AED(kidsChair.price)} each. ${kidsChair.detail}`],
          ["Children's table", `${SPACE.tableKids} ${R.AED(kidsTable.price)} each.`],
          ["Cloth deposit", `Kids' table covers are included: AED ${TABLE_CLOTH.perCloth} per cloth, refundable and separate from the price.`],
        ])}
        <div class="prose">
          <p>Little Gathering and Little Celebration are kids' chairs and tables at their standard rates, with no bundle mark-up. ${gathering.name} is ${gathering.items.map(strip).join(", ")}. ${celebration.name} is ${celebration.items.map(strip).join(", ")}.</p>
          <p>${kidsChair.detail} Adult chairs, with a cushioned seat, are on the <a href="/chiavari-chairs/">Chiavari chairs</a> page.</p>
          <p>${KIDS_AGE_NOTE}</p>
          <p>Kids' table covers are included in the table cloth deposit. ${TABLE_CLOTH.public}</p>
          <p>${BUSINESS.deliveryRule}</p>
          <p>${BUSINESS.rentalNote}</p>
          <p>Add a <a href="/flower-walls/">flower wall</a> or adult <a href="/tables/">tables</a> if the grown-ups need a seat too. Then <a href="/#book">check availability</a>, or start from <a href="/">home</a>.</p>
        </div>
        <div class="walls">
          <figure class="wall">${picture(IMG.kidsSafari, true)}<figcaption><strong>Children's setup</strong><span>Smaller table and children's Chiavari chairs</span></figcaption></figure>
        </div>
        ${related("/kids-party-rentals/")}`,
    },
  ];
}

function pageDocument(page, sourceHtml) {
  let header = between(sourceHtml, "<!-- site-header:start -->", "<!-- site-header:end -->")
    .replace(/href="#/g, 'href="/#');
  let footer = between(sourceHtml, "<!-- site-footer:start -->", "<!-- site-footer:end -->")
    .replace(/href="#/g, 'href="/#');
  const here = `href="${page.path}"`;
  header = header.replaceAll(here, `${here} aria-current="page"`);
  footer = footer.replaceAll(here, `${here} aria-current="page"`);
  const url = abs(page.path);
  const graph = jsonLd([
    businessNode(),
    faqNode(page.faqs, url + "#faq"),
    ...page.products,
  ]);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="theme-color" content="#faf8f4">
<meta name="geo.region" content="AE-DU">
<meta name="geo.placename" content="Dubai">
<meta property="og:site_name" content="${esc(BUSINESS.name)}">
<meta property="og:locale" content="en_AE">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:image" content="${abs("assets/img/og-image.jpg")}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Hello Maya Events blush flower wall with a styled table and Chiavari chairs">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${abs("assets/img/og-image.jpg")}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" as="image" href="${page.image.webp}" type="image/webp" fetchpriority="high">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONT_HREF}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${FONT_HREF}"></noscript>
<link rel="stylesheet" href="/css/style.css">
${graph.html}
</head>
<body>
${header}
<main>
<section class="hero">
  <div class="hero__inner">
    <p class="hero__eyebrow">${esc(page.eyebrow)}</p>
    <h1>${esc(page.h1)}</h1>
    <p class="rate-line">${esc(page.rate)}</p>
    ${page.main}
    <p class="hero-rates"><a class="minimum-link" href="/#delivery">Rental minimums before delivery →</a><br>AED 350 in Damac Hills 2 · AED 500 elsewhere</p>
    <p class="field-help">${esc(BUSINESS.responseNote)} Availability is checked by our team.</p>
    <a class="continue contact-link" href="https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent("Hi Hello Maya! Could you check availability for " + page.h1 + "?")}" target="_blank" rel="noopener">Ask on WhatsApp</a>
  </div>
  <div class="hero__img">
    ${picture(page.image, false)}
  </div>
</section>
<section class="section">
  <p class="section__eyebrow">${esc(page.eyebrow)}</p>
  <h2 class="section__title">Sizes and prices</h2>
  ${page.body}
</section>
<section class="section section--tint" id="faq">
  <p class="section__eyebrow">Questions</p>
  <h2 class="section__title">Frequently asked questions</h2>
  <!-- guide -->
  <div class="faq">
    ${faqHtml(page.faqs)}
  </div>
</section>
</main>
${footer}
<script src="/js/nav.js" defer></script>
</body>
</html>
`;
}

/* ── robots.txt, sitemap.xml, llms.txt ── */
const AI_BOTS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot", "Applebot-Extended",
  "Bingbot", "DuckAssistBot", "meta-externalagent", "CCBot",
];
function robots() {
  const rules = ["Allow: /", "Disallow: /admin/", "Disallow: /api/"];
  return [
    "# Search engines and AI assistants are welcome to read and cite this site.",
    "User-agent: *",
    ...rules,
    "",
    ...AI_BOTS.flatMap(bot => [`User-agent: ${bot}`, ...rules, ""]),
    `Sitemap: ${abs("sitemap.xml")}`,
    "",
  ].join("\n");
}

function sitemap(pages) {
  const homeImages = INSTAGRAM_PHOTOS.map(p => p.src).filter((src, i, all) => all.indexOf(src) === i);
  const urls = [
    { loc: SITE, images: homeImages },
    ...pages.map(page => ({
      loc: abs(page.path),
      images: page.images.map(img => img.webp),
    })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(url => `  <url>
    <loc>${url.loc}</loc>
${url.images.map(src => `    <image:image><image:loc>${abs(src)}</image:loc></image:image>`).join("\n")}
  </url>`).join("\n")}
</urlset>
`;
}

function llms(pages) {
  const pkgLine = p => {
    const cloths = ((p.includes && p.includes["table-adult"]) || 0) + ((p.includes && p.includes["table-kids"]) || 0);
    const deposit = cloths
      ? ` Refundable table cloth deposit ${R.AED(cloths * TABLE_CLOTH.perCloth)} for ${cloths} ${cloths === 1 ? "table cloth" : "table cloths"}, separate from this price.`
      : "";
    return `- ${p.name}: ${R.AED(p.price)} per event. ${p.items.map(i => strip(i).replace(/\.$/, "")).join("; ")}.${deposit}`;
  };
  return `# ${BUSINESS.name}

> ${BUSINESS.name} rents flower wall backdrops, white Chiavari chairs, dressed tables and cake stand plinths for parties and events in Dubai, UAE, with setup and collection. Delivery charges depend on the area. Enquiries and bookings are by WhatsApp.

- Website: ${SITE}
- WhatsApp: ${BUSINESS.whatsappDisplay} (https://wa.me/${BUSINESS.whatsapp})
- Instagram: ${SAME_AS}
- Area served: Dubai, UAE. ${BUSINESS.deliveryRule}
- Rental time: ${BUSINESS.rentalNote}
- ${closure.MESSAGE} All dates and stock are subject to confirmation.

## Read-only public information

- Catalogue, terms and FAQs: ${SITE}catalogue.json
- OpenAPI description: ${SITE}.well-known/openapi.json
- Preliminary enquiries: ${SITE}#book (date and time optional). No live availability, quotes or reservations via API.

## Pages

${pages.map(page => `- ${page.h1}: ${abs(page.path)}`).join("\n")}

## Sizes

- Flower wall: ${SPACE.flowerWall}
- Adult table: ${SPACE.tableAdult}
- Children's table: ${SPACE.tableKids}
- Cake stand / cylinder plinth: ${SPACE.cakeStand}
- Adult chair: ${itemById("chair-adult").detail}
- Children's chair: ${itemById("chair-kids").detail}

## Flower walls

${ITEMS.filter(i => i.unit === "wall").map(i => `- ${i.name.replace("Flower Wall — ", "")}: ${R.AED(i.price)} on its own. ${BUSINESS.wallOffer} ${i.detail} ${i.spaceNote}`).join("\n")}

## Adult party collections (16 guests)

${livePackages().filter(p => !p.children && (p.includes["chair-adult"] || 0) > 0).map(pkgLine).join("\n")}

## Photo corner

${PACKAGES.filter(p => p.id === "pkg-photo").map(pkgLine).join("\n")}

## Children's collections

${livePackages().filter(p => p.children).map(pkgLine).join("\n")}

## Minimum order

${BUSINESS.minimumOrder}

## Delivery zones

${DELIVERY_ZONES.map(zone => `- ${zone.name}: AED ${zone.fee}. ${zone.covers} ${zone.communities.join("; ")}.`).join("\n")}
- ${BUSINESS.outsideDubai}

## Individual pieces

${ITEMS.filter(i => i.unit !== "wall").map(i => {
  const cloth = i.unit === "table"
    ? ` Refundable table cloth deposit of AED ${TABLE_CLOTH.perCloth}, separate from this price.`
    : "";
  return `- ${i.name}: ${R.AED(i.price)} per ${i.unit}.${cloth}${i.detail ? " " + i.detail : ""}${i.spaceNote ? " " + i.spaceNote : ""}`;
}).join("\n")}

## Table cloth deposit

${TABLE_CLOTH.terms}

## How booking works

1. Send an enquiry from the availability form (${SITE}#book). It opens WhatsApp.
2. ${CONFIRMATION.quotation} ${TABLE_CLOTH.acceptance} ${BUSINESS.responseNote}
3. ${CONFIRMATION.half} ${CONFIRMATION.full} ${TABLE_CLOTH.rule}
4. ${CONFIRMATION.held} ${CONFIRMATION.weekend}

## FAQ

${FAQ.map(f => `### ${f.q}\n\n${strip(f.a)}`).join("\n\n")}

## Rental terms

${POLICY.points.map(p => `- ${p.title}: ${p.body}`).join("\n")}
`;
}

function assertPage(html, page) {
  const h1s = html.match(/<h1[\s>]/g) || [];
  if (h1s.length !== 1) throw new Error(`${page.path} should have one H1, found ${h1s.length}`);
  const url = abs(page.path);
  if (!html.includes(`<link rel="canonical" href="${url}">`)) throw new Error("Bad canonical on " + page.path);
  if (!html.includes(`property="og:url" content="${url}"`)) throw new Error("Bad og:url on " + page.path);
  if (!html.includes(`<title>${esc(page.title)}</title>`)) throw new Error("Missing title on " + page.path);
  for (const link of PAGE_LINKS) {
    if (!html.includes(`href="${link.href}"`)) throw new Error(`${page.path} missing link ${link.href}`);
  }
  for (const faq of page.faqs) {
    if (!html.includes(esc(faq.q)) || !html.includes(esc(faq.a))) {
      throw new Error(`${page.path} FAQ is not visible: ${faq.q}`);
    }
  }
  assertJson(html, page.path, page.faqs);
  assertKidsLanguage(html, page.path);
  if (/Licensed/i.test(html)) throw new Error(page.path + " must not say Licensed");
  if (/\bVAT\b/.test(html)) throw new Error(page.path + " must not mention VAT");
  if (/\bNathan\b|\bAnne\b/.test(html)) throw new Error(page.path + " must not name staff");
  if (!html.includes("AED 50 per table cloth") && !html.includes(`AED ${TABLE_CLOTH.perCloth} per table cloth`) && !html.includes(`AED ${TABLE_CLOTH.perCloth} per cloth`)) {
    throw new Error(page.path + " missing table cloth deposit");
  }
  if (!html.includes(TABLE_CLOTH.acceptance)) throw new Error(page.path + " missing PDF quotation requirement");
}

function assertJson(html, label, faqs) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) throw new Error(label + " missing JSON-LD");
  for (const block of blocks) {
    if (/aggregateRating|"@type"\s*:\s*"Review"/.test(block[1])) {
      throw new Error(label + " must not include Review structured data");
    }
    const data = JSON.parse(block[1]);
    const graph = data["@graph"] || [data];
    const business = graph.find(node => node["@type"] === "Organization");
    if (label === SITE || label.startsWith("/")) {
      if (!business) throw new Error(label + " missing Organization");
      if (business.name !== BUSINESS.name) throw new Error("Bad business name");
      if (business.url !== SITE) throw new Error("Bad business url");
      if (business.telephone !== "+" + BUSINESS.whatsapp) throw new Error("Bad telephone");
      if (!JSON.stringify(business.areaServed).includes("Dubai")) throw new Error("areaServed must include Dubai");
      if (!business.sameAs.includes(SAME_AS)) throw new Error("Bad sameAs");
    }
    walkOffers(graph);
    const products = [];
    collectProducts(graph, products);
    if (!products.length) throw new Error(label + " missing Product");
    products.forEach(product => assertProductSnippet(product, label));
    if (faqs) {
      const faq = graph.find(node => node["@type"] === "FAQPage");
      if (!faq) throw new Error(label + " missing FAQPage");
      if (faq.mainEntity.length !== faqs.length) throw new Error(label + " FAQ count mismatch");
      faqs.forEach((item, index) => {
        if (faq.mainEntity[index].name !== item.q) throw new Error("FAQ question mismatch: " + item.q);
        if (faq.mainEntity[index].acceptedAnswer.text !== item.a) throw new Error("FAQ answer mismatch: " + item.q);
      });
    }
  }
}

function collectProducts(node, out) {
  if (!node || typeof node !== "object") return;
  if (node["@type"] === "Product") out.push(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(item => collectProducts(item, out));
    else if (value && typeof value === "object") collectProducts(value, out);
  }
}

function assertProductSnippet(product, where) {
  const name = product.name || "(unnamed)";
  if (!product.name || !product.description) throw new Error(`${where} ${name} needs name and description`);
  const images = Array.isArray(product.image) ? product.image : [product.image];
  if (!images.length || images.some(image => typeof image !== "string" || !image.startsWith("https://www.hellomayaevents.com/"))) {
    throw new Error(`${where} ${name} needs an absolute image URL`);
  }
  images.forEach(image => {
    const rel = image.replace("https://www.hellomayaevents.com/", "");
    if (!fs.existsSync(rel)) throw new Error(`${where} ${name} image is not a site file: ${rel}`);
  });
  if (!product.brand || product.brand.name !== BUSINESS.name) throw new Error(`${where} ${name} brand must be Hello Maya Events`);
  const offer = product.offers;
  if (!offer || offer["@type"] !== "Offer" || Array.isArray(offer)) throw new Error(`${where} ${name} offers must be one Offer object`);
  if (typeof offer.price !== "number" || !ALLOWED_PRICES.has(offer.price)) throw new Error(`${where} ${name} price is not a site price`);
  if (offer.priceCurrency !== "AED") throw new Error(`${where} ${name} priceCurrency`);
  if (typeof offer.url !== "string" || !offer.url.startsWith("https://www.hellomayaevents.com/")) throw new Error(`${where} ${name} offer url`);
  if (offer.itemCondition !== "https://schema.org/UsedCondition") throw new Error(`${where} ${name} itemCondition`);
  if (!offer.seller || offer.seller.name !== BUSINESS.name) throw new Error(`${where} ${name} seller`);
  assertRental(offer, where, name);
  if (product.review || product.aggregateRating || offer.review) throw new Error(`${where} ${name} must not invent a review`);
}

function assertRental(offer, where, name) {
  if (offer.availability || offer.priceValidUntil || offer.hasMerchantReturnPolicy ||
      offer.businessFunction !== "http://purl.org/goodrelations/v1#LeaseOut") {
    throw new Error(where + " misleading rental offer: " + name);
  }
}

function walkOffers(node) {
  if (!node || typeof node !== "object") return;
  if (node["@type"] === "Offer") {
    if (node.priceCurrency !== "AED") throw new Error("Offer is not AED");
    if (!ALLOWED_PRICES.has(node.price)) throw new Error("Offer price is not a site price: " + node.price);
    assertRental(node, "offer", node.itemOffered && node.itemOffered.name || node.price);
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(walkOffers);
    else if (value && typeof value === "object") walkOffers(value);
  }
}

function assertKidsLanguage(html, label) {
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  const hit = text.match(/(?:child(?:ren)?(?:'s)?|kids?)(?:[^<.]{0,80})cushioned|cushioned(?:[^<.]{0,80})(?:child(?:ren)?(?:'s)?|kids?)/i);
  if (hit) throw new Error(label + " calls children's chairs cushioned: " + hit[0]);
}

function assertHome(html) {
  if (!html.includes('<link rel="canonical" href="https://www.hellomayaevents.com/">')) {
    throw new Error("Homepage canonical is wrong");
  }
  if (!html.includes('<meta name="google-site-verification" content="c_GFryfM8bx7_b9fe0jbGrCc37t-oktB08i5UzRjyy4" />')) {
    throw new Error("Homepage verification tag is missing");
  }
  if (!html.includes('id="reviews"') || !html.includes('src="js/reviews.js"')) {
    throw new Error("Homepage reviews section is missing");
  }
  if (/aggregateRating|"@type"\s*:\s*"Review"|Licensed/i.test(html)) {
    throw new Error("Homepage must not add review schema or say Licensed");
  }
  if (/\bVAT\b/.test(html)) throw new Error("Homepage must not mention VAT");
  if (/\bNathan\b|\bAnne\b/.test(html)) throw new Error("Homepage must not name staff");
  if (!html.includes("21 November 2026")) throw new Error("Homepage missing cloth deposit effective date");
  if (!html.includes(TABLE_CLOTH.acceptance)) throw new Error("Homepage missing PDF quotation requirement");
  if (!html.includes("AED 50 per table cloth")) throw new Error("Homepage missing table cloth deposit");
  for (const href of ["/flower-walls/", "/chiavari-chairs/", "/tables/", "/cake-stands/", "/kids-party-rentals/"]) {
    if (!html.includes(`href="${href}"`)) throw new Error("Homepage missing link " + href);
  }
  if (!html.includes("AED 50 each")) throw new Error("Homepage missing cake stand price");
  if (!html.includes("Cake stand plinths")) throw new Error("Homepage missing cake stand listing");
  assertJson(html, SITE, null);
  assertKidsLanguage(html, "home");
  const homeFaq = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const faq = homeFaq["@graph"].find(node => node["@type"] === "FAQPage");
  if (!faq || faq.mainEntity.length !== FAQ.length) throw new Error("Homepage FAQPage does not match FAQ");
  FAQ.forEach((item, index) => {
    if (faq.mainEntity[index].name !== item.q) throw new Error("Homepage FAQ mismatch");
    if (faq.mainEntity[index].acceptedAnswer.text !== strip(item.a)) throw new Error("Homepage FAQ answer mismatch");
  });
}

/* ── build ── */
fs.rmSync(OUT, { recursive: true, force: true });
deliveryTerms();
for (const rel of COPY) {
  if (!fs.existsSync(rel)) throw new Error(`Missing file: ${rel}`);
  fs.cpSync(rel, path.join(OUT, rel), { recursive: true });
}
// Refresh cached scripts and styles together when a public asset changes.
function versionAssets(source) {
  const home = source.includes('id="bookingForm"');
  const book = home ? "#book" : "/#book";
  const topics = home ? ["Current offer", "Kids", "Delivery", "Date undecided", "Cloth deposit"] : ["Delivery", "Date undecided"];
  source = source.replace("</head>", `<link rel="service-desc" href="/.well-known/openapi.json" type="application/json">
<link rel="alternate" href="/catalogue.json" type="application/json" title="Public rental catalogue">
${home ? "" : '<script src="/js/closure.js" defer></script>'}
<script src="/js/guide.js" defer></script>
</head>`).replace("<!-- guide -->", `<details id="guide" hidden>
    <summary>Quick answers · search these FAQs</summary>
    <form autocomplete="off">
      <label>Ask about rentals<input type="search" maxlength="120" placeholder="Try a topic or question"></label>
      <button class="btn btn--solid" type="submit">Find answer</button>
    </form>
    ${topics.map(topic => `<button data-topic type="button">${topic}</button>`).join(" ")}
    <p role="status"></p>
    <p>Search stays on this page. For a quotation, <a href="${book}">enquire via WhatsApp</a>.</p>
  </details>`);

  return source.replace(/(src|href)="(\/?(?:js|css)\/[\w-]+\.(?:js|css))"/g, (_, attr, url) => {
    const file = fs.readFileSync(url.replace(/^\//, ""));
    const rev = require("node:crypto").createHash("sha256").update(file).digest("hex").slice(0, 12);
    return `${attr}="${url}?v=${rev}"`;
  });
}

let html = fs.readFileSync("index.html", "utf8");
html = prerender(html);
if (!html.includes("<!-- structured-data -->")) throw new Error("structured-data marker missing from index.html");
html = html.replace("<!-- structured-data -->", structuredData());
assertHome(html);
fs.writeFileSync(path.join(OUT, "index.html"), versionAssets(html));

const pages = rentalPages();
for (const page of pages) {
  if (!["flower-walls", "cake-stands"].includes(page.slug)) page.faqs.push(FAQ.find(f => f.a.startsWith(BUSINESS.wallOffer)));
  page.faqs.push(FAQ.find(f => f.q.includes("date or time undecided")));
  page.faqs.push(FAQ.find(f => f.a === CONFIRMATION.cancel));
  if (page.slug === "tables") page.faqs.push(FAQ.find(f => f.q.includes("deliver across")));
}
const titles = new Set([html.match(/<title>([^<]*)<\/title>/)[1]]);
for (const page of pages) {
  if (titles.has(page.title)) throw new Error("Duplicate title: " + page.title);
  titles.add(page.title);
  const pageHtml = pageDocument(page, html);
  assertPage(pageHtml, page);
  fs.mkdirSync(path.join(OUT, page.slug), { recursive: true });
  fs.writeFileSync(path.join(OUT, page.slug, "index.html"), versionAssets(pageHtml));
}

const robotsTxt = robots();
const sitemapXml = sitemap(pages);
if (!robotsTxt.includes("User-agent: *\nAllow: /")) throw new Error("robots.txt must allow all");
if (!robotsTxt.includes("Sitemap: https://www.hellomayaevents.com/sitemap.xml")) {
  throw new Error("robots.txt sitemap URL is wrong");
}
for (const loc of [SITE, ...pages.map(page => abs(page.path))]) {
  if (!sitemapXml.includes(`<loc>${loc}</loc>`)) throw new Error("sitemap missing " + loc);
}
fs.writeFileSync(path.join(OUT, "robots.txt"), robotsTxt);
fs.writeFileSync(path.join(OUT, "sitemap.xml"), sitemapXml);
const llmsTxt = llms(pages);
if (/14 January 2027|10 January 2027|schema.org\/InStock/.test(html + llmsTxt)) {
  throw new Error("Stale dates or unverified availability");
}
if (!robotsTxt.includes("User-agent: OAI-SearchBot\nAllow: /")) throw new Error("Search access missing");
if (!llmsTxt.includes(TABLE_CLOTH.terms)) throw new Error("llms.txt missing table cloth deposit");
if (!llmsTxt.includes(TABLE_CLOTH.acceptance)) throw new Error("llms.txt missing PDF quotation requirement");
fs.writeFileSync(path.join(OUT, "llms.txt"), llmsTxt);
console.log("Built to", OUT);
console.log(pages.map(page => abs(page.path)).join("\n"));

// Public projection only. Never serialize raw inventory, booking or contact objects.
const catalogue = {
  currency: "AED",
  enquiry: SITE + "#book",
  earliestNewEventDate: closure.FIRST,
  response: BUSINESS.responseNote,
  conditions: [BUSINESS.rentalNote, BUSINESS.minimumOrder, BUSINESS.outsideDubai,
    CONFIRMATION.weekend, CONFIRMATION.held, TABLE_CLOTH.terms],
  flowerWallOffer: BUSINESS.wallOffer,
  refundablePerSuppliedCloth: TABLE_CLOTH.perCloth,
  adultPlaceSetting: TABLEWARE_PER_GUEST,
  items: ITEMS.map(({ name, unit, price, addonPrice }) => ({ name, unit, price, addonPrice })),
  packages: livePackages().map(({ name, price, items }) => ({ name, price, contents: items.map(strip) })),
  delivery: DELIVERY_ZONES.map(({ id, name, fee, minimum }) => ({
    zone: id === "local" ? "Damac Hills 2" : name, fee, minimumRental: minimum
  })),
  faq: FAQ.map(({q, a}) => ({ question: q, answer: strip(a) })),
};
const money = { type: "integer", minimum: 0, description: "AED" };
const string = { type: "string" };
const list = items => ({ type: "array", items });
const record = properties => ({ type: "object", properties });
const schema = record({
  currency: string, enquiry: { type: "string", format: "uri" },
  earliestNewEventDate: { type: "string", format: "date" }, response: string,
  conditions: list(string), flowerWallOffer: string, refundablePerSuppliedCloth: money,
  adultPlaceSetting: money,
  items: list(record({ name: string, unit: string, price: money, addonPrice: money })),
  packages: list(record({ name: string, price: money, contents: list(string) })),
  delivery: list(record({ zone: string, fee: money, minimumRental: money })),
  faq: list(record({ question: string, answer: string })),
});
const spec = {
  openapi: "3.1.0",
  info: { title: BUSINESS.name + " public rentals", version: "1.0.0",
    description: "Read-only Dubai rental estimates. No live availability. Direct people to the enquiry URL for a team check." },
  servers: [{ url: SITE.slice(0, -1) }],
  paths: { "/catalogue.json": { get: {
    operationId: "getRentalCatalogue",
    summary: "Read public prices, conditions and FAQs",
    responses: { "200": { description: "Public catalogue", content: { "application/json": { schema } } } },
  } } },
};
fs.mkdirSync(path.join(OUT, ".well-known"), { recursive: true });
fs.writeFileSync(path.join(OUT, ".well-known/openapi.json"), JSON.stringify(spec));
fs.writeFileSync(path.join(OUT, "catalogue.json"), JSON.stringify(catalogue));
