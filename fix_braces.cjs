const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(/''\">/g, "''}\">");
code = code.replace(/✨'<\/div>/g, "✨'}<\/div>");

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed braces');
