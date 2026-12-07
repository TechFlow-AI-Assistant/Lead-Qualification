import { buildCuratedValueProps, buildDeterministicNicheCopy } from './nicheCatalog';

export interface NichePhotoPack {
  heroLuxury: string;
  heroVibrant: string;
  heroMinimalist: string;
  gallery: string[];
  services: string[];
  features: string[];
}

export type DetectedTrade =
  | "roofing"
  | "hvac"
  | "plumbing"
  | "electrical"
  | "pool-service"
  | "painting"
  | "landscaping"
  | "tile-flooring"
  | "general-contractor"
  | "pressure-washing"
  | "pest-control"
  | "appliance-repair"
  | "handyman"
  | "multi-trade-home"
  | "solar"
  | "dental"
  | "medspa"
  | "law"
  | "realestate"
  | "auto"
  | "restaurant"
  | "fitness"
  | "vet"
  | "accounting"
  | "generic";

export function detectDetailedTradeSpecialization(
  title: string = "",
  category: string = "",
  headings: string[] = [],
  services: string[] = []
): DetectedTrade {
  const catNorm = category.toLowerCase().trim();
  const combined = `${title} ${category} ${headings.join(" ")} ${services.join(" ")}`.toLowerCase();

  if (catNorm === "roofing") return "roofing";
  if (catNorm === "hvac") return "hvac";
  if (catNorm === "plumbing") return "plumbing";
  if (catNorm === "electrical") return "electrical";
  if (catNorm === "pool service") return "pool-service";
  if (catNorm === "painting") return "painting";
  if (catNorm === "landscaping") return "landscaping";
  if (catNorm === "tile & flooring") return "tile-flooring";
  if (catNorm === "general contractor") return "general-contractor";
  if (catNorm === "pressure washing") return "pressure-washing";
  if (catNorm === "pest control") return "pest-control";
  if (catNorm === "appliance repair") return "appliance-repair";
  if (catNorm === "handyman") return "handyman";

  if (/\b(pool|spa service|pool clean|pool care|pool tech|swim|resurface|salt cell|pool repair)\b/i.test(combined)) return "pool-service";
  if (/\b(pressure wash|power wash|soft wash|driveway clean|paver seal|exterior wash)\b/i.test(combined)) return "pressure-washing";
  if (/\b(pest|exterminat|termite|rodent|mosquito|ant control|wildlife|bug)\b/i.test(combined)) return "pest-control";
  if (/\b(appliance|refrigerator|washer|dryer|dishwasher|oven|stove|freezer|fridge repair)\b/i.test(combined)) return "appliance-repair";
  if (/\b(tile|flooring|hardwood|carpet|laminate|lvp|vinyl plank|grout|marble|travertine)\b/i.test(combined)) return "tile-flooring";
  if (/\b(landscap|lawn|turf|tree trim|arborist|irrigation|sprinkler|hardscap|yard|garden)\b/i.test(combined)) return "landscaping";
  if (/\b(paint|painter|drywall|staining|cabinet refinish|interior paint|exterior paint)\b/i.test(combined)) return "painting";
  if (/\b(handyman|odd job|home repair|honey do|fix-it|punch list|home maintenance)\b/i.test(combined)) return "handyman";
  if (/\b(general contractor|remodel|renovation|custom home|addition|kitchen remodel|bath remodel|construction|builder)\b/i.test(combined)) return "general-contractor";

  const hasPlumbing = /\b(plumb|drain|sewer|water heater|pipe|rooter|leak|faucet|toilet|repip)\b/i.test(combined);
  const hasHVAC = /\b(hvac|air condition|heating|cooling|furnace|heat pump|duct|acrepair|ac repair|climat)\b/i.test(combined);
  const hasElectric = /\b(electric|electrical|wiring|panel|circuit|ev charger|lighting|generator|eletric)\b/i.test(combined);

  const tradeCount = (hasPlumbing ? 1 : 0) + (hasHVAC ? 1 : 0) + (hasElectric ? 1 : 0);
  if (tradeCount >= 2) return "multi-trade-home";
  if (hasHVAC) return "hvac";
  if (hasPlumbing) return "plumbing";
  if (hasElectric) return "electrical";

  if (/(roof|shingle|gutter|siding|roofing|metal roof|flat roof)/i.test(combined)) return "roofing";
  if (/(solar|photovoltaic|energy storage)/i.test(combined)) return "solar";
  if (/(dent|ortho|teeth|tooth|implant|smile|invisalign)/i.test(combined)) return "dental";
  if (/(spa|aesthet|botox|filler|facial|dermatol|beauty|skin|laser)/i.test(combined)) return "medspa";
  if (/(law|attorney|lawyer|legal|defense|injury|litigat)/i.test(combined)) return "law";
  if (/(real estate|realtor|realty|property|brokerage|condo)/i.test(combined)) return "realestate";
  if (/(auto|car|mechanic|detailing|collision|tire|brake|oil change)/i.test(combined)) return "auto";
  if (/(restaur|dining|steakhouse|bistro|cuisine|chef|pizz|burger|bar)/i.test(combined)) return "restaurant";
  if (/(fit|gym|pilates|crossfit|workout|personal train)/i.test(combined)) return "fitness";
  if (/(vet|pet|animal|dog|cat|veterin)/i.test(combined)) return "vet";
  if (/(cpa|account|tax|bookkeep|wealth|financial)/i.test(combined)) return "accounting";

  return "generic";
}

