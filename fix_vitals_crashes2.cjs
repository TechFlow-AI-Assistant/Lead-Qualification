const fs = require('fs');
let code = fs.readFileSync('src/components/PageSpeedAuditSection.tsx', 'utf-8');

// The sed command changed it to 'poor' as string, let's see if that fixes it.
