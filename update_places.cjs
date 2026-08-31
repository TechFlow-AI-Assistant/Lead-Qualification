const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf-8');

// 1. Update fieldMask
serverCode = serverCode.replace(
  'const fieldMask = "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,places.addressComponents";',
  'const fieldMask = "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,places.addressComponents,places.reviews";'
);

// 2. Parse reviews
serverCode = serverCode.replace(
  'proposalStatus: "not_contacted" as const,\n            };',
  'proposalStatus: "not_contacted" as const,\n              reviews: place.reviews || [],\n            };'
);

fs.writeFileSync('server.ts', serverCode, 'utf-8');
console.log('Updated places API call');
