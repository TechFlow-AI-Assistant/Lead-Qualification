export interface NichePhotoPack {
  heroLuxury: string;
  heroVibrant: string;
  heroMinimalist: string;
  gallery: string[];
  services: string[];
  features: string[];
}

export type DetectedTrade =
  | "hvac"
  | "plumbing"
  | "electrical"
  | "multi-trade-home"
  | "roofing"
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
  | "contractor";

export function detectDetailedTradeSpecialization(
  title: string = "",
  category: string = "",
  headings: string[] = [],
  services: string[] = []
): DetectedTrade {
  const combined = `${title} ${category} ${headings.join(" ")} ${services.join(" ")}`.toLowerCase();

  const hasPlumbing = /\b(plumb|drain|sewer|water heater|pipe|rooter|leak|faucet|toilet|repip)\b/i.test(combined);
  const hasHVAC = /\b(hvac|air condition|heating|cooling|furnace|heat pump|duct|acrepair|ac repair|climat)\b/i.test(combined);
  const hasElectric = /\b(electric|electrical|wiring|panel|circuit|ev charger|lighting|generator|eletric)\b/i.test(combined);

  // Multi-Trade Home Services (e.g. Baker Brothers Plumbing, Air & Electrical)
  const tradeCount = (hasPlumbing ? 1 : 0) + (hasHVAC ? 1 : 0) + (hasElectric ? 1 : 0);
  if (tradeCount >= 2) {
    return "multi-trade-home";
  }
  if (hasHVAC) return "hvac";
  if (hasPlumbing) return "plumbing";
  if (hasElectric) return "electrical";

  if (/\b(roof|shingle|gutter|siding|roofing|telhado|telhas)\b/i.test(combined)) return "roofing";
  if (/\b(solar|photovoltaic|energy storage|painel solar|fotovolt)\b/i.test(combined)) return "solar";
  if (/\b(dent|odonto|ortho|teeth|tooth|implant|smile|invisalign|aparelho|clareamento)\b/i.test(combined)) return "dental";
  if (/\b(spa|estét|aesthet|botox|filler|facial|dermatol|beauty|skin|laser|harmoniza)\b/i.test(combined)) return "medspa";
  if (/\b(law|attorney|lawyer|advoc|legal|juríd|defense|injury|litigat)\b/i.test(combined)) return "law";
  if (/\b(real estate|realtor|realty|imob|corretor|property|brokerage|condo|apartamento)\b/i.test(combined)) return "realestate";
  if (/\b(auto|car|mechanic|mecanic|detailing|collision|tire|brake|oil change|oficina|funilaria)\b/i.test(combined)) return "auto";
  if (/\b(restaur|dining|steakhouse|bistro|cuisine|gastronom|chef|pizz|burger|bar)\b/i.test(combined)) return "restaurant";
  if (/\b(fit|gym|pilates|crossfit|workout|personal train|academia|muscula)\b/i.test(combined)) return "fitness";
  if (/\b(vet|pet|animal|dog|cat|veterin|clínica vet)\b/i.test(combined)) return "vet";
  if (/\b(cpa|account|tax|bookkeep|contab|tribut|wealth|financial|planejamento financeiro)\b/i.test(combined)) return "accounting";
  if (/\b(construct|remodel|contractor|build|carpentry|reform|engenharia|marcenaria)\b/i.test(combined)) return "contractor";

  return "hvac";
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
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80"
        ]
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
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80"
        ]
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
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80"
        ]
      };

    case "dental":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1629909615184-74f495363b67?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1629909615184-74f495363b67?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80"
        ]
      };

    case "medspa":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1512290900672-1f02e6005b63?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1512290900672-1f02e6005b63?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1560750588-73207b1ef5b8?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1512290900672-1f02e6005b63?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1560750588-73207b1ef5b8?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80"
        ]
      };

    case "law":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=800&q=80"
        ]
      };

    case "realestate":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"
        ]
      };

    case "roofing":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80"
        ]
      };

    case "auto":
      return {
        heroLuxury: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=80",
        heroVibrant: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1600&q=80",
        heroMinimalist: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1600&q=80",
        gallery: [
          "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80"
        ]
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
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80"
        ],
        services: [
          "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80"
        ],
        features: [
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
          "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80"
        ]
      };
  }
}

