/* ─────────────────────────────────────────────────────────────
   Hello Maya Events — catalogue, delivery rule, and site policy
   Edit prices, wording, children's packages, dimensions,
   and rental terms here. The site reads this file.
   ───────────────────────────────────────────────────────────── */

const BUSINESS = {
  name: "Hello Maya Events",
  whatsapp: "971585256044",           // international format, no +
  whatsappDisplay: "+971 58 525 6044",
  instagram: "hellomaya_dxb",
  /* One sentence, used everywhere a price is shown. Do not paraphrase
     on the page — the site copies this string into every delivery line. */
  deliveryRule: "Delivery is free in Damac Hills 2, AED 150 for nearby communities, AED 250 for central Dubai, and AED 250 for the far side of Dubai. That fee covers one delivery and one collection.",
  /* Short form for price cards. Must say the same thing as deliveryRule. */
  deliveryShort: "Delivery is free in Damac Hills 2, AED 150 for nearby communities, AED 250 for central Dubai, and AED 250 for the far side of Dubai. That fee covers one delivery and one collection.",
  minimumOrder: "There is a minimum order of AED 350 for delivery in Damac Hills 2, and AED 500 for delivery elsewhere in Dubai. That minimum is the rental total before delivery.",
  wallOffer: "Our ongoing flower wall offer is AED 395 per wall with a seating package or even one separately selected adult or children’s chair or table. Standalone walls are AED 675 each. The included Photo Corner table does not qualify by itself. Up to two walls, one Blush Pink and one White Rose Garden, subject to availability.",
  outsideDubai: "Dubai delivery only. No self-pickup. We confirm the delivery zone from your community.",
  site: "https://www.hellomayaevents.com/",
  area: ["Dubai", "Damac Hills 2"],
  rentalNote: "Up to 8 hours of rental, starting once setup is complete.",
  responseNote: "We usually reply within one business day, between 10:00 and 18:00 Gulf Standard Time. A message outside those hours is answered the next working day.",
};

/* Four Dubai zones. Fee covers one delivery and one collection.
   minimum is the rental total before that fee. */
const DELIVERY_ZONES = [
  {
    id: "local",
    name: "Local",
    fee: 0,
    minimum: 350,
    covers: "Damac Hills 2 only, all clusters including Zinnia.",
    communities: ["Damac Hills 2 (all clusters, including Zinnia)"],
  },
  {
    id: "nearby",
    name: "Nearby",
    fee: 150,
    minimum: 500,
    covers: "Inland communities on the Damac Hills 2, Dubailand, Al Qudra and Ranches side of town.",
    communities: [
      "Academic City",
      "Akoya and Akoya Oxygen",
      "Al Barari",
      "Al Warsan",
      "Arabian Ranches 1, 2 and 3 (including Mira, Reem and the other Ranches villages)",
      "Damac Hills (the original community, including Sidra)",
      "Dubai Hills Estate",
      "Dubai Science Park",
      "Dubai Silicon Oasis",
      "Dubai Sports City",
      "Dubai Studio City",
      "Dubailand (including Falcon City of Wonders, Living Legends, Wadi Al Safa and Layan)",
      "Emirates Hills, The Springs, The Meadows and The Lakes",
      "International City",
      "Jumeirah Golf Estates",
      "Liwan",
      "Meydan",
      "Motor City",
      "Mudon",
      "Nad Al Sheba",
      "Remraam",
      "Serena",
      "The Sustainable City",
      "The Villa",
      "Tilal Al Ghaf",
      "Town Square",
      "Victory Heights",
      "Villanova",
    ],
  },
  {
    id: "central",
    name: "Central Dubai",
    fee: 250,
    minimum: 500,
    covers: "The Sheikh Zayed Road, Jumeirah, Downtown and Marina corridor.",
    communities: [
      "Al Barsha (including Al Barsha South and the Mall of the Emirates area)",
      "Al Jaddaf",
      "Al Khail Gate",
      "Al Quoz (including Al Quoz Industrial)",
      "Al Safa, Al Wasl, City Walk and Umm Suqeim",
      "Al Sufouh, Dubai Media City, Dubai Internet City and Knowledge Park",
      "Bluewaters Island",
      "Business Bay",
      "DIFC",
      "Downtown Dubai",
      "Dubai Creek Harbour",
      "Dubai Design District (d3)",
      "Dubai Harbour",
      "Dubai Healthcare City",
      "Dubai Marina",
      "Dubai World Trade Centre and the Trade Centre area",
      "JBR",
      "Jumeirah 1, 2 and 3",
      "Jumeirah Lakes Towers (JLT)",
      "Jumeirah Village Circle (JVC)",
      "Jumeirah Village Triangle (JVT)",
      "Za'abeel",
    ],
  },
  {
    id: "far",
    name: "Far side",
    fee: 250,
    minimum: 500,
    covers: "Old Dubai and the north, Palm Jumeirah, and the Jebel Ali and Dubai South side.",
    communities: [
      "Al Awir",
      "Al Furjan",
      "Al Khawaneej",
      "Al Mamzar",
      "Al Mizhar",
      "Al Nahda (Dubai)",
      "Al Qusais",
      "Al Rashidiya",
      "Al Warqa",
      "Bur Dubai (including Al Karama, Oud Metha and Al Raffa)",
      "Deira (including Al Rigga, Naif and Al Murar)",
      "Discovery Gardens, The Gardens and the Ibn Battuta area",
      "Dubai Festival City",
      "Dubai Investment Park (DIP)",
      "Dubai South and Expo City",
      "Hor Al Anz",
      "Jebel Ali (including Jebel Ali Village and Jebel Ali Industrial)",
      "Mirdif",
      "Muhaisnah",
      "Palm Jumeirah",
    ],
  },
];
BUSINESS.zones = DELIVERY_ZONES;

