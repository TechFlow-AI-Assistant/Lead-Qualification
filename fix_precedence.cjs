const fs = require('fs');
let code = fs.readFileSync('src/components/PageSpeedAuditSection.tsx', 'utf8');

code = code.replace(
  '{audit.scores?.performance || 0 >= 90 ? (isEnglish ? \'Excellent\' : \'Excelente\') : audit.scores?.performance || 0 >= 50',
  '{(audit.scores?.performance || 0) >= 90 ? (isEnglish ? \'Excellent\' : \'Excelente\') : (audit.scores?.performance || 0) >= 50'
);

code = code.replace(
  '{audit.scores?.seo || 0 >= 90 ?',
  '{(audit.scores?.seo || 0) >= 90 ?'
);

code = code.replace(
  '{audit.scores?.accessibility || 0 >= 90 ?',
  '{(audit.scores?.accessibility || 0) >= 90 ?'
);

code = code.replace(
  '{audit.scores?.bestPractices || 0 >= 85 ?',
  '{(audit.scores?.bestPractices || 0) >= 85 ?'
);

fs.writeFileSync('src/components/PageSpeedAuditSection.tsx', code);
console.log('Fixed precedence bugs');
