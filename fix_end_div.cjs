const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(/Nota Google'<\/div>/g, "Nota Google'}</div>");
code = code.replace(/Verificado'<\/div>/g, "Verificado'}</div>");
code = code.replace(/Avaliações'<\/div>/g, "Avaliações'}</div>");
code = code.replace(/No Google Maps'<\/div>/g, "No Google Maps'}</div>");

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed div ends');