function livePackages() {
  return PACKAGES.filter(p => !p.paused);
}

/* Instagram carousel.
   To show LIVE embedded Instagram posts: open a post on instagram.com,
   copy its address (looks like https://www.instagram.com/p/ABC123xyz/)
   and paste it into INSTAGRAM_POSTS below. With one or more links there,
   the carousel switches from local photos to real Instagram embeds.
   Example:
     const INSTAGRAM_POSTS = [
       "https://www.instagram.com/p/ABC123xyz/",
       "https://www.instagram.com/p/DEF456uvw/",
     ]; */
const INSTAGRAM_POSTS = [];

/* Fallback tiles (used while INSTAGRAM_POSTS is empty) */
const INSTAGRAM_PHOTOS = [
  { src: "assets/img/setup-flowerwall-table.webp", alt: "Blush flower wall behind a styled table with white Chiavari chairs", width: 372, height: 505 },
  { src: "assets/img/wall-blush.webp", alt: "Blush Pink flower wall rental in Dubai", width: 372, height: 420 },
  { src: "assets/img/setup-blue-runner.webp", alt: "Long table with a blue runner and white Chiavari chairs", width: 380, height: 570 },
  { src: "assets/img/setup-kids-pink.webp", alt: "Pink children's party table with kids' Chiavari chairs", width: 372, height: 488 },
  { src: "assets/img/wall-whiterose.webp", alt: "White Rose Garden flower wall backdrop", width: 384, height: 420 },
  { src: "assets/img/setup-kids-safari.webp", alt: "Safari-themed children's party table setup", width: 380, height: 488 },
];

/* Space notes shown to customers. Sizes are measured in centimetres. */
const SPACE = {
  flowerWall: "Each wall is 240 cm wide and 240 cm high. It is freestanding and needs clear, level floor space.",
  tableAdult: "Adult rectangle table with a white cover, 180 x 75 cm and 75 cm high. The 16-chair collections use two.",
  tableKids: "Children's rectangle table with a cover, 122 x 60 cm, with height adjustable to 50, 60 or 70 cm.",
  cakeStand: "Heights are 40 cm, 60 cm, 80 cm and 100 cm. Each plinth is 40 cm diameter.",
};

