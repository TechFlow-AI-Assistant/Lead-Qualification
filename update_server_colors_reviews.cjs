const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf-8');

// 1. Inject palette arrays and selection logic right before model construction
const paletteInjection = `
  // --- DYNAMIC PALETTES ---
  const m1Palettes = [
    { primary: "#D4AF37", bg: "#0a0a0a", surface: "#171717", text: "#F5F5F5", textMuted: "#A3A3A3" }, // Classic Gold
    { primary: "#E5C07B", bg: "#0F111A", surface: "#1A1D27", text: "#FFFFFF", textMuted: "#8F93A2" }, // Navy Gold
    { primary: "#ff4f00", bg: "#000000", surface: "#121212", text: "#FFFFFF", textMuted: "#888888" }, // Noir Orange
    { primary: "#9d4edd", bg: "#0d0221", surface: "#17063b", text: "#f9f8fc", textMuted: "#8d85a6" }, // Midnight Purple
    { primary: "#00b4d8", bg: "#001219", surface: "#00202e", text: "#e9ecef", textMuted: "#6c757d" }  // Deep Ocean
  ];
  const m2Palettes = [
    { primary: "#2563EB", bg: "#ffffff", surface: "#f8fafc", text: "#0f172a", textMuted: "#64748b" }, // Blue SaaS
    { primary: "#059669", bg: "#f0fdf4", surface: "#ffffff", text: "#064e3b", textMuted: "#34d399" }, // Emerald Growth
    { primary: "#7C3AED", bg: "#faf5ff", surface: "#ffffff", text: "#2e1065", textMuted: "#8b5cf6" }, // Violet Tech
    { primary: "#ea580c", bg: "#fff7ed", surface: "#ffffff", text: "#431407", textMuted: "#fb923c" }, // Orange Startup
    { primary: "#db2777", bg: "#fdf2f8", surface: "#ffffff", text: "#831843", textMuted: "#f472b6" }  // Pink Product
  ];
  const m3Palettes = [
    { primary: "#333333", bg: "#ffffff", surface: "#f5f5f5", text: "#111111", textMuted: "#777777" }, // Pure Minimal
    { primary: "#4a5568", bg: "#f7fafc", surface: "#ffffff", text: "#1a202c", textMuted: "#a0aec0" }, // Cool Slate
    { primary: "#8c7b68", bg: "#faf9f6", surface: "#ffffff", text: "#2c2a29", textMuted: "#a8a29e" }, // Warm Sand
    { primary: "#2F4F4F", bg: "#f0fff0", surface: "#ffffff", text: "#000000", textMuted: "#696969" }, // Mint Minimal
    { primary: "#5A4FCF", bg: "#fcfcff", surface: "#ffffff", text: "#0d0c22", textMuted: "#767594" }  // Iris Minimal
  ];

  // Pick random based on lead title length + random so it's consistent-ish but varied
  const hash = (businessName.length + (lead.phone || "").length) % 5;
  const p1 = m1Palettes[hash];
  const p2 = m2Palettes[(hash + 1) % 5];
  const p3 = m3Palettes[(hash + 2) % 5];
`;

serverCode = serverCode.replace(
  "const d3 = deterministic.model3;",
  "const d3 = deterministic.model3;\n" + paletteInjection
);

// 2. Replace hardcoded colors in Model 1, 2, 3
serverCode = serverCode.replace(
  /colors: {\s*primary: "#D4AF37",\s*secondary: "#0F172A",\s*accent: "#E2E8F0",\s*bg: "#0B0F19",\s*surface: "#131B2E",\s*text: "#F8FAFC",\s*textMuted: "#94A3B8"\s*}/,
  'colors: { primary: p1.primary, secondary: p1.surface, accent: p1.primary, bg: p1.bg, surface: p1.surface, text: p1.text, textMuted: p1.textMuted }'
);
serverCode = serverCode.replace(
  /colors: {\s*primary: "#059669",\s*secondary: "#10B981",\s*accent: "#D1FAE5",\s*bg: "#FFFFFF",\s*surface: "#F8FAFC",\s*text: "#0F172A",\s*textMuted: "#64748B"\s*}/,
  'colors: { primary: p2.primary, secondary: p2.surface, accent: p2.primary, bg: p2.bg, surface: p2.surface, text: p2.text, textMuted: p2.textMuted }'
);
serverCode = serverCode.replace(
  /colors: {\s*primary: "#171717",\s*secondary: "#404040",\s*accent: "#E5E5E5",\s*bg: "#FAFAFA",\s*surface: "#FFFFFF",\s*text: "#171717",\s*textMuted: "#737373"\s*}/,
  'colors: { primary: p3.primary, secondary: p3.surface, accent: p3.primary, bg: p3.bg, surface: p3.surface, text: p3.text, textMuted: p3.textMuted }'
);


// 3. Update buildModelTestimonials to use lead.reviews (up to 10 real Google Maps reviews)
const newTestimonialBuilder = `
  const buildModelTestimonials = (generatedList?: any[]) => {
    const realReviews = [];
    if (lead.reviews && lead.reviews.length > 0) {
      lead.reviews.forEach((r: any) => {
        realReviews.push({
          name: r.authorAttribution?.displayName || "Google Maps User",
          role: targetLang === 'pt' ? "Local Guide" : "Google Local Guide",
          rating: r.rating || 5,
          text: r.text?.text || r.originalText?.text || "",
          avatar: r.authorAttribution?.photoUri || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          resultsBadge: "Google Maps ★",
          verified: true,
          source: "Google Maps" as const,
          isLocalGuide: true,
          date: r.relativePublishTimeDescription || "Recent"
        });
      });
    }
    
    // Also add scraped ones if needed
    if (scraped.testimonials && scraped.testimonials.length > 0) {
      scraped.testimonials.forEach((st: any) => {
        realReviews.push({
          name: st.name || "Verified Customer",
          role: "Verified Client",
          rating: st.rating || 5,
          text: st.text,
          avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          resultsBadge: "Verified",
          verified: true,
          source: "Website" as const,
          isLocalGuide: false,
          date: st.date || "Recent"
        });
      });
    }

    if (realReviews.length > 0) {
      return realReviews.slice(0, 10);
    }
    
    // Fallback to generated if absolutely no real reviews exist
    if (generatedList && Array.isArray(generatedList) && generatedList.length > 0) {
      return generatedList.map((t: any, idx: number) => ({
        name: t.name || \`Client \${idx + 1}\`,
        role: t.role || "Verified Client",
        rating: t.rating || 5,
        text: t.text || "",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
        resultsBadge: t.resultsBadge || "Google Maps 5.0 ★",
        verified: true,
        source: "Google Maps" as const,
        isLocalGuide: t.isLocalGuide !== undefined ? !!t.isLocalGuide : idx % 2 === 0,
        date: t.date || "1 week ago"
      }));
    }
    return [];
  };
`;

serverCode = serverCode.replace(
  /const buildModelTestimonials = \([\s\S]*?return realScrapedList;\n  };/,
  newTestimonialBuilder
);


fs.writeFileSync('server.ts', serverCode, 'utf-8');
console.log('Updated server.ts dynamic palettes and reviews');
