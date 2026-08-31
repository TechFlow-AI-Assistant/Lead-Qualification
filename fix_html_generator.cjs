const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

// Replace model interpolations that are undefined
code = code.replace(/\$\{model\.trustBadge\}/g, "${ui.headerBadge}");
code = code.replace(/\$\{model\.guarantee\?\.title\}/g, "${ui.formSuccessTitle}");
code = code.replace(/\$\{model\.guarantee\?\.description\}/g, "${ui.formSuccessDesc}");

code = code.replace(/\$\{model\.stat1\?\.value\}/g, "100%");
code = code.replace(/\$\{model\.stat1\?\.label\}/g, "${isEN ? 'Satisfaction' : 'Satisfação'}");
code = code.replace(/\$\{model\.stat1\?\.sub\}/g, "${isEN ? 'Guaranteed' : 'Garantida'}");

code = code.replace(/\$\{model\.stat2\?\.value\}/g, "${lead.rating || '4.8'}");
code = code.replace(/\$\{model\.stat2\?\.label\}/g, "${isEN ? 'Google Rating' : 'Nota Google'}");
code = code.replace(/\$\{model\.stat2\?\.sub\}/g, "${isEN ? 'Verified' : 'Verificado'}");

code = code.replace(/\$\{model\.stat3\?\.value\}/g, "${lead.reviewCount || '150+'}");
code = code.replace(/\$\{model\.stat3\?\.label\}/g, "${isEN ? 'Reviews' : 'Avaliações'}");
code = code.replace(/\$\{model\.stat3\?\.sub\}/g, "${isEN ? 'On Google Maps' : 'No Google Maps'}");

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code, 'utf8');
console.log('Fixed undefined interpolations.');