/* Individual à-la-carte items.
   Flower wall price stays AED 675. Chair and table unit prices stay as they
   are; children's packages below are the sum of these rates. */
const ITEMS = [
  {
    id: "wall-blush",
    name: "Flower Wall — Blush Pink",
    price: 675,
    addonPrice: 395,
    unit: "wall",
    max: 1,
    vizKey: "wallBlush",
    spaceNote: SPACE.flowerWall,
    detail: "Dusty rose and mauve blooms. One Blush Pink wall is in our collection.",
  },
  {
    id: "wall-white",
    name: "Flower Wall — White Rose Garden",
    price: 675,
    addonPrice: 395,
    unit: "wall",
    max: 1,
    vizKey: "wallWhite",
    spaceNote: SPACE.flowerWall,
    detail: "Ivory roses with soft pink and greenery. One White Rose Garden wall is in our collection.",
  },
  {
    id: "table-adult",
    owned: 3,
    name: "Rectangle table + white cover",
    price: 75,
    unit: "table",
    max: 1000,
    vizKey: "table",
    spaceNote: SPACE.tableAdult,
  },
  {
    id: "chair-adult",
    owned: 25,
    name: "White Chiavari chair (adult)",
    price: 15,
    unit: "chair",
    max: 1000,
    vizKey: "chair",
    detail: "Classic white Chiavari with a cushioned seat.",
  },
  {
    id: "table-kids",
    owned: 3,
    name: "Kids' table + cover",
    price: 55,
    unit: "table",
    max: 1000,
    vizKey: "kidsTable",
    spaceNote: SPACE.tableKids,
  },
  {
    id: "chair-kids",
    owned: 20,
    name: "Kids' Chiavari chair",
    price: 10,
    unit: "chair",
    max: 1000,
    vizKey: "kidsChair",
    detail: "Child-sized white Chiavari chair, without a seat cushion.",
  },
  {
    id: "cake-stand",
    owned: 4,
    name: "Cake stand / cylinder plinth",
    price: 50,
    unit: "plinth",
    max: 1000,
    vizKey: "cakeStand",
    spaceNote: SPACE.cakeStand,
    detail: "White pleated cylinder plinth with a clear round top, for cakes, desserts and displays. Not included in any collection. Tell us the heights you need.",
  },
];

function priceFromIncludes(includes) {
  return Object.entries(includes).reduce((sum, [id, qty]) => {
    const item = ITEMS.find(i => i.id === id);
    if (!item) throw new Error("Unknown item in package: " + id);
    return sum + item.price * qty;
  }, 0);
}

const LITTLE_GATHERING_INCLUDES = { "table-kids": 1, "chair-kids": 4 };
const LITTLE_CELEBRATION_INCLUDES = { "table-kids": 2, "chair-kids": 8 };

/* Shared furniture inside every adult collection. Décor and tableware are
   described in the card copy; they are not separate catalogue items. */
const ADULT_FURNITURE = { "chair-adult": 16, "table-adult": 2 };

/* Age range not yet set. Once known, state it here (e.g. "ages 2 to 8"). */
const KIDS_AGE_NOTE = "Child-sized Chiavari chairs and a lower table. Tell us the children's ages when you enquire and we'll confirm the fit before you pay a deposit.";

const TABLE_DECOR = "Table décor for both tables: runners, florals and finishing touches, curated to your palette and theme.";
const TABLE_DECOR_NOTE = "Décor is the runners, florals and finishing touches from our styling service. It is not a separate product list. Share a palette or theme (for example blush or ivory) and we confirm what we can match on the quote.";
const PLACE_SETTINGS = "Dinner and dessert plates, cutlery, wine cups, and napkins with rings, set for this collection's 16 chairs.";
const PLACE_SETTINGS_NOTE = "Place settings follow the 16 chairs already in the collection. Need more covers, or a different mix? Ask in the enquiry and we will quote them. Materials are the plates, cutlery, cups and ringed napkins we already style with — exact pieces are confirmed on the quote.";
const WALL_LINE = "One flower wall, Blush Pink or White Rose Garden";
const WALL_PACKAGE_NOTE = "The wall included here is one backdrop, in the colour you choose. A second wall is not included. If the other colour is available, it costs AED 675, or AED 395 if you add adult or children’s chairs or tables.";
const TABLEWARE_PER_GUEST = 25;
const TABLEWARE_NOTE = "Tableware is AED 25 a guest for the 16 chairs in this collection.";

