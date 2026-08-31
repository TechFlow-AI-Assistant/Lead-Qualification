const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf-8');

// Fix 'savings' in PageSpeed diagnostics
const diagRegex = /rawDiagnostics\.push\(\{\n\s*id: "real-audit-passed",\n\s*title: isTier1OrUS \? "Passed Core Audits" : "Passou nas Auditorias Principais",\n\s*description: isTier1OrUS \? "No critical performance bottlenecks detected\." : "Nenhum gargalo crítico detectado\.",\n\s*impact: 'low',\n\s*category: 'performance',\n\s*recommendation: "Keep monitoring metrics\."\n\s*\}\);/g;

const diagReplacement = `rawDiagnostics.push({
         id: "real-audit-passed",
         title: isTier1OrUS ? "Passed Core Audits" : "Passou nas Auditorias Principais",
         description: isTier1OrUS ? "No critical performance bottlenecks detected." : "Nenhum gargalo crítico detectado.",
         impact: 'low',
         category: 'performance',
         recommendation: "Keep monitoring metrics.",
         savings: undefined
      });`;
serverFile = serverFile.replace(diagRegex, diagReplacement);

// Fix 'issues' in mobileFriendliness
const mobileRegex = /mobileFriendliness: \{\n\s*isMobileFriendly: liveScores\.audits\?\.\['viewport'\]\?\.score >= 0\.9,\n\s*viewportConfigured: liveScores\.audits\?\.\['viewport'\]\?\.score >= 0\.9,\n\s*tapTargetsLegible: liveScores\.audits\?\.\['tap-targets'\]\?\.score >= 0\.9,\n\s*\}/g;

const mobileReplacement = `mobileFriendliness: {
      isMobileFriendly: liveScores.audits?.['viewport']?.score >= 0.9,
      viewportConfigured: liveScores.audits?.['viewport']?.score >= 0.9,
      tapTargetsLegible: liveScores.audits?.['tap-targets']?.score >= 0.9,
      issues: []
    }`;
serverFile = serverFile.replace(mobileRegex, mobileReplacement);

fs.writeFileSync('server.ts', serverFile, 'utf-8');
console.log('Fixed TS issues');
