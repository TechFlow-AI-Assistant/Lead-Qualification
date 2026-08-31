const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf-8');

const regex = /businessImpact: \{\n\s*estimatedConversionLossPercent,\n\s*estimatedMonthlyRevenueLost,\n\s*currency: isTier1OrUS \? "USD" : "BRL",\n\s*market: isTier1OrUS \? "US\/Tier 1" : "Brazil",\n\s*impactMessage: isTier1OrUS\n\s*\? `At \$\{perfScore\}\/100 performance, \$\{hostname\} is losing an estimated \$\{estimatedConversionLossPercent\}% of mobile ad clicks, costing ~\$\$\{estimatedMonthlyRevenueLost\} USD monthly in leaked high-ticket leads\.`\n\s*: `Com \$\{perfScore\}\/100 de performance, \$\{hostname\} perde cerca de \$\{estimatedConversionLossPercent\}% dos cliques de anúncios, vazando ~R\$\$\{estimatedMonthlyRevenueLost\} BRL por mês em orçamentos\.`\n\s*\}/g;

const replacement = `estimatedConversionLossPercent,
    estimatedMonthlyRevenueLost,
    speedComparison: {
      currentLoadTime: \`\${(liveScores.audits?.['speed-index']?.numericValue / 1000 || 5.2).toFixed(1)}s\`,
      potentialLoadTime: "1.2s",
      speedBoostMultiplier: "4x"
    }`;

serverFile = serverFile.replace(regex, replacement);
fs.writeFileSync('server.ts', serverFile, 'utf-8');
console.log('Fixed businessImpact -> root level');
