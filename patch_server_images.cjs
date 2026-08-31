const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const scrapeLogic = `
  // Try to scrape actual images from the lead's website
  let extractedImages = [];
  if (lead.website) {
    try {
      const url = lead.website.startsWith('http') ? lead.website : 'https://' + lead.website;
      const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 8000 }).catch(() => null);
      if (response && response.ok) {
        const html = await response.text();
        const $ = cheerio.load(html);
        $('img').each((i, el) => {
          let src = $(el).attr('src') || $(el).attr('data-src');
          if (src && !src.startsWith('data:') && src.length > 10) {
            if (src.startsWith('//')) src = 'https:' + src;
            else if (src.startsWith('/')) src = new URL(src, url).href;
            
            // basic filter for likely content images, not tracking pixels
            if (!src.includes('pixel') && !src.includes('tracker') && !src.toLowerCase().endsWith('.svg')) {
              extractedImages.push(src);
            }
          }
        });
      }
    } catch (e) {
      console.log('Error scraping lead images:', e.message);
    }
  }
  // Dedup and take up to 8 images
  extractedImages = [...new Set(extractedImages)].slice(0, 8);
  if (extractedImages.length > 0) {
    nichePhotos.gallery = extractedImages;
    nichePhotos.heroLuxury = extractedImages[0] || nichePhotos.heroLuxury;
    nichePhotos.heroVibrant = extractedImages[0] || nichePhotos.heroVibrant;
    nichePhotos.heroMinimalist = extractedImages[0] || nichePhotos.heroMinimalist;
  }
`;

code = code.replace(
  /const nichePhotos = getCuratedNichePhotos\(trade\);/,
  `const nichePhotos = getCuratedNichePhotos(trade);\n${scrapeLogic}`
);

fs.writeFileSync('server.ts', code);
console.log('Patched server.ts with image scraping');
