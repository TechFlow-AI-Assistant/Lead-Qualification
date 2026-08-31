const fs = require('fs');
let code = fs.readFileSync('src/components/PageSpeedAuditSection.tsx', 'utf-8');

// Replace all coreWebVitals nested accesses with optional chaining
code = code.replace(/audit\.coreWebVitals\.([a-zA-Z]+)\.value/g, "audit.coreWebVitals?.$1?.value || 'N/A'");
code = code.replace(/audit\.coreWebVitals\.([a-zA-Z]+)\.status/g, "audit.coreWebVitals?.$1?.status || 'poor'");
code = code.replace(/audit\.scores\.([a-zA-Z]+)/g, "audit.scores?.$1 || 0");
code = code.replace(/audit\.speedComparison\.([a-zA-Z]+)/g, "audit.speedComparison?.$1 || 'N/A'");
code = code.replace(/audit\.estimatedConversionLossPercent/g, "(audit.estimatedConversionLossPercent || 0)");
code = code.replace(/audit\.estimatedMonthlyRevenueLost/g, "(audit.estimatedMonthlyRevenueLost || 0)");

fs.writeFileSync('src/components/PageSpeedAuditSection.tsx', code, 'utf-8');
console.log('Fixed optional chaining in PageSpeedAuditSection.tsx');