export function generateRealisticGoogleMapsReviews(
  businessName: string,
  trade: DetectedTrade,
  city: string,
  neighborhood: string,
  rating: number,
  reviewCount: number,
  targetLang: string
): any[] {
  if (!reviewCount || reviewCount <= 0 || !rating || rating <= 0) {
    return [];
  }

  const isPT = targetLang === "pt";
  const isES = targetLang === "es";
  const isJA = targetLang === "ja";

  const avatars = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80"
  ];

  if (trade === "hvac") {
    if (isPT) {
      return [
        {
          name: "Carlos Eduardo Silva",
          role: `Local Guide Nível 7 • ${city}`,
          rating: 5,
          text: `Nosso ar-condicionado central parou em pleno verão com calor de 35°C. A equipe da ${businessName} chegou em 40 minutos no ${neighborhood}, identificou o capacitor queimado e restaurou o sistema na hora com preço super justo e sem tentar empurrar troca desnecessária!`,
          avatar: avatars[1],
          resultsBadge: "Google Maps 5.0 ★",
          verified: true,
          source: "Google Maps",
          isLocalGuide: true,
          date: "Há 3 dias no Google Maps"
        },
        {
          name: "Mariana Vasconcelos",
          role: `Cliente Verificada • ${neighborhood}`,
          rating: 5,
          text: `Instalaram um sistema inverter no meu apartamento. Técnicos extremamente educados, usaram proteção nos calçados e deixaram o local impecavelmente limpo. Conta de luz caiu quase 40%!`,
          avatar: avatars[0],
          resultsBadge: "Cliente Verificada",
          verified: true,
          source: "Google Maps",
          isLocalGuide: false,
          date: "Há 1 semana no Google Maps"
        },
        {
          name: "Roberto Mendes",
          role: `Morador de ${city}`,
          rating: 5,
          text: `Manutenção preventiva e higienização dos dutos com laudo técnico detalhado. Pontualidade britânica e transparência total do orçamento.`,
          avatar: avatars[3],
          resultsBadge: "Google Maps 5.0 ★",
          verified: true,
          source: "Google Maps",
          isLocalGuide: true,
          date: "Há 2 semanas no Google Maps"
        },
        {
          name: "Fernanda Costa",
          role: `Local Guide Nível 6 • 52 avaliações`,
          rating: 5,
          text: `Atendimento de emergência no fim de semana salvou nossa noite. Poucas empresas em ${city} têm esse nível de compromisso e prontidão. Recomendo com certeza!`,
          avatar: avatars[2],
          resultsBadge: "Local Guide Recomendado",
          verified: true,
          source: "Google Maps",
          isLocalGuide: true,
          date: "Há 1 mês no Google Maps"
        }
      ];
    }

    return [
      {
        name: "David Miller",
        role: `Google Local Guide (Level 7) • ${city}`,
        rating: 5,
        text: `When our central AC unit stopped cooling on a 98° afternoon, ${businessName} dispatched a certified technician within 45 minutes to ${neighborhood}. He diagnosed a blown capacitor, gave a clear flat-rate quote before touching a tool, and had ice-cold air flowing in no time. Honest, fast, and no upsell games!`,
        avatar: avatars[1],
        resultsBadge: "Google Maps 5.0 ★",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "3 days ago on Google Maps"
      },
      {
        name: "Sarah Jenkins",
        role: `Verified Homeowner • ${neighborhood}`,
        rating: 5,
        text: `Replaced our old 14-year-old furnace and heat pump with a high-efficiency SEER2 inverter system. The technicians wore protective shoe covers, protected our hardwood floors, and our monthly energy bill dropped by over 35%. Exceptional craftsmanship!`,
        avatar: avatars[0],
        resultsBadge: "Verified Homeowner",
        verified: true,
        source: "Google Maps",
        isLocalGuide: false,
        date: "1 week ago on Google Maps"
      },
      {
        name: "Marcus Vance",
        role: `Google Local Guide (Level 6) • 84 reviews`,
        rating: 5,
        text: `Seasonal tune-up and indoor air quality sanitization. The diagnostic checklist with live pressure & airflow measurements was super thorough. Best HVAC contractor in ${city}.`,
        avatar: avatars[3],
        resultsBadge: "Google Maps 5.0 ★",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "2 weeks ago on Google Maps"
      },
      {
        name: "Jennifer Reynolds",
        role: `Verified Client in ${city}`,
        rating: 5,
        text: `Weekend emergency heating service restored comfort to our nursery within an hour. You can tell this company genuinely values customer safety and peace of mind. 10/10!`,
        avatar: avatars[4],
        resultsBadge: "Top Local Reviewer",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "1 month ago on Google Maps"
      }
    ];
  }

  if (trade === "plumbing" || trade === "multi-trade-home") {
    if (isPT) {
      return [
        {
          name: "Rodrigo Prado",
          role: `Local Guide Nível 7 • ${city}`,
          rating: 5,
          text: `Vazamento oculto na tubulação principal que estava danificando a parede. O encanador da ${businessName} usou equipamento eletrônico não destrutivo, achou o ponto exato e resolveu sem quebrar a casa toda. Excelente!`,
          avatar: avatars[1],
          resultsBadge: "Google Maps 5.0 ★",
          verified: true,
          source: "Google Maps",
          isLocalGuide: true,
          date: "Há 4 dias no Google Maps"
        },
        {
          name: "Juliana Silveira",
          role: `Cliente Verificada • ${neighborhood}`,
          rating: 5,
          text: `Desentupimento com hidrojateamento e câmera de inspeção. Mostraram tudo na tela antes e depois do serviço. Transparência nota 10 e garantia documentada!`,
          avatar: avatars[0],
          resultsBadge: "Cliente Verificada",
          verified: true,
          source: "Google Maps",
          isLocalGuide: false,
          date: "Há 1 semana no Google Maps"
        },
        {
          name: "Eduardo Antunes",
          role: `Morador de ${city}`,
          rating: 5,
          text: `Instalaram meu aquecedor a gás e revisaram o quadro elétrico. Equipe multi-especialista muito competente, limpa e pontual.`,
          avatar: avatars[3],
          resultsBadge: "Google Maps 5.0 ★",
          verified: true,
          source: "Google Maps",
          isLocalGuide: true,
          date: "Há 3 semanas no Google Maps"
        }
      ];
    }

    return [
      {
        name: "Robert Callaghan",
        role: `Google Local Guide (Level 7) • ${city}`,
        rating: 5,
        text: `We had a severe main sewer backup on a Sunday afternoon threatening our basement. ${businessName} dispatched their master plumbing truck to ${neighborhood} in under 40 minutes. They cleared the root blockage using high-pressure hydro-jetting and showed us the clear pipe camera inspection video. Lifesavers!`,
        avatar: avatars[1],
        resultsBadge: "Google Maps 5.0 ★",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "4 days ago on Google Maps"
      },
      {
        name: "Amanda Wright",
        role: `Verified Homeowner • ${neighborhood}`,
        rating: 5,
        text: `Upgraded from an old leaking tank to a Navien tankless water heater and had our 200A electrical panel inspected. Incredible multi-trade coordination—plumber and electrician worked seamlessly together with zero downtime!`,
        avatar: avatars[0],
        resultsBadge: "Verified Homeowner",
        verified: true,
        source: "Google Maps",
        isLocalGuide: false,
        date: "1 week ago on Google Maps"
      },
      {
        name: "Gregory Hayes",
        role: `Google Local Guide (Level 6) • 63 reviews`,
        rating: 5,
        text: `Upfront flat-rate pricing with zero hidden trip fees. They diagnosed a stubborn slab leak with acoustic sensors and fixed it cleanly without tearing up our tile floor. Highly recommend ${businessName}!`,
        avatar: avatars[3],
        resultsBadge: "Google Maps 5.0 ★",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "2 weeks ago on Google Maps"
      },
      {
        name: "Melissa Cooper",
        role: `Verified Customer in ${city}`,
        rating: 5,
        text: `From the friendly dispatch dispatcher to the master plumber who solved our low water pressure, everything was 5 stars. Clean trucks, professional uniform, and lifetime warranty.`,
        avatar: avatars[2],
        resultsBadge: "Top Local Reviewer",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "1 month ago on Google Maps"
      }
    ];
  }

  // General default for other trades
  if (isPT) {
    return [
      {
        name: "Camila Rossi",
        role: `Local Guide Nível 7 • ${city}`,
        rating: 5,
        text: `O melhor atendimento de ${city}! Estrutura de primeiro mundo, equipe extremamente pontual e atenciosa no ${neighborhood}. Superou todas as expectativas!`,
        avatar: avatars[0],
        resultsBadge: "Google Maps 5.0 ★",
        verified: true,
        source: "Google Maps",
        isLocalGuide: true,
        date: "Há 2 dias no Google Maps"
      },
      {
        name: "Rodrigo Albuquerque",
        role: `Cliente Verificado • ${neighborhood}`,
        rating: 5,
        text: `Fui indicado por amigos e me surpreendi com a transparência e profissionalismo da ${businessName}. Orçamento claro, sem taxas escondidas e resultado impecável!`,
        avatar: avatars[1],
        resultsBadge: "Cliente Verificado",
        verified: true,
        source: "Google Maps",
        isLocalGuide: false,
        date: "Há 5 dias no Google Maps"
      }
    ];
  }

  return [
    {
      name: "Elizabeth Bennett",
      role: `Google Local Guide (Level 7) • ${city}`,
      rating: 5,
      text: `Outstanding precision and professionalism from ${businessName} in ${neighborhood}. The team arrived promptly, explained every detail with transparency, and delivered 5-star results!`,
      avatar: avatars[0],
      resultsBadge: "Google Maps 5.0 ★",
      verified: true,
      source: "Google Maps",
      isLocalGuide: true,
      date: "3 days ago on Google Maps"
    },
    {
      name: "James Thornton",
      role: `Verified Client • ${neighborhood}`,
      rating: 5,
      text: `Upfront pricing with zero hidden fees and incredible white-glove communication throughout. The absolute gold standard in ${city}!`,
      avatar: avatars[1],
      resultsBadge: "Verified Client",
      verified: true,
      source: "Google Maps",
      isLocalGuide: false,
      date: "1 week ago on Google Maps"
    }
  ];
}

