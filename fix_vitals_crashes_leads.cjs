const fs = require('fs');
let code = fs.readFileSync('src/components/LeadSearchSection.tsx', 'utf-8');

code = code.replace(/lead\.auditResult\.coreWebVitals\.([a-zA-Z]+)\.value/g, "lead.auditResult.coreWebVitals?.$1?.value || 'N/A'");
code = code.replace(/lead\.auditResult\.scores\.([a-zA-Z]+)/g, "(lead.auditResult.scores?.$1 || 0)");

fs.writeFileSync('src/components/LeadSearchSection.tsx', code, 'utf-8');
console.log('Fixed optional chaining in LeadSearchSection.tsx');
