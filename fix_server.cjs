const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const replacement = `
    models: {
      model1: {
        id: "model1",
        name: "Elite Authority & High-Ticket",
        styleTagline: "Luxury Dark Canvas",
        language: lang,
        colors: { primary: "#D4AF37", bg: "#0B0F19", surface: "#131B2E", text: "#F8FAFC", textMuted: "#94A3B8" },
        hero: { headline: ui.model1.headline, subheadline: ui.model1.subheadline },
        uiLabels: ui.uiLabels,
        services: ui.model1.services,
        painPoints: ui.model1.painPoints,
        valueProps: ui.model1.valueProps,
        faq: ui.model1.faq
      },
      model2: {
        id: "model2",
        name: "Hyper-Conversion Engine",
        styleTagline: "Vibrant Growth Design",
        language: lang,
        colors: { primary: "#2563EB", bg: "#ffffff", surface: "#f8fafc", text: "#0f172a", textMuted: "#64748b" },
        hero: { headline: ui.model2.headline, subheadline: ui.model2.subheadline },
        uiLabels: ui.uiLabels,
        services: ui.model2.services,
        painPoints: ui.model2.painPoints,
        valueProps: ui.model2.valueProps,
        faq: ui.model2.faq
      },
      model3: {
        id: "model3",
        name: "Minimalist Scandinavian Elegance",
        styleTagline: "Editorial Minimalism",
        language: lang,
        colors: { primary: "#333333", bg: "#ffffff", surface: "#f5f5f5", text: "#111111", textMuted: "#777777" },
        hero: { headline: ui.model3.headline, subheadline: ui.model3.subheadline },
        uiLabels: ui.uiLabels,
        services: ui.model3.services,
        painPoints: ui.model3.painPoints,
        valueProps: ui.model3.valueProps,
        faq: ui.model3.faq
      }
    },
`;

code = code.replace(/models:\s*\{[\s\S]*?benchmarks:/, replacement.trim() + '\n    ,\n    benchmarks:');

fs.writeFileSync('server.ts', code, 'utf8');
console.log('Fixed server.ts models mapping.');