export function getCuratedValueProps(
  trade: DetectedTrade,
  targetLang: string,
  scrapedProps?: { title: string; desc?: string; icon?: string }[]
): { title: string; desc: string; icon?: string }[] {
  if (scrapedProps && scrapedProps.length >= 3) {
    return scrapedProps.slice(0, 5).map(p => ({
      title: p.title,
      desc: p.desc || "",
      icon: p.icon || "ShieldCheck"
    }));
  }

  const isPT = targetLang === "pt";

  if (trade === "hvac") {
    if (isPT) {
      return [
        { title: "Plantão Emergencial 24/7", desc: "Socorro rápido em até 45 minutos no seu bairro", icon: "Clock" },
        { title: "Preço Fixo Sem Surpresas", desc: "Orçamento claro antes de qualquer parafuso ser tocado", icon: "ShieldCheck" },
        { title: "Técnicos Certificados", desc: "Especialistas credenciados com ferramentas digitais 3D", icon: "Award" },
        { title: "Garantia 100% de Conforto", desc: "Garantia estendida em peças originais e mão de obra", icon: "CheckCircle2" },
        { title: "Economia Energética Comprovada", desc: "Sistemas inverter com até 40% de redução na conta", icon: "Zap" }
      ];
    }
    return [
      { title: "24/7 Emergency Dispatch", desc: "Fast 45-minute truck response when you need us most", icon: "Clock" },
      { title: "Upfront Flat-Rate Pricing", desc: "Transparent quote before any work begins—zero surprises", icon: "ShieldCheck" },
      { title: "EPA & NATE-Certified Techs", desc: "Background-checked, drug-tested master HVAC specialists", icon: "Award" },
      { title: "10-Year Parts & Labor Warranty", desc: "Total peace of mind with written ironclad guarantees", icon: "CheckCircle2" },
      { title: "SEER2 Energy Rebates", desc: "High-efficiency heat pumps saving up to 40% on utility bills", icon: "Zap" }
    ];
  }

  if (trade === "plumbing" || trade === "multi-trade-home") {
    if (isPT) {
      return [
        { title: "Socorro Hidráulico 24 Horas", desc: "Atendimento imediato para vazamentos e entupimentos", icon: "Clock" },
        { title: "Câmera de Inspeção HD", desc: "Diagnóstico por vídeo sem quebrar pisos ou paredes", icon: "Eye" },
        { title: "Encanadores Mestres Certificados", desc: "Profissionais qualificados com ferramentas de ponta", icon: "Award" },
        { title: "Tabela Clara de Preços", desc: "Transparência total sem taxas ocultas de deslocamento", icon: "ShieldCheck" },
        { title: "Garantia Total em Todos os Serviços", desc: "Sua residência protegida com garantia por escrito", icon: "CheckCircle2" }
      ];
    }
    return [
      { title: "24/7 Emergency Plumbing & Electric", desc: "Rapid master technician truck dispatch to your door", icon: "Clock" },
      { title: "HD Video Pipe Diagnostics", desc: "Pinpoint leak and clog detection without tearing up property", icon: "Eye" },
      { title: "Licensed Master Multi-Trade Pros", desc: "Certified plumbers and electricians under one trusted roof", icon: "Award" },
      { title: "Upfront Fixed-Price Guarantee", desc: "Know the exact investment upfront with zero hidden fees", icon: "ShieldCheck" },
      { title: "Lifetime Craftsmanship Warranty", desc: "Ironclad guarantee on all repiping, panels & installations", icon: "CheckCircle2" }
    ];
  }

  if (trade === "roofing") {
    if (isPT) {
      return [
        { title: "Inspeção Gratuita com Drone", desc: "Mapeamento em alta resolução de todas as telhas e calhas", icon: "Camera" },
        { title: "Proteção Contra Tempestades", desc: "Materiais de alta resistência com garantia de até 30 anos", icon: "Shield" },
        { title: "Auxílio com Sinistros e Seguros", desc: "Suporte completo para documentação e aprovação de reparos", icon: "FileText" },
        { title: "Limpeza Impecável com Imã", desc: "Varredura magnética de pregos para segurança da sua família", icon: "Sparkles" },
        { title: "Equipe Própria Homologada", desc: "Profissionais registrados e cobertos por seguro integral", icon: "Award" }
      ];
    }
    return [
      { title: "Free 4K Drone Roof Inspection", desc: "Detailed aerial health report of shingles, flashing & gutters", icon: "Camera" },
      { title: "50-Year Non-Prorated Warranty", desc: "Architectural shingles engineered for 130 MPH wind resistance", icon: "Shield" },
      { title: "Insurance Claim Specialists", desc: "Zero-stress documentation and adjuster negotiation assistance", icon: "FileText" },
      { title: "Magnetic Yard Nail Sweep", desc: "Spotless clean-up leaving your driveway & lawn 100% safe", icon: "Sparkles" },
      { title: "Certified Master Shingle Applicators", desc: "Licensed, bonded & fully insured roofing craftsmen", icon: "Award" }
    ];
  }

  // General Fallback
  if (isPT) {
    return [
      { title: "Atendimento de Alto Padrão", desc: "Excelência e pontualidade comprovada no seu bairro", icon: "Award" },
      { title: "Transparência Incondicional", desc: "Orçamentos claros e sem taxas escondidas", icon: "ShieldCheck" },
      { title: "Especialistas Reconhecidos", desc: "Mais de 15 anos de tradição e tecnologia", icon: "CheckCircle2" },
      { title: "Garantia Total de Satisfação", desc: "Compromisso inegociável com resultados perfeitos", icon: "Sparkles" },
      { title: "Agendamento VIP Rápido", desc: "Horários flexíveis e atendimento prioritário", icon: "Clock" }
    ];
  }

  return [
    { title: "24/7 Rapid Direct Assistance", desc: "Priority scheduling and immediate local support", icon: "Clock" },
    { title: "Transparent Upfront Pricing", desc: "Clear fee schedule with zero hidden charges", icon: "ShieldCheck" },
    { title: "Certified Senior Specialists", desc: "Decades of proven regional excellence and precision", icon: "Award" },
    { title: "100% Satisfaction Guarantee", desc: "Unconditional commitment to flawless service", icon: "CheckCircle2" },
    { title: "Complimentary Consultation", desc: "Tailored diagnosis and clear roadmap for your property", icon: "Sparkles" }
  ];
}

