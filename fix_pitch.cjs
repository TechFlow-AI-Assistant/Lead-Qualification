const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  `const ui = getDeterministicNicheCopy({ businessName: lead.title, trade: { category: "generic" }, city: lead.city || "City", targetLang: lang } as any);`,
  `const trade = detectDetailedTradeSpecialization(lead.title, lead.category, [], []);
  const nichePhotos = getCuratedNichePhotos(trade);
  const ui = getDeterministicNicheCopy({ 
    businessName: lead.title, 
    trade, 
    city: lead.city || "Miami", 
    neighborhood: lead.neighborhood || lead.city || "Downtown",
    rating: lead.rating || 4.8,
    reviewCount: lead.reviewCount || 120,
    nichePhotos,
    targetLang: lang 
  });`
);

fs.writeFileSync('server.ts', code, 'utf8');
console.log('Fixed pitch params in server.ts.');
