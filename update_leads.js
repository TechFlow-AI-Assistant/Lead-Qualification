const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf-8');

const regex = /app\.post\("\/api\/leads\/search",\s*async\s*\(req:\s*Request,\s*res:\s*Response\)\s*=>\s*\{([\s\S]*?)\/\/\s*Always\s*run\s*Phone\s*Type/m;

const replacement = `app.post("/api/leads/search", async (req: Request, res: Response) => {
  try {
    const filters: SearchFilters = req.body.filters || {
      country: "USA",
      category: "HVAC & Home Services",
      city: "Dallas",
      state: "TX",
      neighborhood: "",
      query: "",
      onlyWithWebsite: false,
      onlyWithoutWebsite: false,
      minRating: 4.0,
      minReviews: 10,
      radiusKm: 15,
      language: "en"
    };

    const count = Math.min(20, Math.max(5, req.body.count || 20));
    const excludedIds = req.body.excludedIds || [];

    const isUS = !filters.country ||
      filters.country.toUpperCase() === "USA" ||
      filters.country.toUpperCase() === "EUA" ||
      filters.country.toLowerCase().includes("united states") ||
      filters.country.toLowerCase().includes("estados unidos") ||
      filters.country.toLowerCase().includes("us");

    const countryClean = isUS ? "USA" : "Brasil";
    const languageCode = isUS ? "en-US" : "pt-BR";
    const regionCode = isUS ? "US" : "BR";
    filters.country = countryClean;

    let leads: Lead[] = [];

    // 1. Real Google Maps Places API (New)
    const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (googleMapsApiKey) {
      try {
        const queryTerm = \`\${filters.category} in \${filters.neighborhood ? filters.neighborhood + ', ' : ''}\${filters.city} \${filters.state || ''} \${countryClean}\`;
        
        const fieldMask = "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,places.addressComponents";

        const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": googleMapsApiKey,
            "X-Goog-FieldMask": fieldMask
          },
          body: JSON.stringify({
            textQuery: queryTerm,
            languageCode: languageCode,
            regionCode: regionCode,
            maxResultCount: count
          })
        });

        if (!response.ok) {
          const errorData = await response.text();
          throw new Error(\`Google Maps API Error: \${response.status} - \${errorData}\`);
        }

        const data = await response.json();

        if (data.places && data.places.length > 0) {
          const parsed = data.places.map((place: any, idx: number) => {
            const hasWeb = !!place.websiteUri;
            
            let city = filters.city;
            let state = filters.state;
            let neighborhood = filters.neighborhood;

            if (place.addressComponents) {
               const cityComp = place.addressComponents.find((c: any) => c.types.includes("locality") || c.types.includes("administrative_area_level_2"));
               if (cityComp) city = cityComp.longText;
               
               const stateComp = place.addressComponents.find((c: any) => c.types.includes("administrative_area_level_1"));
               if (stateComp) state = stateComp.shortText;
               
               const neighborhoodComp = place.addressComponents.find((c: any) => c.types.includes("sublocality") || c.types.includes("neighborhood"));
               if (neighborhoodComp) neighborhood = neighborhoodComp.longText;
            }

            const title = place.displayName?.text || \`\${filters.category} Business\`;
            const phone = place.internationalPhoneNumber || place.nationalPhoneNumber || "";
            const uniqueId = \`gm_api_\${place.id || Date.now()}_\${idx}\`;
            const mapsQuery = encodeURIComponent(\`\${title}, \${city}, \${state}\`);

            return {
              id: uniqueId,
              title: title,
              category: filters.category,
              address: place.formattedAddress || \`\${city}, \${state}\`,
              city: city,
              neighborhood: neighborhood || "Local District",
              state: state,
              country: countryClean,
              phone: phone,
              website: hasWeb ? place.websiteUri : null,
              hasWebsite: hasWeb,
              rating: place.rating || 0,
              reviewCount: place.userRatingCount || 0,
              googleMapsUrl: \`https://www.google.com/maps/search/?api=1&query=\${mapsQuery}&query_place_id=\${place.id || ''}\`,
              placeId: place.id,
              status: place.businessStatus === "OPERATIONAL" ? "open_now" : "closed",
              searchDate: new Date().toISOString(),
              auditStatus: "pending" as const,
              proposalStatus: "not_contacted" as const,
            };
          });

          // Apply post-filters
          if (filters.onlyWithoutWebsite) {
            leads = parsed.filter((l: Lead) => !l.hasWebsite);
          } else if (filters.onlyWithWebsite) {
            leads = parsed.filter((l: Lead) => l.hasWebsite);
          } else {
            leads = parsed;
          }
          
          // Exclude already loaded IDs
          leads = leads.filter((l: Lead) => !excludedIds.includes(l.id));
        }
      } catch (e: any) {
        console.error("Erro na API do Google Maps:", e);
        throw e;
      }
    } else {
       console.warn("GOOGLE_MAPS_API_KEY não configurada.");
    }

    // 2. No Mock Data Fallback - STRICT REAL DATA ENFORCEMENT
    if (leads.length === 0) {
      if (!googleMapsApiKey) {
        throw new Error(
          "A chave GOOGLE_MAPS_API_KEY não foi configurada nos Secrets. Configure a chave para extrair dados reais do Maps."
        );
      } else {
        throw new Error(
          "Nenhum lead REAL encontrado para estes filtros via Google Maps API. Tente expandir a busca, mudar a categoria ou desmarcar filtros restritivos (ex: 'Sem Website')."
        );
      }
    }

    // Always run Phone Type`;

serverFile = serverFile.replace(regex, replacement);
fs.writeFileSync('server.ts', serverFile, 'utf-8');
console.log('Updated server.ts successfully');