/* How a date is confirmed. A wall on its own stays AED 675.
   addonPrice applies when the order includes chairs or loose tables. */
const CONFIRMATION = {
  quotation: "Once the details are agreed, we check availability and send a PDF quotation with delivery and any extras.",
  half: "Pay 50% of rental plus delivery when their combined total exceeds AED 500 and the event is more than 7 days away. The balance is due on or before delivery.",
  full: "Otherwise pay rental and delivery in full. Add the full refundable cloth deposit for any cloths we supply.",
  weekend: "An enquiry or quotation does not hold a date.",
  held: "The team must verify stock, the date and payment before confirming your booking.",
  cancel: "Cancel 7 or more days before the event and the confirmation payment is refunded in full. Cancel within 7 days and 50% of the confirmed quote is retained (if you paid in full, the other 50% is refunded). Cancel within 48 hours of the event, or on the day, and the full confirmed quote is payable if we cannot rebook the same pieces.",
};

/* Refundable table cloth deposit, effective 21 November 2026.
   One cloth per adult or children's table. It stays out of the rental total. */
const TABLE_CLOTH = {
  perCloth: 50,
  effective: "21 November 2026",
  summary: "From 21 November 2026, a refundable deposit of AED 50 per table cloth applies only when we supply the linen, including kids' table covers. The deposit does not apply to cake stand plinths.",
  separate: "It is shown separately from the rental total, paid with the confirmation payment, and refunded in full when the table cloths come back undamaged.",
  acceptance: "Orders are accepted only against a PDF quotation and, when we supply table cloths, the refundable deposit.",
};
TABLE_CLOTH.rule = `${TABLE_CLOTH.summary} ${TABLE_CLOTH.separate}`;
TABLE_CLOTH.public = `${TABLE_CLOTH.rule} ${TABLE_CLOTH.acceptance}`;
TABLE_CLOTH.terms = `${TABLE_CLOTH.public} The deposit is separate from the confirmed quote. If a cloth is damaged or missing, it is not refunded in full, and the damage terms apply.`;

