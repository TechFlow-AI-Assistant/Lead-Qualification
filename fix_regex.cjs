const fs = require('fs');
let code = fs.readFileSync('src/utils/nicheIntelligence.ts', 'utf8');

// Fix the default return to generic, and update type
code = code.replace(/\| "contractor";/, '| "contractor"\n  | "generic";');
code = code.replace(/return "hvac";\n}/, 'return "generic";\n}');

// Fix regexes by removing trailing \b
code = code.replace(/\\b\)/g, ')'); 

fs.writeFileSync('src/utils/nicheIntelligence.ts', code);
console.log("Regexes fixed.");
