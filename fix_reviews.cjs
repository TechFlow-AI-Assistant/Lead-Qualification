const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');
code = code.replace(/Reviews'<\/div>/g, "Reviews'}</div>");
fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