const PACKAGES = [
  {
    id: "pkg1",
    name: "The Essentials",
    wallAddon: true,
    price: 349,
    includes: { ...ADULT_FURNITURE },
    summary: "16 adult chairs · 2 covered tables",
    items: [
      "16 × white Chiavari chairs with cushioned seats",
      "2 × adult rectangle tables with crisp white covers",
    ],
  },
  {
    id: "pkg2",
    name: "The Styled",
    wallAddon: true,
    price: 449,
    includes: { ...ADULT_FURNITURE },
    summary: "Essentials, plus table décor for both tables",
    items: [
      "16 × white Chiavari chairs with cushioned seats",
      "2 × adult rectangle tables with crisp white covers",
      TABLE_DECOR,
    ],
    notes: [TABLE_DECOR_NOTE],
  },
  {
    id: "pkg3",
    name: "The Signature",
    wallAddon: true,
    price: 849,
    tag: "Most requested",
    featured: true,
    includes: { ...ADULT_FURNITURE },
    summary: "Styled, plus plates, cutlery, wine cups and napkins",
    items: [
      "16 × white Chiavari chairs with cushioned seats",
      "2 × adult rectangle tables with crisp white covers",
      TABLE_DECOR,
      PLACE_SETTINGS,
    ],
    notes: [TABLE_DECOR_NOTE, PLACE_SETTINGS_NOTE, TABLEWARE_NOTE],
  },
  {
    id: "pkg-photo",
    name: "The Photo Corner",
    price: 749,
    includes: { "table-adult": 1, "flower-wall": 1 },
    summary: "one flower wall and one covered cake or photo table",
    items: [
      WALL_LINE,
      "One covered cake or photo table",
      "No chairs, décor or place settings",
    ],
    notes: [WALL_PACKAGE_NOTE],
  },
  {
    id: "pkg-essentials-wall",
    name: "Essentials with Wall",
    paused: true,
    includes: { ...ADULT_FURNITURE, "flower-wall": 1 },
    summary: "Essentials plus one flower wall",
    items: [
      "16 × white Chiavari chairs with cushioned seats",
      "2 × adult rectangle tables with crisp white covers",
      WALL_LINE,
    ],
    notes: [WALL_PACKAGE_NOTE],
  },
  {
    id: "pkg-styled-wall",
    name: "Styled with Wall",
    paused: true,
    includes: { ...ADULT_FURNITURE, "flower-wall": 1 },
    summary: "Styled plus one flower wall",
    items: [
      "16 × white Chiavari chairs with cushioned seats",
      "2 × adult rectangle tables with crisp white covers",
      TABLE_DECOR,
      WALL_LINE,
    ],
    notes: [WALL_PACKAGE_NOTE, TABLE_DECOR_NOTE],
  },
  {
    id: "pkg4",
    name: "The Grand",
    paused: true,
    tag: "With flower wall",
    includes: { ...ADULT_FURNITURE, "flower-wall": 1 },
    summary: "Signature, plus one flower wall (you choose the colour)",
    items: [
      "16 × white Chiavari chairs with cushioned seats",
      "2 × adult rectangle tables with crisp white covers",
      TABLE_DECOR,
      PLACE_SETTINGS,
      "One flower wall — Blush Pink or White Rose Garden",
    ],
    notes: [
      WALL_PACKAGE_NOTE,
      TABLE_DECOR_NOTE,
      PLACE_SETTINGS_NOTE,
    ],
  },
  {
    id: "pkg-kids-4",
    name: "Little Gathering",
    children: true,
    wallAddon: true,
    tag: "Children",
    price: priceFromIncludes(LITTLE_GATHERING_INCLUDES),
    includes: { ...LITTLE_GATHERING_INCLUDES },
    seats: 4,
    ageNote: KIDS_AGE_NOTE,
    summary: "1 children's table · 4 children's chairs · seats 4",
    items: [
      "1 × children's table with cover",
      "4 × children's Chiavari chairs (no seat cushion)",
      "Seats 4 children",
    ],
    notes: [KIDS_AGE_NOTE],
  },
  {
    id: "pkg-kids-8",
    name: "Little Celebration",
    children: true,
    wallAddon: true,
    tag: "Children",
    price: priceFromIncludes(LITTLE_CELEBRATION_INCLUDES),
    includes: { ...LITTLE_CELEBRATION_INCLUDES },
    seats: 8,
    ageNote: KIDS_AGE_NOTE,
    summary: "2 children's tables · 8 children's chairs · seats 8",
    items: [
      "2 × children's tables with covers",
      "8 × children's Chiavari chairs (no seat cushion)",
      "Seats 8 children",
    ],
    notes: [KIDS_AGE_NOTE],
  },
  {
    id: "pkg-kids-backdrop",
    name: "Little Backdrop",
    children: true,
    paused: true,
    tag: "Children",
    includes: { ...LITTLE_CELEBRATION_INCLUDES, "flower-wall": 1 },
    seats: 8,
    ageNote: KIDS_AGE_NOTE,
    summary: "Little Celebration plus one flower wall",
    items: [
      "2 × children's tables with covers",
      "8 × children's Chiavari chairs (no seat cushion)",
      "Seats 8 children",
      WALL_LINE,
    ],
    notes: [WALL_PACKAGE_NOTE, KIDS_AGE_NOTE],
  },
];

/* Rental terms. Working defaults for a small Dubai rental,
   not legal advice — have them checked before relying on them.
   Shown before an enquiry is sent. */