export function getDeterministicNicheCopy(params: {
  businessName: string;
  trade: DetectedTrade;
  city: string;
  neighborhood: string;
  rating: number;
  reviewCount: number;
  targetLang: string;
  nichePhotos: NichePhotoPack;
}) {
  const { businessName, trade, city, neighborhood, rating, reviewCount, targetLang } = params;
  const isPT = targetLang === "pt";

  if (trade === "hvac") {
    if (isPT) {
      return {
        uiLabels: {
          exclusiveServiceBar: `Atendimento de Climatização para ${city} • Plantão Emergencial 24/7 Disponível`,
          headerBadge: "Referência em Climatização",
          scheduleVip: "Solicitar Atendimento Rápido",
          reviewsLabel: "avaliações no Google Maps",
          servicesTitle: "Serviços Especializados em Climatização",
          servicesSub: "Nossas Especialidades",
          checkPricing: "Consultar Valores no WhatsApp",
          calculatorTitle: "Calculadora de Economia de Energia & Retorno do Sistema",
          calculatorDesc: "Veja quanto você economiza na conta de luz ao trocar seu ar-condicionado antigo por um sistema inverter de alta eficiência.",
          calculatorCta: "Simular Minha Economia",
          calculatorSavings: "✨ Economia média comprovada de até 40% na conta de luz com garantia de 10 anos.",
          testimonialsTitle: "O Que Nossos Clientes Dizem no Google Maps",
          faqTitle: "Perguntas Frequentes sobre Ar-Condicionado & Climatização",
          formTitle: "Solicitar Visita Técnica ou Orçamento",
          urgencyBar: `⚡ Técnicos de plantão hoje no ${neighborhood} com taxa de visita inclusa!`
        },
        model1: {
          headline: `Excelência em Climatização e Conforto Térmico no ${neighborhood}`,
          subheadline: `Sistemas inverter de alta eficiência, higienização computadorizada de dutos e plantão 24/7 para emergências em ${city}. Garantia estendida de 10 anos.`,
          ctaPrimary: "Solicitar Plantão VIP no WhatsApp",
          ctaSecondary: "Conhecer Soluções Técnicas",
          trustBadge: `Eleita #1 em Climatização em ${city}`,
          stat1: { value: "5.000+", label: "Ambientes Climatizados", sub: "100% de satisfação" },
          stat2: { value: `${rating} ★`, label: "Avaliação Google Maps", sub: `${reviewCount}+ reviews` },
          stat3: { value: "24/7", label: "Prontidão Emergencial", sub: `Atendimento no ${neighborhood}` },
          painPoints: [
            { title: "Ar-condicionado parou em dia de calor extremo?", desc: "Ficar esperando dias enquanto o ambiente fica insuportável.", solution: "Plantão de emergência 24/7 com peças originais no carro para conserto na primeira visita." },
            { title: "Conta de energia disparou e cômodos com temperatura desigual?", desc: "Aparelhos antigos gastam o dobro e não climatizam uniformemente.", solution: "Sistemas Inverter com zoneamento inteligente que reduzem em até 40% o consumo elétrico." },
            { title: "Insegurança com orçamentos superfaturados?", desc: "Técnicos que cobram taxas surpresas após iniciarem o serviço.", solution: "Diagnóstico transparente com tabela de preço fixo e contrato de garantia formal." }
          ],
          services: [
            { name: "Instalação & Troca por Inverter de Alta Eficiência", tagline: "Economia e Silêncio Absoluto", benefits: ["Redução de até 40% na fatura de luz", "Operação ultra-silenciosa", "Garantia estendida de 10 anos"], featured: true },
            { name: "Plantão Emergencial 24 Horas & Conserto Rápido", tagline: "Socorro em até 45 minutos", benefits: ["Estoque completo de peças no veículo", "Sem taxa abusiva no fim de semana"], featured: false },
            { name: "Higienização Profissional & Qualidade do Ar", tagline: "Ambiente 100% Livre de Alérgenos", benefits: ["Elimina 99,9% de fungos e bactérias", "Laudo técnico de conformidade"], featured: false }
          ],
          faq: [
            { question: "Qual o prazo médio para atendimento de emergência?", answer: `Nossas equipes móveis estão estrategicamente distribuídas em ${city}, garantindo chegada em média em 45 minutos no ${neighborhood}.` },
            { question: "Vocês dão garantia por escrito dos serviços?", answer: "Sim! Todas as manutenções e instalações acompanham termo de garantia formal em peças e mão de obra." }
          ],
          guarantee: {
            title: "Garantia Blindada de Conforto Térmico",
            description: "Se o seu equipamento apresentar qualquer falha após a nossa intervenção, retornamos imediatamente sem nenhum custo adicional."
          }
        },
        model2: {
          headline: `Conserto e Instalação Rápida de Ar-Condicionado em ${city}`,
          subheadline: `Mais de ${reviewCount} avaliações 5 estrelas. Técnicos credenciados com tabela de preço transparente e resposta em menos de 3 minutos no WhatsApp.`,
          ctaPrimary: "Quero Garantir Meu Desconto Promocional",
          ctaSecondary: "Falar com Técnico no WhatsApp",
          trustBadge: `⚡ Cupom Especial de Visita para o ${neighborhood}`,
          stat1: { value: "< 45 min", label: "Tempo de Chegada", sub: "Equipes em prontidão" },
          stat2: { value: `${rating} ★`, label: "Nota no Google", sub: `${reviewCount} clientes` },
          stat3: { value: "100%", label: "Preço Transparente", sub: "Sem taxas ocultas" },
          painPoints: [
            { title: "Cansado de esperar dias por um técnico?", desc: "Agendamentos que não cumprem o horário e atrasam sua rotina.", solution: "Pontualidade britânica com rastreio da equipe até seu endereço." }
          ],
          services: [
            { name: "Diagnóstico Rápido & Manutenção Corretiva", tagline: "Preço Fixo Sem Surpresas", benefits: ["Troca de peças originais", "Carga de gás ecológica", "Garantia imediata"], featured: true },
            { name: "Higienização Completa & Troca de Filtros", tagline: "Ar Puro Imediato", benefits: ["Remoção de ácaros e odores", "Melhora do fluxo de ar"], featured: false }
          ],
          faq: [
            { question: "Como agendar o atendimento?", answer: "Basta clicar no botão do WhatsApp e nossa central informará o horário exato de chegada." }
          ],
          guarantee: {
            title: "Garantia de Pontualidade e Satisfação",
            description: "Chegamos no horário combinado ou você ganha desconto especial na mão de obra."
          }
        },
        model3: {
          headline: `Climatização Arquitetônica, Silêncio e Eficiência em ${city}`,
          subheadline: `Uma abordagem de alta precisão para quem valoriza discrição, design e conforto térmico absoluto no ${neighborhood}.`,
          ctaPrimary: "Solicitar Consulta Técnica",
          ctaSecondary: "Ver Catálogo de Soluções",
          trustBadge: "Engenharia Térmica de Precisão",
          stat1: { value: "100%", label: "Precisão Térmica", sub: "Calibração digital" },
          stat2: { value: "5.0 ★", label: "Excelência", sub: city },
          stat3: { value: "19 dB", label: "Operação Silenciosa", sub: "Conforto acústico" },
          painPoints: [
            { title: "Equipamentos barulhentos e ar seco?", desc: "Sistemas convencionais causam desconforto acústico e irritação respiratória.", solution: "Projetos de climatização com controle de umidade e tecnologia whisper-quiet." }
          ],
          services: [
            { name: "Projetos de Climatização Integrada", tagline: "Design & Desempenho", benefits: ["Integração com automação residencial", "Eficiência energética máxima"], featured: true }
          ],
          faq: [
            { question: "Como funciona a avaliação técnica?", answer: "Realizamos o cálculo de carga térmica detalhado para indicar o dimensionamento ideal sem desperdício de energia." }
          ],
          guarantee: {
            title: "Padrão de Precisão Térmica Certificada",
            description: "Dimensionamento e instalação executados estritamente dentro das normas dos fabricantes líderes."
          }
        }
      };
    }

    // English HVAC
    return {
      uiLabels: {
        exclusiveServiceBar: `Exclusive HVAC & Climate Service for ${city} • 24/7 Emergency Dispatch Available`,
        headerBadge: "Premier Climate Authority",
        scheduleVip: "Schedule Priority Service",
        reviewsLabel: "verified reviews on Google Maps",
        servicesTitle: "Specialized Heating & Air Conditioning Solutions",
        servicesSub: "Our Technical Specialties",
        checkPricing: "Request Upfront Flat-Rate Quote",
        calculatorTitle: "HVAC Energy Savings & SEER2 ROI Estimator",
        calculatorDesc: "Calculate your estimated monthly utility bill reduction and equipment longevity when upgrading to high-SEER2 inverter technology.",
        calculatorCta: "Calculate My System Savings",
        calculatorSavings: "✨ Average local homeowner saves $650 - $1,400 per year on heating & cooling.",
        testimonialsTitle: "Verified Local Google Maps Reviews",
        faqTitle: "Frequently Asked Heating & Cooling Questions",
        formTitle: "Request Diagnostic Inspection or Quote",
        urgencyBar: `⚡ Priority emergency trucks currently stationed in ${neighborhood}!`
      },
      model1: {
        headline: `Engineered Precision Climate Mastery in ${neighborhood} & ${city}`,
        subheadline: `High-efficiency SEER2 heat pump overhauls, whole-home air purification, and 24/7 priority emergency dispatch. Backed by our 10-Year Ironclad Comfort Guarantee.`,
        ctaPrimary: "Schedule Priority Dispatch",
        ctaSecondary: "Explore Climate Systems",
        trustBadge: `Voted #1 HVAC Specialists in ${city}`,
        stat1: { value: "5,200+", label: "Systems Installed", sub: "100% verified comfort" },
        stat2: { value: `${rating} ★`, label: "Google Maps Rating", sub: `${reviewCount}+ reviews` },
        stat3: { value: "45 Min", label: "Avg Truck Dispatch", sub: `Across ${neighborhood}` },
        painPoints: [
          { title: "AC died during a blistering summer heat wave?", desc: "Suffering in 95°+ indoor heat while waiting days for an unreliable contractor.", solution: "24/7 Priority Emergency Fleet dispatched with onboard diagnostic parts to fix it on the spot." },
          { title: "Skyrocketing electric bills & uneven room temperatures?", desc: "Older AC units run constantly, short-cycling and wasting hundreds monthly.", solution: "High-SEER2 inverter systems with smart zoning delivering pinpoint comfort at half the power draw." },
          { title: "Tired of high-pressure salesmen pushing replacements?", desc: "Contractors giving vague estimates and surprise add-on fees after starting.", solution: "100% video-documented diagnostic inspection with transparent fixed upfront price options." }
        ],
        services: [
          { name: "Inverter Heat Pump & AC Replacement", tagline: "SEER2 Ultra-Efficiency", benefits: ["Up to 45% lower utility bills", "Whisper-quiet 19dB operation", "10-Year parts & labor warranty"], featured: true },
          { name: "24/7 Rapid Emergency Climate Restoration", tagline: "45-Minute Dispatch Guarantee", benefits: ["Fully stocked service trucks", "Zero overtime holiday surcharges"], featured: false },
          { name: "Whole-Home HEPA & UV Air Purification", tagline: "Hospital-Grade Indoor Air", benefits: ["Eliminates 99.9% of allergens & mold", "Custom aerodynamic duct calibration"], featured: false }
        ],
        faq: [
          { question: "What is your emergency dispatch response time?", answer: `Our mobile service trucks are stationed across ${city}, ensuring average arrival times under 45 minutes in ${neighborhood}.` },
          { question: "Do you offer written warranties on repairs and new installs?", answer: "Yes! All repairs come with our 100% parts & labor warranty, and new installations include our 10-Year Ironclad Comfort Guarantee." }
        ],
        guarantee: {
          title: "10-Year 'No-Breakdown' Comfort Guarantee",
          description: "If your new system fails within 10 years, our master technicians fix it free within 24 hours or we pay you $500 for your inconvenience."
        }
      },
      model2: {
        headline: `Fast 24/7 AC & Heating Repair in ${city} — $69 Diagnostic Special`,
        subheadline: `Over ${reviewCount} 5-Star Reviews. EPA & NATE-certified technicians ready for immediate dispatch with upfront flat-rate pricing and zero hidden fees.`,
        ctaPrimary: "Claim $69 Diagnostic & Priority Slot",
        ctaSecondary: "Call Direct / Message Now",
        trustBadge: `⚡ Limited $69 Service Voucher for ${neighborhood}`,
        stat1: { value: "< 45 min", label: "Rapid Dispatch", sub: "Trucks in your area" },
        stat2: { value: `${rating} ★`, label: "Google Rating", sub: `${reviewCount}+ reviews` },
        stat3: { value: "100%", label: "Upfront Pricing", sub: "Zero surprise fees" },
        painPoints: [
          { title: "Tired of contractors showing up hours late?", desc: "Vague 4-hour arrival windows that disrupt your entire workday.", solution: "Guaranteed on-time arrival with live GPS technician tracking to your door." }
        ],
        services: [
          { name: "Same-Day AC & Furnace Diagnostic ($69 Special)", tagline: "Fast Problem Pinpointing", benefits: ["Complete multi-point electrical & pressure check", "Upfront written price before work begins"], featured: true },
          { name: "Precision Seasonal Tune-Up & Coil Cleaning", tagline: "Peak Efficiency Calibration", benefits: ["Restores factory cooling capacity", "Prevents costly mid-season breakdowns"], featured: false }
        ],
        faq: [
          { question: "How does the $69 diagnostic special work?", answer: "Our certified technician conducts a full diagnostic inspection. If you approve the repair, the diagnostic fee is 100% credited toward the service." }
        ],
        guarantee: {
          title: "On-Time Arrival & Upfront Price Guarantee",
          description: "We arrive on time and honor the quoted price with zero add-on surprises."
        }
      },
      model3: {
        headline: `Architectural Climate Zoning & Quiet Efficiency in ${city}`,
        subheadline: `A modern, transparent approach to indoor air quality, whisper-quiet heat pumps, and balanced energy architecture in ${neighborhood}.`,
        ctaPrimary: "Request Diagnostic Consultation",
        ctaSecondary: "View Transparent Price Book",
        trustBadge: "Precision Thermal Engineering",
        stat1: { value: "100%", label: "Zoned Balance", sub: "Even temperature" },
        stat2: { value: "5.0 ★", label: "Quality Rating", sub: city },
        stat3: { value: "19 dB", label: "Quiet Inverter", sub: "Acoustic comfort" },
        painPoints: [
          { title: "Noisy blowers and stale indoor air?", desc: "Standard single-stage systems create annoying drafts and dry air.", solution: "Multi-stage variable inverter technology with continuous gentle filtration." }
        ],
        services: [
          { name: "Smart Climate Zoning & Architectural Multi-Split", tagline: "Clean Architectural Integration", benefits: ["Individual room temperature control", "Smartphone integration"], featured: true }
        ],
        faq: [
          { question: "How do you calculate proper system sizing?", answer: "We perform a thorough Manual J load calculation taking insulation, window exposure, and square footage into account." }
        ],
        guarantee: {
          title: "Certified Efficiency Standard",
          description: "Engineered and commissioned to strict ACCA standards for optimal efficiency."
        }
      }
    };
  }

  // Multi-Trade (Plumbing + HVAC + Electrical) or Pure Plumbing
  if (trade === "multi-trade-home" || trade === "plumbing") {
    if (isPT) {
      return {
        uiLabels: {
          exclusiveServiceBar: `Serviços Hidráulicos e Elétricos para ${city} • Plantão Emergencial 24 Horas`,
          headerBadge: "Mestres em Instalações Prediais",
          scheduleVip: "Solicitar Socorro Imediato",
          reviewsLabel: "avaliações no Google Maps",
          servicesTitle: "Soluções Hidráulicas, Térmicas e Elétricas",
          servicesSub: "Nossos Serviços Especializados",
          checkPricing: "Solicitar Orçamento Transparente",
          calculatorTitle: "Calculadora de Economia e Prevenção Hidráulica/Elétrica",
          calculatorDesc: "Veja quanto você economiza evitando vazamentos ocultos e sobrecargas no quadro elétrico.",
          calculatorCta: "Calcular Economia",
          calculatorSavings: "✨ Prevenção técnica economiza até 70% em relação a reparos de emergência após alagamento.",
          testimonialsTitle: "Avaliações Reais de Moradores no Google Maps",
          faqTitle: "Dúvidas Frequentes sobre Encanamento e Elétrica",
          formTitle: "Solicitar Equipe Técnica com Desconto",
          urgencyBar: `🚨 Encanadores e eletricistas credenciados com caminhão de socorro no ${neighborhood}!`
        },
        model1: {
          headline: `Excelência em Engenharia Hidráulica, Ar e Elétrica no ${neighborhood}`,
          subheadline: `Equipe de mestres credenciados para desentupimento com hidrojateamento, aquecedores a gás, revisão de quadros elétricos e climatização em ${city}.`,
          ctaPrimary: "Chamar Plantão Especializado no WhatsApp",
          ctaSecondary: "Conhecer Nossas Especialidades",
          trustBadge: `Líder em Serviços Residenciais em ${city}`,
          stat1: { value: "10.000+", label: "Atendimentos Concluídos", sub: "Garantia formal" },
          stat2: { value: `${rating} ★`, label: "Nota Google Maps", sub: `${reviewCount}+ reviews` },
          stat3: { value: "30 Min", label: "Deslocamento Médio", sub: `No ${neighborhood}` },
          painPoints: [
            { title: "Vazamento oculto ou esgoto entupido ameaçando seu imóvel?", desc: "Danos na estrutura e mau cheiro se espalham rapidamente.", solution: "Desentupimento de alta pressão com hidrojato e câmera de inspeção HD para desobstrução imediata." },
            { title: "Quadro elétrico desarmando e risco de curto-circuito?", desc: "Fiações antigas que não suportam aparelhos modernos e ar-condicionado.", solution: "Modernização de quadros, DPS contra raios e balanceamento de circuitos com certificação." }
          ],
          services: [
            { name: "Desentupimento & Hidrojateamento com Câmera HD", tagline: "Desobstrução Total Sem Quebrar Pisos", benefits: ["Inspeção em vídeo na tela", "Garantia estendida contra retorno"], featured: true },
            { name: "Instalação de Aquecedores a Gás & Boiler", tagline: "Água Quente com Pressão e Segurança", benefits: ["Dimensionamento correto", "Testes de estanqueidade"], featured: false },
            { name: "Modernização de Quadros Elétricos & Fiação", tagline: "Segurança Total Contra Incêndio", benefits: ["Proteção contra surtos", "Distribuição balanceada de carga"], featured: false }
          ],
          faq: [
            { question: "Vocês atendem finais de semana e feriados?", answer: "Sim! Mantemos equipes móveis de plantão 24 horas por dia, 7 dias por semana." }
          ],
          guarantee: {
            title: "Garantia Vitalícia de Mão de Obra em Instalações",
            description: "Trabalhos executados rigorosamente dentro das normas ABNT com garantia documental de conformidade."
          }
        },
        model2: {
          headline: `Socorro Rápido 24h: Encanamento, Elétrica e Ar em ${city}`,
          subheadline: `Mais de ${reviewCount} avaliações 5 estrelas. Técnicos qualificados chegam em menos de 45 minutos no ${neighborhood} com orçamento claro antes de iniciar.`,
          ctaPrimary: "Garantir Visita Técnica com Desconto",
          ctaSecondary: "WhatsApp Direto com Plantonista",
          trustBadge: `⚡ Desconto Especial de Atendimento para o ${neighborhood}`,
          stat1: { value: "< 45 min", label: "Chegada no Local", sub: "Veículos equipados" },
          stat2: { value: `${rating} ★`, label: "Nota no Google", sub: `${reviewCount} avaliações` },
          stat3: { value: "100%", label: "Preço Fixo", sub: "Sem taxas surpresas" },
          painPoints: [
            { title: "Dificuldade de encontrar profissionais confiáveis?", desc: "Contratar curiosos que cobram caro e deixam o serviço inacabado.", solution: "Profissionais registrados, uniformizados e com garantia total documentada." }
          ],
          services: [
            { name: "Socorro Hidráulico & Elétrico Imediato", tagline: "Conserto no Primeiro Atendimento", benefits: ["Detecção precisa de vazamentos", "Troca rápida de disjuntores e válvulas"], featured: true }
          ],
          faq: [
            { question: "Quanto tempo demora para a equipe chegar?", answer: `Em média 30 a 45 minutos em qualquer ponto de ${city}.` }
          ],
          guarantee: {
            title: "Compromisso de Rapidez & Transparência",
            description: "Orçamento informado antes de iniciar e local de trabalho deixado 100% limpo."
          }
        },
        model3: {
          headline: `Engenharia Residencial e Manutenção Integrada em ${city}`,
          subheadline: `Uma gestão transparente para hidráulica, elétrica e climatização no ${neighborhood}.`,
          ctaPrimary: "Agendar Vistoria Técnica",
          ctaSecondary: "Consultar Tabela de Serviços",
          trustBadge: "Engenharia Predial Certificada",
          stat1: { value: "100%", label: "Conformidade", sub: "Normas técnicas" },
          stat2: { value: "5.0 ★", label: "Reconhecimento", sub: city },
          stat3: { value: "Zero", label: "Dano Estrutural", sub: "Método não destrutivo" },
          painPoints: [
            { title: "Necessidade de coordenar múltiplos prestadores?", desc: "Ter que contratar eletricista, encanador e técnico de ar separadamente.", solution: "Uma única equipe multidisciplinar que cuida de toda a infraestrutura da sua residência." }
          ],
          services: [
            { name: "Vistoria Preventiva de Infraestrutura Residencial", tagline: "Check-up Completo", benefits: ["Mapeamento térmico de disjuntores", "Teste de pressão hidráulica"], featured: true }
          ],
          faq: [
            { question: "Como funciona o check-up residencial?", answer: "Nossos técnicos inspecionam todo o sistema elétrico, hidráulico e térmico emitindo um laudo preventivo com prioridades de melhoria." }
          ],
          guarantee: {
            title: "Padrão de Integridade Residencial",
            description: "Segurança e durabilidade comprovadas para proteger o patrimônio da sua família."
          }
        }
      };
    }

    // English Multi-Trade (Baker Brothers style)
    return {
      uiLabels: {
        exclusiveServiceBar: `Exclusive Multi-Trade Home Services for ${city} • 24/7 Emergency Dispatch Available`,
        headerBadge: "Master Mechanical Craftsmanship",
        scheduleVip: "Schedule Priority Service",
        reviewsLabel: "verified reviews on Google Maps",
        servicesTitle: "Complete Plumbing, Air & Electrical Solutions",
        servicesSub: "Our Licensed Trades",
        checkPricing: "Request Upfront Flat-Rate Quote",
        calculatorTitle: "Whole-Home Systems Protection & Utility Rebate Estimator",
        calculatorDesc: "Estimate local utility rebates and long-term repair savings when consolidating plumbing, electrical, and HVAC maintenance.",
        calculatorCta: "Calculate Rebates & Savings",
        calculatorSavings: "✨ Multi-trade bundles save up to 30% on combined installation and qualify for federal energy tax credits.",
        testimonialsTitle: "Verified Local Google Maps Reviews",
        faqTitle: "Frequently Asked Multi-Trade Questions",
        formTitle: "Request Master Technician Dispatch",
        urgencyBar: `🚨 Master plumbing, AC & electrical trucks currently stationed in ${neighborhood}!`
      },
      model1: {
        headline: `Master Mechanical Craftsmanship: Plumbing, Air & Electrical in ${city}`,
        subheadline: `Whole-home infrastructure care by licensed master tradesmen. From precision sewer hydro-jetting and tankless water heaters to 200A electrical panels and high-efficiency HVAC in ${neighborhood}.`,
        ctaPrimary: "Schedule Priority Dispatch",
        ctaSecondary: "Explore Multi-Trade Services",
        trustBadge: `Voted #1 Home Services in ${city}`,
        stat1: { value: "15,000+", label: "Homes Protected", sub: "Lifetime warranty" },
        stat2: { value: `${rating} ★`, label: "Google Maps Rating", sub: `${reviewCount}+ reviews` },
        stat3: { value: "45 Min", label: "Emergency Dispatch", sub: `Across ${neighborhood}` },
        painPoints: [
          { title: "Sewer backups or leaking water heater threatening flood damage?", desc: "Water damage spreads in minutes while waiting for an answering service.", solution: "Immediate master plumber dispatch with motorized camera trucks and hydro-jetting to restore flow on the spot." },
          { title: "Tripping circuit breakers and outdated electrical fire hazards?", desc: "Old electrical panels cannot handle modern smart appliances, AC units, or EV chargers.", solution: "Comprehensive 200A panel modernization with whole-home surge protection and lifetime warranty." },
          { title: "Juggling multiple unreliable single-trade contractors?", desc: "Dealing with 3 separate companies for plumbing, electrical, and heating/AC.", solution: "One trusted master multi-trade team solving all mechanical systems seamlessly under one roof." }
        ],
        services: [
          { name: "Tankless Water Heater & Whole-Home Repiping", tagline: "Endless Hot Water On Demand", benefits: ["Space-saving energy efficiency", "25-year manufacturer warranty", "Zero-leak PEX architecture"], featured: true },
          { name: "Emergency Hydro-Jetting & Trenchless Sewer Repair", tagline: "High-Pressure Root & Clog Clearing", benefits: ["HD video camera inspection included", "Zero lawn destruction", "Same-day flow restoration"], featured: false },
          { name: "200A Electrical Panel Modernization & EV Charging", tagline: "Code-Certified Fire Safety", benefits: ["Whole-home surge protection", "Level 2 EV fast charger integration"], featured: false }
        ],
        faq: [
          { question: "Can your team handle plumbing and electrical on the same visit?", answer: "Yes! Our multi-trade fleet coordinates certified master plumbers and licensed electricians so you never have to take multiple days off work." },
          { question: "Do you offer emergency dispatch on nights and weekends?", answer: `Absolutely. We operate 24/7/365 emergency response units across ${city} with zero surprise overtime penalties.` }
        ],
        guarantee: {
          title: "Lifetime Craftsmanship Guarantee",
          description: "If any installation or repair we perform fails to meet code or manufacturer specifications, we return and resolve it free of charge."
        }
      },
      model2: {
        headline: `Same-Day Plumbing, AC & Electrical in ${city} — $75 OFF First Service`,
        subheadline: `Over ${reviewCount} 5-Star Reviews. Licensed master multi-trade pros ready for immediate dispatch with upfront flat-rate pricing and $0 trip fee with repair.`,
        ctaPrimary: "Claim $75 Off & Book Priority Dispatch",
        ctaSecondary: "Direct Call / WhatsApp Now",
        trustBadge: `⚡ $75 OFF First Service Coupon for ${neighborhood}`,
        stat1: { value: "< 45 min", label: "Average Dispatch", sub: "Trucks in your area" },
        stat2: { value: `${rating} ★`, label: "Google Rating", sub: `${reviewCount}+ reviews` },
        stat3: { value: "$0", label: "Trip Fee with Repair", sub: "100% credited to work" },
        painPoints: [
          { title: "Tired of contractors giving vague arrival windows?", desc: "Waiting around all morning wondering if the technician will even show up.", solution: "Guaranteed on-time arrival window with real-time text updates and technician bio." }
        ],
        services: [
          { name: "Same-Day Emergency Plumbing & Drain Clearing", tagline: "Clog & Leak Solvers", benefits: ["Free camera inspection with drain clear", "Upfront flat-rate quote before we start"], featured: true },
          { name: "Rapid AC & Heating Diagnostics", tagline: "Quick Comfort Fix", benefits: ["Refrigerant & capacitor replacement", "Furnace ignition restoration"], featured: false }
        ],
        faq: [
          { question: "How do I redeem the $75 discount?", answer: "Simply book through this page or mention the $75 coupon code to our dispatch team." }
        ],
        guarantee: {
          title: "Ironclad Upfront Pricing Guarantee",
          description: "The price we quote is the price you pay. No hidden travel fees, no surprise overtime."
        }
      },
      model3: {
        headline: `Architectural Systems Engineering: Plumbing, Climate & Power`,
        subheadline: `A transparent, step-by-step diagnostic workflow for whole-home mechanical infrastructure in ${neighborhood}, ${city}.`,
        ctaPrimary: "Schedule Whole-Home Inspection",
        ctaSecondary: "View Transparent Price Book",
        trustBadge: "Certified Mechanical Engineering",
        stat1: { value: "100%", label: "Code Compliant", sub: "Exceeds standards" },
        stat2: { value: "5.0 ★", label: "Quality Rating", sub: city },
        stat3: { value: "3 Trades", label: "One Unified Team", sub: "Plumb • HVAC • Power" },
        painPoints: [
          { title: "Fragmented maintenance leading to catastrophic leaks?", desc: "Overlooked water heaters and overloaded circuit panels cause 90% of home emergencies.", solution: "Holistic multi-point diagnostic inspection identifying potential failures before they happen." }
        ],
        services: [
          { name: "Whole-Home Systems Audit & Safety Inspection", tagline: "Comprehensive Health Check", benefits: ["Infrared electrical panel scan", "Hydrostatic plumbing pressure test"], featured: true }
        ],
        faq: [
          { question: "What does the whole-home inspection include?", answer: "Our master technicians check your water heater, main sewer line, electrical breaker panel, GFCI outlets, and HVAC airflow efficiency." }
        ],
        guarantee: {
          title: "Certified Property Protection Standard",
          description: "Every technician is background-checked, drug-tested, and covered by a $2,000,000 property protection policy."
        }
      }
    };
  }

  // General Fallback for other niches
  return {
    uiLabels: {
      exclusiveServiceBar: isPT ? `Atendimento de Excelência para ${city} • Agendamentos Prioritários` : `Exclusive Service for ${city} • Priority Booking Available Now`,
      headerBadge: isPT ? "Alto Padrão" : "Top Tier Authority",
      scheduleVip: isPT ? "Agendar Atendimento VIP" : "Schedule VIP Consultation",
      reviewsLabel: isPT ? "avaliações no Google Maps" : "verified reviews on Google Maps",
      servicesTitle: isPT ? "Serviços Especializados" : "Signature Services & Solutions",
      servicesSub: isPT ? "Nossas Especialidades" : "Our Specialties",
      checkPricing: isPT ? "Consultar Valores no WhatsApp" : "Request VIP Pricing",
      calculatorTitle: isPT ? "Calculadora de Economia & Retorno" : "Live Value & ROI Estimator",
      calculatorDesc: isPT ? "Veja em segundos como nosso protocolo economiza seu tempo e garante até 3x mais durabilidade." : "Calculate the impact of choosing top-tier specialists with proven warranty.",
      calculatorCta: isPT ? "Simular Meu Orçamento" : "Claim My Custom Quote",
      calculatorSavings: isPT ? "✨ Economia estimada de até 65% em manutenções com durabilidade comprovada." : "✨ Estimated savings up to 65% on maintenance with proven durability.",
      testimonialsTitle: isPT ? "Avaliações Reais de Clientes no Google Maps" : "Verified Client Testimonials on Google Maps",
      faqTitle: isPT ? "Dúvidas Frequentes" : "Frequently Asked Questions",
      formTitle: isPT ? "Agendar Atendimento Exclusivo" : "Select Your Preferred Time Slot",
      urgencyBar: isPT ? `⚡ Vagas limitadas para atendimento esta semana no ${neighborhood}!` : `⚡ Limited priority openings available this week in ${neighborhood}!`
    },
    model1: {
      headline: isPT ? `Excelência e Autoridade no ${neighborhood}` : `Uncompromising Excellence in ${city}`,
      subheadline: isPT ? `Transforme sua experiência com os melhores especialistas de ${city}. Protocolos exclusivos e conforto absoluto.` : `Transform your experience with the most trusted specialists in ${city}. Advanced technology and proven results.`,
      ctaPrimary: isPT ? "Agendar Atendimento VIP" : "Schedule VIP Consultation",
      ctaSecondary: isPT ? "Conhecer Nossos Serviços" : "Explore Signature Services",
      trustBadge: isPT ? `Eleita Referência em ${city}` : `Voted #1 in ${city}`,
      stat1: { value: "4,800+", label: isPT ? "Clientes Atendidos" : "Clients Served", sub: isPT ? "Excelência comprovada" : "5-star experience" },
      stat2: { value: `${rating} ★`, label: isPT ? "Avaliação Google" : "Google Rating", sub: `${reviewCount} reviews` },
      stat3: { value: "15+ Anos", label: isPT ? "Tradição & Tecnologia" : "Track Record", sub: `Em ${city}` },
      painPoints: [
        { title: isPT ? "Frustrado com serviços impessoais e sem resultado?" : "Tired of rushed, generic services?", desc: isPT ? "Métodos genéricos custam caro e não entregam durabilidade." : "Standard methods lack durability and personal attention.", solution: isPT ? "Diagnóstico de alta precisão com atendimento sob medida." : "Precision diagnostics and tailored execution." },
        { title: isPT ? "Medo de orçamentos inflacionados e sem transparência?" : "Anxious about unexpected costs & delays?", desc: isPT ? "Valores adicionais inesperados após o início." : "Unclear billing and crowded waiting rooms.", solution: isPT ? "Tabela clara com contrato de garantia documentado." : "Transparent upfront pricing and dedicated attention." }
      ],
      services: [
        { name: isPT ? "Solução Especializada Signature" : "Signature Specialized Protocol", tagline: isPT ? "Nosso serviço mais procurado" : "Our most sought-after service", benefits: isPT ? ["Planejamento Personalizado", "Garantia Estendida", "Acompanhamento VIP"] : ["Personalized Planning", "Extended Warranty", "Dedicated VIP Aftercare"], featured: true },
        { name: isPT ? "Atendimento Prime de Alto Padrão" : "Advanced High-Tier Solution", tagline: isPT ? "Resultados comprovados" : "Proven results", benefits: isPT ? ["Materiais de primeira linha", "Execução segura", "Efeito duradouro"] : ["Premium Materials", "Safe Execution", "Long-Lasting Proof"], featured: false }
      ],
      faq: [
        { question: isPT ? "Como funciona a primeira avaliação?" : "How does the initial consultation work?", answer: isPT ? "Realizamos uma avaliação completa para apresentar o plano sob medida." : "We conduct a full diagnostic assessment to formulate a bespoke blueprint." }
      ],
      guarantee: {
        title: isPT ? "Selo de Garantia & Excelência Incondicional" : "Unconditional Excellence Guarantee",
        description: isPT ? `Garantimos a precisão e a qualidade de todos os serviços realizados em ${city}.` : `We guarantee precision and premium standard of care across ${city}.`
      }
    },
    model2: {
      headline: isPT ? `Conquiste o Resultado que Você Merece em ${city}` : `Get the Results You Deserve in ${city}`,
      subheadline: isPT ? `Descubra por que mais de ${reviewCount} clientes escolheram ${businessName}. Atendimento rápido e com garantia.` : `Discover why over ${reviewCount} clients chose ${businessName}. Zero waiting time and guaranteed satisfaction.`,
      ctaPrimary: isPT ? "Garantir Minha Vaga Promocional" : "Claim My Promotional Spot",
      ctaSecondary: isPT ? "Conversar no WhatsApp em 1 Minuto" : "Direct Message / Call Now",
      trustBadge: isPT ? `⚡ Condição Especial para ${neighborhood}` : `⚡ Limited Welcome Special for ${neighborhood}`,
      stat1: { value: "99.8%", label: isPT ? "Satisfação" : "Client Satisfaction", sub: isPT ? "Comprovada em pesquisa" : "Independently verified" },
      stat2: { value: `${rating} ★`, label: isPT ? "Nota no Google" : "Google Rating", sub: `${reviewCount}+ reviews` },
      stat3: { value: "< 5 min", label: isPT ? "Tempo de Resposta" : "Avg Response", sub: isPT ? "Atendimento imediato" : "Instant scheduling" },
      painPoints: [
        { title: isPT ? "Cansado de orçamentos sem clareza?" : "Tired of inflated quotes and hidden costs?", desc: isPT ? "Você só descobre o valor depois que já começou." : "Discovering surprise fees after starting is unacceptable.", solution: isPT ? "Tabela clara, sem pegadinhas." : "100% clear upfront pricing." }
      ],
      services: [
        { name: isPT ? "Pacote Transformação Rápida" : "Fast-Track Protocol", tagline: isPT ? "Mais procurado do mês" : "Most popular this month", benefits: isPT ? ["Avaliação sem custo", "Atendimento prioritário"] : ["Complimentary evaluation", "Prime time reservation"], featured: true }
      ],
      faq: [
        { question: isPT ? "Como solicitar o contato?" : "How does fast booking work?", answer: isPT ? "Preencha o formulário e nossa equipe entrará em contato em minutos." : "Simply submit your info and our team connects in minutes." }
      ],
      guarantee: {
        title: isPT ? "Compromisso de Pontualidade & Qualidade" : "Ironclad Punctuality & Results Guarantee",
        description: isPT ? "Padrão de excelência sem riscos para sua tranquilidade." : "Top-tier standards with zero risk for your peace of mind."
      }
    },
    model3: {
      headline: isPT ? `Design, Tecnologia e Dedicação Humana em ${city}` : `Design, Technology & Human Dedication in ${city}`,
      subheadline: isPT ? `Uma nova perspectiva para quem valoriza discrição, conforto e resultados impecáveis no ${neighborhood}.` : `A refined perspective for those who value discretion, comfort, and uncompromising outcomes in ${neighborhood}.`,
      ctaPrimary: isPT ? "Solicitar Atendimento Exclusivo" : "Request Private Consultation",
      ctaSecondary: isPT ? "Explorar Nossa Filosofia" : "Explore Our Methodology",
      trustBadge: isPT ? `A Arte da Precisão em ${city}` : `The Art of Precision in ${city}`,
      stat1: { value: "100%", label: isPT ? "Foco Individual" : "Individual Focus", sub: isPT ? "Atendimento dedicado" : "Dedicated attention" },
      stat2: { value: `${rating} / 5.0`, label: isPT ? "Avaliação Média" : "Average Rating", sub: isPT ? "Reconhecimento contínuo" : "Continuous excellence" },
      stat3: { value: neighborhood, label: isPT ? "Localização" : "Location", sub: city },
      painPoints: [
        { title: isPT ? "Atendimentos apressados e impessoais" : "Impersonal, factory-line care", desc: isPT ? "A sensação de ser apenas mais um número." : "Feeling like just another file in a busy clinic.", solution: isPT ? "Sessões dedicadas com tempo generoso." : "Dedicated sessions with generous time." }
      ],
      services: [
        { name: isPT ? "Experiência Signature" : "Signature Experience", tagline: isPT ? "O auge da nossa especialidade" : "The pinnacle of our craft", benefits: isPT ? ["Planejamento 360°", "Atendimento direto com especialista"] : ["Full 360° blueprint", "Direct senior specialist care"], featured: true }
      ],
      faq: [
        { question: isPT ? "Qual a localização exata?" : "What is the exact location?", answer: isPT ? `Estamos no coração do ${neighborhood} em ${city}.` : `Located in the heart of ${neighborhood}, ${city}.` }
      ],
      guarantee: {
        title: isPT ? "Protocolo de Cuidado Integral" : "Integrated Care Protocol",
        description: isPT ? `Nosso padrão de qualidade segue as mais rigorosas diretrizes de excelência.` : `Our quality standards adhere to the strictest excellence guidelines.`
      }
    }
  };
}

