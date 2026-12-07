const fs = require('fs');
let code = fs.readFileSync('src/components/PageSpeedAuditSection.tsx', 'utf8');
code = code.replace(
  '<span>{selectedLead.website}</span>',
  '<span>{(() => { try { return new URL(selectedLead.website).hostname; } catch(e) { return selectedLead.website.split("?")[0]; } })()}</span>'
);
fs.writeFileSync('src/components/PageSpeedAuditSection.tsx', code);
console.log('Fixed pagespeed url');