const POLICY = {
  heading: "Rental terms",
  points: [
    {
      title: "How a date is held",
      body: `Checking availability is an enquiry. It does not reserve the date. ${CONFIRMATION.quotation} ${CONFIRMATION.held} ${CONFIRMATION.weekend}`,
    },
    {
      title: "Confirmation payment",
      body: `${CONFIRMATION.half} ${CONFIRMATION.full} The confirmation payment includes any applicable table cloth deposit.`,
    },
    {
      title: "Table cloth deposit",
      body: TABLE_CLOTH.terms,
    },
    {
      title: "Cancellation",
      body: CONFIRMATION.cancel,
    },
    {
      title: "Rescheduling",
      body: "You may move the event once, with at least 7 days' notice, at no extra charge, if we have the date free. A change with less notice is treated as a cancellation, and the new date is a new booking.",
    },
    {
      title: "Damage and loss",
      body: "Pieces arrive clean and in good condition. Ordinary use is included. Breakages, stains we cannot remove, or anything missing at collection are charged at replacement cost, which we confirm with you. Please point out damage when we collect.",
    },
    {
      title: "Delivery, rental time and collection",
      body: BUSINESS.deliveryRule + " " + BUSINESS.minimumOrder + " " + BUSINESS.outsideDubai + " " + BUSINESS.rentalNote + " We agree the collection time when the booking is confirmed.",
    },
    {
      title: "Prices",
      body: `The estimate in the enquiry form is not the final invoice. ${TABLE_CLOTH.acceptance}`,
    },
  ],
};

/* Frequently asked questions. Shown on the page and published as
   FAQPage structured data for Google and AI answer engines, so answers
   must stay true. Prices are read from ITEMS and PACKAGES above. */
const FAQ = (() => {
  const aed = n => "AED " + n.toLocaleString("en-US");
  const price = id => ITEMS.find(i => i.id === id).price;
  const pkg = id => PACKAGES.find(p => p.id === id);
  const adult = livePackages().filter(p => !p.children);
  const kids = livePackages().filter(p => p.children);
  const listJoin = parts => {
    if (parts.length < 2) return parts.join("");
    if (parts.length === 2) return parts.join(" and ");
    return parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1];
  };
  const wallAddon = ITEMS.find(i => i.id === "wall-blush").addonPrice;
  return [
    {
      q: "Can I enquire with a date or time undecided, and when will you reply?",
      a: "Yes. Leave the date or time blank or share a month, time preference or guest range. With dates or times undecided, this is a preliminary enquiry only. We check availability personally. " + CONFIRMATION.weekend + " " + BUSINESS.responseNote,
    },
    {
      q: "What is the current flower wall offer?",
      a: BUSINESS.wallOffer + " " + BUSINESS.minimumOrder,
    },
    {
      q: "How much does it cost to rent a flower wall in Dubai?",
      a: `Our flower walls are ${aed(price("wall-blush"))} each on their own, with setup included. We have two: Blush Pink and White Rose Garden. ${BUSINESS.wallOffer} The Photo Corner (${aed(pkg("pkg-photo").price)}) is one wall and one covered table.`,
    },
    {
      q: "How much is Chiavari chair and table rental?",
      a: `Adult white Chiavari chairs with a cushioned seat are ${aed(price("chair-adult"))} each. Children's Chiavari chairs are ${aed(price("chair-kids"))} each and have no cushion. Adult rectangle tables with a white cover are ${aed(price("table-adult"))} each. Children's tables are ${aed(price("table-kids"))} each. A refundable deposit of AED ${TABLE_CLOTH.perCloth} per table cloth, including kids' table covers, is charged separately from the rental price.`,
    },
    {
      q: "How much is a cake stand or cylinder plinth?",
      a: `Cake stand cylinder plinths are ${aed(price("cake-stand"))} each. They are white pleated cylinders with clear round tops, for cakes, desserts and displays. Heights are 40 cm, 60 cm, 80 cm and 100 cm, and each is 40 cm diameter. They are not included in any collection. You can add them to a collection or book them on their own, subject to the minimum rental of AED 350 in Damac Hills 2 and AED 500 elsewhere, before delivery. The table cloth deposit does not apply to cake stand plinths.`,
    },
    {
      q: "Is there a deposit on the table cloth?",
      a: TABLE_CLOTH.terms,
    },
    {
      q: "Can I request extra furniture or tableware?",
      a: "Yes. Extra adult place settings are AED 25 each. Tell us how many you need. We check bookings, returns and condition before confirming stock. Larger requests may need sourcing and a revised price.",
    },
    {
      q: "What party packages do you offer?",
      a: adult.map(p => `${p.name} (${aed(p.price)}): ${p.summary}.`).join(" ") + " " +
         kids.map(p => `${p.name} (${aed(p.price)}): ${p.summary}.`).join(" "),
    },
    {
      q: "Do you deliver across Dubai?",
      a: BUSINESS.deliveryRule + " " + BUSINESS.minimumOrder + " " + BUSINESS.outsideDubai,
    },
    {
      q: "Is setup included, and how long can I keep the rentals?",
      a: "Yes. We deliver, set up and install everything, then dismantle and collect at the end. " + BUSINESS.rentalNote + " Need longer? Choose \"More than 8 hours\" in the form and we'll quote it.",
    },
    {
      q: "How do I book and hold a date?",
      a: `Send an enquiry through the availability form on this page. It opens WhatsApp with your selection. ${CONFIRMATION.quotation} ${TABLE_CLOTH.public} ${CONFIRMATION.half} ${CONFIRMATION.full} ${CONFIRMATION.weekend} ${CONFIRMATION.held}`,
    },
    {
      q: "Do you rent for children's parties?",
      a: `Yes. We have child-sized Chiavari chairs and lower tables. ${listJoin(kids.map(p => `${p.name} seats ${p.seats} for ${aed(p.price)}`))}. Tell us the children's ages and we'll confirm the fit. Kids' table covers are included in the refundable table cloth deposit of AED ${TABLE_CLOTH.perCloth} per cloth, charged separately.`,
    },
    {
      q: "Can I see how the setup will look before I book?",
      a: "Yes. Upload a photo of your garden, majlis or venue to the event visualizer on this page and drag our flower walls, tables, chairs and cake stand plinths into it. You can save the image or send the pieces straight to the enquiry form.",
    },
    {
      q: "What is your cancellation policy?",
      a: POLICY.points.find(p => p.title === "Cancellation").body,
    },
  ];
})();

