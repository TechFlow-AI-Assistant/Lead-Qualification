const fs = require('fs');
let typesCode = fs.readFileSync('src/types.ts', 'utf-8');

typesCode = typesCode.replace(
  "proposalStatus: 'not_contacted' | 'analyzed' | 'pitch_ready' | 'contacted' | 'closed';",
  "proposalStatus: 'not_contacted' | 'analyzed' | 'pitch_ready' | 'contacted' | 'closed';\n  reviews?: any[];"
);

fs.writeFileSync('src/types.ts', typesCode, 'utf-8');
console.log('Updated types');
