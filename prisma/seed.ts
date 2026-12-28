import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

// Load .env when run directly via tsx
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (process.env[key] !== undefined) continue;
    const value = line.slice(eqIndex + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    process.env[key] = value;
  }
}

const prisma = new PrismaClient();

// Synthetic Mumbai cafe dataset for single-city portfolio demo (NOT scraped from Google Places)
const MUMBAI_CAFES = [
  {
    slug: "quiet-leaf-bandra",
    name: "Quiet Leaf Roasters",
    neighborhood: "Bandra West",
    address: "14 Pali Hill Lane, Bandra West, Mumbai",
    latitude: 19.0607,
    longitude: 72.8286,
    wifiRating: 5,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["cozy", "quiet"],
    seating: ["sofa", "table"],
    priceTier: 2,
    hours: "08:00 – 22:00",
    specialty: "Single-origin Chikmagalur pour-over",
    summary: "Timber-lined reading room with deep sofas, soft acoustic jazz, and reliable fiber Wi-Fi with power strips along every wall.",
  },
  {
    slug: "kora-study-house-fort",
    name: "Kora Study House",
    neighborhood: "Fort",
    address: "28 Kala Ghoda Row, Fort, Mumbai",
    latitude: 18.9281,
    longitude: 72.8321,
    wifiRating: 5,
    noiseLevel: 1,
    hasOutlets: true,
    vibes: ["quiet", "minimal"],
    seating: ["table", "bar"],
    priceTier: 2,
    hours: "07:30 – 21:30",
    specialty: "Cold brew tonic & oat cortado",
    summary: "High-ceiling heritage workspace modeled like a quiet library with individual desk lamps and silent phone booths.",
  },
  {
    slug: "hearth-and-crumb-colaba",
    name: "Hearth & Crumb",
    neighborhood: "Colaba",
    address: "9 Mereweather Road, Colaba, Mumbai",
    latitude: 18.9226,
    longitude: 72.8315,
    wifiRating: 4,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["cozy", "minimal"],
    seating: ["sofa", "table", "bar"],
    priceTier: 2,
    hours: "08:30 – 22:30",
    specialty: "Cardamom flat white & sourdough toast",
    summary: "Warm sunlit bakery-cafe ideal for deep work mornings or unhurried afternoon dates by the arched windows.",
  },
  {
    slug: "millhouse-espresso-lower-parel",
    name: "Millhouse Espresso",
    neighborhood: "Lower Parel",
    address: "Unit 4, Kamala Mills Courtyard, Lower Parel, Mumbai",
    latitude: 19.0008,
    longitude: 72.8289,
    wifiRating: 5,
    noiseLevel: 4,
    hasOutlets: true,
    vibes: ["lively", "minimal"],
    seating: ["bar", "table", "outdoor"],
    priceTier: 3,
    hours: "08:00 – 23:00",
    specialty: "Espresso flight & yuzu cold drip",
    summary: "Fast-paced specialty bar with blistering Wi-Fi and abundant plugs, best for quick laptop sprints with ambient playlist energy.",
  },
  {
    slug: "verandah-brew-juhu",
    name: "Verandah Brew Club",
    neighborhood: "Juhu",
    address: "112 Juhu Tara Road, Juhu, Mumbai",
    latitude: 19.0989,
    longitude: 72.8267,
    wifiRating: 3,
    noiseLevel: 1,
    hasOutlets: false,
    vibes: ["quiet", "cozy"],
    seating: ["outdoor", "sofa"],
    priceTier: 2,
    hours: "09:00 – 21:00",
    specialty: "Honey cinnamon latte",
    summary: "Breezy garden verandah built for unplugged reading and sketchbooks—no wall outlets outside, so arrive charged.",
  },
  {
    slug: "mono-roast-powai",
    name: "Mono Roast Lab",
    neighborhood: "Powai",
    address: "Hiranandani Gardens Plaza, Powai, Mumbai",
    latitude: 19.1197,
    longitude: 72.9051,
    wifiRating: 5,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["minimal", "quiet"],
    seating: ["table", "bar"],
    priceTier: 2,
    hours: "08:00 – 22:00",
    specialty: "V60 washed Arabica",
    summary: "Clean concrete-and-oak studio popular with engineers and grad students, offering dual-band Wi-Fi and under-table power.",
  },
  {
    slug: "amber-corner-khar",
    name: "Amber Corner Cafe",
    neighborhood: "Khar West",
    address: "16th Road Corner, Khar West, Mumbai",
    latitude: 19.0695,
    longitude: 72.8339,
    wifiRating: 4,
    noiseLevel: 3,
    hasOutlets: true,
    vibes: ["cozy", "lively"],
    seating: ["sofa", "outdoor", "table"],
    priceTier: 2,
    hours: "09:00 – 23:30",
    specialty: "Toasted hazelnut mocha",
    summary: "Neighborhood hangout with fairy-lit terrace seating, steady Wi-Fi, and just enough evening hum for conversations.",
  },
  {
    slug: "solstice-bar-versova",
    name: "Solstice Coffee Bar",
    neighborhood: "Versova",
    address: "Yari Road Lane 3, Versova, Andheri West, Mumbai",
    latitude: 19.1334,
    longitude: 72.8124,
    wifiRating: 4,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["cozy", "quiet"],
    seating: ["sofa", "outdoor"],
    priceTier: 1,
    hours: "08:30 – 21:30",
    specialty: "Filter kaapi & palm jaggery latte",
    summary: "Hidden coastal lane cafe with cushioned reading benches, gentle vinyl loops, and dependable backup power.",
  },
  {
    slug: "cinder-social-bandra",
    name: "Cinder Social Roasters",
    neighborhood: "Bandra West",
    address: "Chapel Road, Bandra West, Mumbai",
    latitude: 19.0548,
    longitude: 72.8322,
    wifiRating: 4,
    noiseLevel: 4,
    hasOutlets: false,
    vibes: ["lively"],
    seating: ["bar", "outdoor"],
    priceTier: 2,
    hours: "09:30 – 00:00",
    specialty: "Nitro cold brew & tiramisu",
    summary: "Bustling weekend espresso counter packed with group tables and music—great for catch-ups, less suited for long charging sessions.",
  },
  {
    slug: "linen-and-steam-dadar",
    name: "Linen & Steam",
    neighborhood: "Dadar West",
    address: "Shivaji Park Perimeter, Dadar West, Mumbai",
    latitude: 19.0279,
    longitude: 72.8384,
    wifiRating: 4,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["quiet", "minimal"],
    seating: ["table", "bar"],
    priceTier: 1,
    hours: "07:30 – 21:00",
    specialty: "Classic flat white & banana walnut loaf",
    summary: "Budget-friendly morning spot overlooking the park with quiet tables, clean light, and sockets on every column.",
  },
  {
    slug: "terracotta-courtyard-colaba",
    name: "Terracotta Courtyard",
    neighborhood: "Colaba",
    address: "Arthur Bunder Lane, Colaba, Mumbai",
    latitude: 18.9182,
    longitude: 72.8282,
    wifiRating: 3,
    noiseLevel: 3,
    hasOutlets: false,
    vibes: ["cozy", "lively"],
    seating: ["outdoor", "sofa"],
    priceTier: 2,
    hours: "10:00 – 23:00",
    specialty: "Rosemary iced americano",
    summary: "Lush indoor-outdoor courtyard cafe suited for relaxed afternoons and dates with moderate chatter and breezy seating.",
  },
  {
    slug: "grid-desk-andheri",
    name: "Grid Desk & Coffee",
    neighborhood: "Andheri East",
    address: "Marol Business Park, Andheri East, Mumbai",
    latitude: 19.1136,
    longitude: 72.8781,
    wifiRating: 5,
    noiseLevel: 2,
    hasOutlets: true,
    vibes: ["minimal"],
    seating: ["table", "bar"],
    priceTier: 2,
    hours: "08:00 – 21:00",
    specialty: "Batch brew & almond croissant",
    summary: "Work-first specialty bar engineered for long coding sessions: universal outlets, ergonomic chairs, and symmetric 200 Mbps Wi-Fi.",
  },
  {
    slug: "banyan-press-matunga",
    name: "Banyan Press Cafe",
    neighborhood: "Matunga",
    address: "King's Circle East, Matunga, Mumbai",
    latitude: 19.0268,
    longitude: 72.8553,
    wifiRating: 4,
    noiseLevel: 1,
    hasOutlets: true,
    vibes: ["quiet", "cozy"],
    seating: ["table", "sofa"],
    priceTier: 1,
    hours: "08:00 – 21:00",
    specialty: "South Indian pour-over & ginger tea",
    summary: "Bookshop-attached cafe known for whisper-quiet mornings, comfortable armchairs, and generous exam-week study hours.",
  },
  {
    slug: "signal-coffee-bkc",
    name: "Signal Coffee Co.",
    neighborhood: "BKC",
    address: "G Block Atrium, Bandra Kurla Complex, Mumbai",
    latitude: 19.0662,
    longitude: 72.8687,
    wifiRating: 5,
    noiseLevel: 3,
    hasOutlets: true,
    vibes: ["minimal", "lively"],
    seating: ["bar", "table"],
    priceTier: 3,
    hours: "07:30 – 20:30",
    specialty: "Double ristretto & matcha latte",
    summary: "Architectural glass cafe built for client meetings and remote sprints, with steady acoustics and floor power grommets.",
  },
  {
    slug: "velvet-roast-worli",
    name: "Velvet Roast Salon",
    neighborhood: "Worli",
    address: "Dr Annie Besant Side Lane, Worli, Mumbai",
    latitude: 19.0076,
    longitude: 72.8169,
    wifiRating: 4,
    noiseLevel: 3,
    hasOutlets: true,
    vibes: ["cozy"],
    seating: ["sofa", "table"],
    priceTier: 3,
    hours: "09:00 – 22:30",
    specialty: "Smoked vanilla latte",
    summary: "Plush evening lounge with dimmed brass lamps, velvet sofas, and reliable Wi-Fi—tailored for lingering conversations.",
  },
  {
    slug: "drift-kiosk-carter",
    name: "Drift Espresso Kiosk",
    neighborhood: "Bandra West",
    address: "Carter Road Promenade, Bandra West, Mumbai",
    latitude: 19.0688,
    longitude: 72.8211,
    wifiRating: 2,
    noiseLevel: 5,
    hasOutlets: false,
    vibes: ["lively"],
    seating: ["outdoor", "bar"],
    priceTier: 1,
    hours: "06:30 – 23:00",
    specialty: "Iced Vietnamese coffee",
    summary: "Energetic sunset takeout window right by the sea promenade. Great espresso, no laptop infrastructure.",
  },
  {
    slug: "cedar-room-malabar",
    name: "Cedar Room Library Cafe",
    neighborhood: "Kemps Corner",
    address: "Cumballa Hill Terrace, South Mumbai",
    latitude: 18.9631,
    longitude: 72.8058,
    wifiRating: 4,
    noiseLevel: 1,
    hasOutlets: true,
    vibes: ["quiet", "cozy", "minimal"],
    seating: ["table", "sofa"],
    priceTier: 2,
    hours: "08:00 – 20:30",
    specialty: "Darjeeling first flush & espresso",
    summary: "Serene cedar-paneled room designed for focused writing with warm daylight, zero blaring music, and outlets at every desk.",
  },
  {
    slug: "brick-patio-chembur",
    name: "Brick Patio Roastery",
    neighborhood: "Chembur",
    address: "Diamond Garden Lane, Chembur, Mumbai",
    latitude: 19.0512,
    longitude: 72.9001,
    wifiRating: 4,
    noiseLevel: 3,
    hasOutlets: true,
    vibes: ["cozy", "minimal"],
    seating: ["outdoor", "table", "sofa"],
    priceTier: 1,
    hours: "08:30 – 22:00",
    specialty: "Jaggery cold brew",
    summary: "Relaxed brick-walled roastery with shaded outdoor tables, solid Wi-Fi, and affordable all-day pours.",
  },
];