/* Visualizer sticker definitions.
   width = default width as a fraction of canvas width. */
const VIZ_STICKERS = [
  { key: "wallBlush", label: "Blush Pink wall", src: "assets/stickers/wall-blush.webp", thumb: "assets/stickers/wall-blush-thumb.webp", thumbWidth: 160, thumbHeight: 184, width: 0.42, itemId: "wall-blush" },
  { key: "wallWhite", label: "White Rose wall", src: "assets/stickers/wall-whiterose.webp", thumb: "assets/stickers/wall-whiterose-thumb.webp", thumbWidth: 160, thumbHeight: 175, width: 0.42, itemId: "wall-white" },
  { key: "table",     label: "Table",           src: "assets/stickers/table.svg", thumb: "assets/stickers/table.svg", thumbWidth: 340, thumbHeight: 210, width: 0.30, itemId: "table-adult" },
  { key: "chair",     label: "Chiavari chair",  src: "assets/stickers/chair.svg", thumb: "assets/stickers/chair.svg", thumbWidth: 120, thumbHeight: 210, width: 0.10, itemId: "chair-adult" },
  { key: "kidsTable", label: "Kids' table",     src: "assets/stickers/table.svg", thumb: "assets/stickers/table.svg", thumbWidth: 340, thumbHeight: 210, width: 0.22, itemId: "table-kids" },
  { key: "kidsChair", label: "Kids' chair",     src: "assets/stickers/chair.svg", thumb: "assets/stickers/chair.svg", thumbWidth: 120, thumbHeight: 210, width: 0.075, itemId: "chair-kids" },
  { key: "cakeStand", label: "Cake stand",      src: "assets/stickers/cake-stand.svg", thumb: "assets/stickers/cake-stand.svg", thumbWidth: 160, thumbHeight: 240, width: 0.12, itemId: "cake-stand" },
];
