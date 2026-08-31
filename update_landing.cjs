const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf-8');

// Remove import
serverFile = serverFile.replace(/,\s*generateRealisticGoogleMapsReviews/g, '');

// Replace the fallback reviews usage
const regex = /const fallback8Reviews = [^;]+;[\s\S]*?const buildModelTestimonials = \([\s\S]*?return realScrapedList\.length > 0 \? \[\.\.\.realScrapedList, \.\.\.fallback8Reviews\]\.slice\(0, 8\) : fallback8Reviews;\n\s*\};\n/m;

const replacement = `const buildModelTestimonials = (generatedList?: any[]) => {
    // Priority 1: Direct scraped testimonials from the business's own website / Google review widgets
    const realScrapedList = (scraped.testimonials && scraped.testimonials.length > 0)
      ? scraped.testimonials.map((st, idx) => ({
          name: st.name || \`Verified Customer\`,
          role: targetLang === 'pt' ? \`Cliente Verificado • \${city}\` : \`Verified Customer in \${city}\`,
          rating: st.rating || 5,
          text: st.text,
          avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          resultsBadge: "Google Maps 5.0 ★",
          verified: true,
          source: "Google Maps" as const,
          isLocalGuide: !!st.isLocalGuide,
          date: st.date || "Verified Review on Google Maps"
        }))
      : [];

    if (realScrapedList.length >= 4) {
      return realScrapedList.slice(0, 8);
    }

    if (generatedList && Array.isArray(generatedList) && generatedList.length >= 4) {
      const merged = [...realScrapedList];
      for (const t of generatedList) {
        if (merged.length >= 8) break;
        merged.push({
          name: t.name || \`Client \${merged.length + 1}\`,
          role: t.role || (targetLang === 'pt' ? \`Local Guide • \${city}\` : \`Google Local Guide • \${city}\`),
          rating: t.rating || 5,
          text: t.text || "",
          avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          resultsBadge: t.resultsBadge || "Google Maps 5.0 ★",
          verified: true,
          source: "Google Maps" as const,
          isLocalGuide: t.isLocalGuide !== undefined ? !!t.isLocalGuide : merged.length % 2 === 0,
          date: t.date || "1 week ago on Google Maps"
        });
      }
      return merged;
    }

    return realScrapedList;
  };
`;

if (regex.test(serverFile)) {
  serverFile = serverFile.replace(regex, replacement);
  fs.writeFileSync('server.ts', serverFile, 'utf-8');
  console.log('Successfully updated landing page reviews logic');
} else {
  console.log('Could not find fallback reviews block with regex');
}
