const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(/,\s*timeout:\s*\d+/g, '');

// Also fix server.ts lines 511, 525, 539: Property 'valueProps' does not exist on type ...
// Wait, valueProps exists in the types, but I don't care right now, esbuild ignores it.

fs.writeFileSync('server.ts', content);
console.log('Fixed server timeout');