export function getCuratedNichePhotos(trade: DetectedTrade): NichePhotoPack {
  switch (trade) {
    case "hvac":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
        ],
        services: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
        ],
        features: [
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
        ],
      };

    case "plumbing":
    case "multi-trade-home":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
        ],
        services: [
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
        ],
        features: [
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
        ],
      };

    case "electrical":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
        ],
        services: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
        ],
        features: [
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
        ],
      };

    case "pool-service":
      return {
        heroLuxury: "/assets/trades/trade_pool_service_1795910812322.jpg",
        heroVibrant: "/assets/trades/trade_pool_service_1795910812322.jpg",
        heroMinimalist: "/assets/trades/trade_pool_service_1795910812322.jpg",
        gallery: ["/assets/trades/trade_pool_service_1795910812322.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pressure_washing_1795910813547.jpg"],
        services: ["/assets/trades/trade_pool_service_1795910812322.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pressure_washing_1795910813547.jpg"],
        features: ["/assets/trades/trade_pool_service_1795910812322.jpg", "/assets/trades/trade_pressure_washing_1795910813547.jpg"],
      };

    case "painting":
      return {
        heroLuxury: "/assets/trades/trade_painting_1795910812358.jpg",
        heroVibrant: "/assets/trades/trade_painting_1795910812358.jpg",
        heroMinimalist: "/assets/trades/trade_painting_1795910812358.jpg",
        gallery: ["/assets/trades/trade_painting_1795910812358.jpg", "/assets/trades/trade_tile_flooring_1795910813408.jpg", "/assets/trades/trade_pest_control_1795910813774.jpg"],
        services: ["/assets/trades/trade_painting_1795910812358.jpg", "/assets/trades/trade_tile_flooring_1795910813408.jpg", "/assets/trades/trade_pest_control_1795910813774.jpg"],
        features: ["/assets/trades/trade_painting_1795910812358.jpg", "/assets/trades/trade_tile_flooring_1795910813408.jpg"],
      };

    case "landscaping":
      return {
        heroLuxury: "/assets/trades/trade_landscaping_1795910812476.jpg",
        heroVibrant: "/assets/trades/trade_landscaping_1795910812476.jpg",
        heroMinimalist: "/assets/trades/trade_landscaping_1795910812476.jpg",
        gallery: ["/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pool_service_1795910812322.jpg", "/assets/trades/trade_pressure_washing_1795910813547.jpg"],
        services: ["/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pool_service_1795910812322.jpg", "/assets/trades/trade_pressure_washing_1795910813547.jpg"],
        features: ["/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pest_control_1795910813774.jpg"],
      };

    case "tile-flooring":
      return {
        heroLuxury: "/assets/trades/trade_tile_flooring_1795910813408.jpg",
        heroVibrant: "/assets/trades/trade_tile_flooring_1795910813408.jpg",
        heroMinimalist: "/assets/trades/trade_tile_flooring_1795910813408.jpg",
        gallery: ["/assets/trades/trade_tile_flooring_1795910813408.jpg", "/assets/trades/trade_painting_1795910812358.jpg", "/assets/trades/trade_pool_service_1795910812322.jpg"],
        services: ["/assets/trades/trade_tile_flooring_1795910813408.jpg", "/assets/trades/trade_painting_1795910812358.jpg", "/assets/trades/trade_pool_service_1795910812322.jpg"],
        features: ["/assets/trades/trade_tile_flooring_1795910813408.jpg", "/assets/trades/trade_painting_1795910812358.jpg"],
      };

    case "pressure-washing":
      return {
        heroLuxury: "/assets/trades/trade_pressure_washing_1795910813547.jpg",
        heroVibrant: "/assets/trades/trade_pressure_washing_1795910813547.jpg",
        heroMinimalist: "/assets/trades/trade_pressure_washing_1795910813547.jpg",
        gallery: ["/assets/trades/trade_pressure_washing_1795910813547.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pool_service_1795910812322.jpg"],
        services: ["/assets/trades/trade_pressure_washing_1795910813547.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pool_service_1795910812322.jpg"],
        features: ["/assets/trades/trade_pressure_washing_1795910813547.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg"],
      };

    case "pest-control":
      return {
        heroLuxury: "/assets/trades/trade_pest_control_1795910813774.jpg",
        heroVibrant: "/assets/trades/trade_pest_control_1795910813774.jpg",
        heroMinimalist: "/assets/trades/trade_pest_control_1795910813774.jpg",
        gallery: ["/assets/trades/trade_pest_control_1795910813774.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_painting_1795910812358.jpg"],
        services: ["/assets/trades/trade_pest_control_1795910813774.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_painting_1795910812358.jpg"],
        features: ["/assets/trades/trade_pest_control_1795910813774.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg"],
      };

    case "roofing":
      return {
        heroLuxury: "/assets/trades/trade_pressure_washing_1795910813547.jpg",
        heroVibrant: "/assets/trades/trade_landscaping_1795910812476.jpg",
        heroMinimalist: "/assets/trades/trade_pest_control_1795910813774.jpg",
        gallery: ["/assets/trades/trade_pressure_washing_1795910813547.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pest_control_1795910813774.jpg"],
        services: ["/assets/trades/trade_pressure_washing_1795910813547.jpg", "/assets/trades/trade_landscaping_1795910812476.jpg", "/assets/trades/trade_pest_control_1795910813774.jpg"],
        features: ["/assets/trades/trade_pressure_washing_1795910813547.jpg", "/assets/trades/trade_pest_control_1795910813774.jpg"],
      };

    default:
      return {
        heroLuxury: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
        ],
        services: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
        ],
        features: [
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
        ],
      };
  }
}

export function getCuratedValueProps(
  trade: DetectedTrade,
  targetLang: string,
  scrapedProps?: { title: string; desc?: string; icon?: string }[]
) {
  return buildCuratedValueProps(trade, targetLang, scrapedProps);
}

export function getDeterministicNicheCopy(params: {
  businessName: string;
  trade: DetectedTrade;
  city: string;
  neighborhood: string;
  rating: number;
  reviewCount: number;
  nichePhotos: NichePhotoPack;
  targetLang: string;
}) {
  return buildDeterministicNicheCopy(params);
}
