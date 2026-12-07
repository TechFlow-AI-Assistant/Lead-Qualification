const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// I'll use a regex to inject the missing fields into model1, model2, and model3 mapping.

code = code.replace(
  /hero: \{ headline: ui\.model1\.headline, subheadline: ui\.model1\.subheadline, heroImage: nichePhotos\.heroLuxury \},/g,
  `hero: { headline: ui.model1.headline, subheadline: ui.model1.subheadline, heroImage: nichePhotos.heroLuxury },
        stat1: (ui.model1 as any).stat1,
        stat2: (ui.model1 as any).stat2,
        stat3: (ui.model1 as any).stat3,
        ctaPrimary: (ui.model1 as any).ctaPrimary,
        ctaSecondary: (ui.model1 as any).ctaSecondary,
        trustBadge: (ui.model1 as any).trustBadge,
        guarantee: (ui.model1 as any).guarantee,`
);

code = code.replace(
  /hero: \{ headline: ui\.model2\.headline, subheadline: ui\.model2\.subheadline, heroImage: nichePhotos\.heroVibrant \},/g,
  `hero: { headline: ui.model2.headline, subheadline: ui.model2.subheadline, heroImage: nichePhotos.heroVibrant },
        stat1: (ui.model2 as any).stat1,
        stat2: (ui.model2 as any).stat2,
        stat3: (ui.model2 as any).stat3,
        ctaPrimary: (ui.model2 as any).ctaPrimary,
        ctaSecondary: (ui.model2 as any).ctaSecondary,
        trustBadge: (ui.model2 as any).trustBadge,
        guarantee: (ui.model2 as any).guarantee,`
);

code = code.replace(
  /hero: \{ headline: ui\.model3\.headline, subheadline: ui\.model3\.subheadline, heroImage: nichePhotos\.heroMinimalist \},/g,
  `hero: { headline: ui.model3.headline, subheadline: ui.model3.subheadline, heroImage: nichePhotos.heroMinimalist },
        stat1: (ui.model3 as any).stat1,
        stat2: (ui.model3 as any).stat2,
        stat3: (ui.model3 as any).stat3,
        ctaPrimary: (ui.model3 as any).ctaPrimary,
        ctaSecondary: (ui.model3 as any).ctaSecondary,
        trustBadge: (ui.model3 as any).trustBadge,
        guarantee: (ui.model3 as any).guarantee,`
);

fs.writeFileSync('server.ts', code);
console.log('Fixed server mapping');
