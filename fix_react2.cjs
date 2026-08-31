const fs = require('fs');

// Fix LivePageRenderer export
let reactCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf-8');
reactCode = reactCode.replace('export default function LivePageRenderer', 'export function LivePageRenderer');
reactCode = reactCode.replace('import { \n  Star, Phone, ShieldCheck, Sparkles, CheckCircle2, ArrowRight, ChevronDown, \n  MapPin, Clock, MessageCircle, Play, Globe, Check\n}', `import { \n  Star, Phone, ShieldCheck, Sparkles, CheckCircle2, ArrowRight, ChevronDown, \n  MapPin, Clock, MessageCircle, Play, Globe, Check, Zap, Flame\n}`);

// For TypeScript, cast model to 'any' when accessing dynamic properties
reactCode = reactCode.replace(/model\.trustBadge/g, '(model as any).trustBadge');
reactCode = reactCode.replace(/model\.stat1/g, '(model as any).stat1');
reactCode = reactCode.replace(/model\.stat2/g, '(model as any).stat2');
reactCode = reactCode.replace(/model\.stat3/g, '(model as any).stat3');

fs.writeFileSync('src/components/LivePageRenderer.tsx', reactCode, 'utf-8');

console.log('Fixed export and TS issues');