async function main() {
  const passwordHash = await bcrypt.hash("CafePass123!", 10);

  const maya = await prisma.user.upsert({
    where: { email: "maya@roastline.local" },
    update: { name: "Maya Patel", handle: "maya", city: "Mumbai" },
    create: {
      name: "Maya Patel",
      email: "maya@roastline.local",
      handle: "maya",
      passwordHash,
      city: "Mumbai",
      aiDataConsent: false,
    },
  });

  const ann = await prisma.user.upsert({
    where: { email: "ann@roastline.local" },
    update: { name: "Ann Verma", handle: "ann", city: "Mumbai" },
    create: {
      name: "Ann Verma",
      email: "ann@roastline.local",
      handle: "ann",
      passwordHash,
      city: "Mumbai",
      aiDataConsent: false,
    },
  });

  const bo = await prisma.user.upsert({
    where: { email: "bo@roastline.local" },
    update: { name: "Bo Kulkarni", handle: "bo", city: "Mumbai" },
    create: {
      name: "Bo Kulkarni",
      email: "bo@roastline.local",
      handle: "bo",
      passwordHash,
      city: "Mumbai",
      aiDataConsent: false,
    },
  });

  // Intentionally NOT friends with Maya — proves RLS & app-layer privacy isolation
  const stranger = await prisma.user.upsert({
    where: { email: "stranger@roastline.local" },
    update: { name: "Rohan Desai", handle: "rohan", city: "Mumbai" },
    create: {
      name: "Rohan Desai",
      email: "stranger@roastline.local",
      handle: "rohan",
      passwordHash,
      city: "Mumbai",
      aiDataConsent: false,
    },
  });

  const cafeBySlug = new Map<string, string>();
  for (const data of MUMBAI_CAFES) {
    const cafe = await prisma.cafe.upsert({
      where: { slug: data.slug },
      update: { ...data },
      create: { ...data, city: "Mumbai", source: "synthetic_demo" },
    });
    cafeBySlug.set(cafe.slug, cafe.id);
  }

  // Friendships: Maya <-> Ann (ACCEPTED), Maya <-> Bo (ACCEPTED), Rohan is isolated
  await prisma.friendship.upsert({
    where: { requesterId_addresseeId: { requesterId: ann.id, addresseeId: maya.id } },
    update: { status: "ACCEPTED" },
    create: { requesterId: ann.id, addresseeId: maya.id, status: "ACCEPTED" },
  });

  await prisma.friendship.upsert({
    where: { requesterId_addresseeId: { requesterId: maya.id, addresseeId: bo.id } },
    update: { status: "ACCEPTED" },
    create: { requesterId: maya.id, addresseeId: bo.id, status: "ACCEPTED" },
  });

  // Recommendations (unique per userId+cafeId — enforces Lab 4 "each friend counts once")
  const recs: Array<{
    userId: string;
    slug: string;
    note: string;
    recommendedFor: string[];
    visibility: "FRIENDS" | "PRIVATE";
  }> = [
    {
      userId: ann.id,
      slug: "quiet-leaf-bandra",
      note: "My go-to rainy Sunday study spot. Back corner sofa has three outlets and zero echo.",
      recommendedFor: ["studying", "dates"],
      visibility: "FRIENDS",
    },
    {
      userId: bo.id,
      slug: "quiet-leaf-bandra",
      note: "Best Chikmagalur pour-over in Bandra; took two clean video calls here easily.",
      recommendedFor: ["working", "studying"],
      visibility: "FRIENDS",
    },
    {
      userId: ann.id,
      slug: "kora-study-house-fort",
      note: "Feels like a calm design library. Go before 10 AM for the window desks.",
      recommendedFor: ["studying", "working"],
      visibility: "FRIENDS",
    },
    {
      userId: bo.id,
      slug: "mono-roast-powai",
      note: "Super steady Wi-Fi for shipping code all afternoon without feeling rushed.",
      recommendedFor: ["working", "studying"],
      visibility: "FRIENDS",
    },
    {
      userId: ann.id,
      slug: "hearth-and-crumb-colaba",
      note: "Warm lighting and sourdough toast make this unbeatable for late-afternoon catch-ups.",
      recommendedFor: ["dates", "working"],
      visibility: "FRIENDS",
    },
    {
      userId: bo.id,
      slug: "solstice-bar-versova",
      note: "Hidden gem with soft vinyl music and surprisingly solid filter kaapi.",
      recommendedFor: ["studying"],
      visibility: "FRIENDS",
    },
    // Private recommendation by Ann — MUST NOT be visible to Maya!
    {
      userId: ann.id,
      slug: "cedar-room-malabar",
      note: "PRIVATE DRAFT: saving this quiet spot for my thesis sprint.",
      recommendedFor: ["studying"],
      visibility: "PRIVATE",
    },
    // Stranger's FRIENDS recommendation — MUST NOT be visible to Maya!
    {
      userId: stranger.id,
      slug: "millhouse-espresso-lower-parel",
      note: "STRANGER SECRET: only Rohan's accepted friends should ever see this pick.",
      recommendedFor: ["working"],
      visibility: "FRIENDS",
    },
    // Maya's own saved pick
    {
      userId: maya.id,
      slug: "grid-desk-andheri",
      note: "Great fallback near Marol when I need rock-solid upload speeds.",
      recommendedFor: ["working"],
      visibility: "FRIENDS",
    },
  ];

  for (const r of recs) {
    const cafeId = cafeBySlug.get(r.slug);
    if (!cafeId) continue;
    await prisma.recommendation.upsert({
      where: { userId_cafeId: { userId: r.userId, cafeId } },
      update: {
        note: r.note,
        recommendedFor: r.recommendedFor,
        visibility: r.visibility,
      },
      create: {
        userId: r.userId,
        cafeId,
        note: r.note,
        recommendedFor: r.recommendedFor,
        visibility: r.visibility,
      },
    });
  }

  // Saved cafes for Maya
  for (const slug of ["quiet-leaf-bandra", "kora-study-house-fort", "hearth-and-crumb-colaba"]) {
    const cafeId = cafeBySlug.get(slug);
    if (!cafeId) continue;
    await prisma.savedCafe.upsert({
      where: { userId_cafeId: { userId: maya.id, cafeId } },
      update: {},
      create: { userId: maya.id, cafeId },
    });
  }

  console.log(
    `Seeded Roastline: ${MUMBAI_CAFES.length} Mumbai cafes, 4 users (maya@roastline.local / CafePass123!), 2 accepted friendships, ${recs.length} recommendations (incl. private & stranger isolation fixtures).`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

