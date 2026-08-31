const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /hero: \{ headline: ui.model1.headline, subheadline: ui.model1.subheadline \}/,
  'hero: { headline: ui.model1.headline, subheadline: ui.model1.subheadline, heroImage: nichePhotos.heroLuxury },\n        extractedImages: nichePhotos.gallery'
);

code = code.replace(
  /hero: \{ headline: ui.model2.headline, subheadline: ui.model2.subheadline \}/,
  'hero: { headline: ui.model2.headline, subheadline: ui.model2.subheadline, heroImage: nichePhotos.heroVibrant },\n        extractedImages: nichePhotos.gallery'
);

code = code.replace(
  /hero: \{ headline: ui.model3.headline, subheadline: ui.model3.subheadline \}/,
  'hero: { headline: ui.model3.headline, subheadline: ui.model3.subheadline, heroImage: nichePhotos.heroMinimalist },\n        extractedImages: nichePhotos.gallery'
);

fs.writeFileSync('server.ts', code);
console.log('Fixed payload missing images');
