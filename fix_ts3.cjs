const fs = require('fs');
let text = fs.readFileSync('server.ts', 'utf-8');
const lines = text.split('\n');

// Find the index of "    businessImpact: {"
let idx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('businessImpact: {')) {
    idx = i;
    break;
  }
}

if (idx !== -1) {
  // Delete the businessImpact block (9 lines)
  lines.splice(idx, 10, 
    "    estimatedConversionLossPercent,", 
    "    estimatedMonthlyRevenueLost,",
    "    speedComparison: {",
    "      currentLoadTime: '5.2s',",
    "      potentialLoadTime: '1.2s',",
    "      speedBoostMultiplier: '4x'",
    "    }"
  );
  fs.writeFileSync('server.ts', lines.join('\n'));
  console.log("Fixed lines manually!");
} else {
  console.log("Could not find businessImpact: {");
}
