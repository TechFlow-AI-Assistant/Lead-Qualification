const fs = require('fs');
let content = fs.readFileSync('src/utils/nicheIntelligence.ts', 'utf8');

const startIdx = content.indexOf('if (trade === "dental") {');
const endIdx = content.indexOf('// General Fallback', startIdx);

if (startIdx !== -1 && endIdx !== -1) {
  const dentalBlock = content.substring(startIdx, endIdx);
  
  // Create a new dental block for getCuratedValueProps
  const newDentalProps = `if (trade === "dental") {
    if (isPT) {
      return [
        { title: "Tecnologia Odontológica 3D", desc: "Diagnóstico preciso e indolor na primeira visita", icon: "Monitor" },
        { title: "Materiais Biocompatíveis", desc: "Durabilidade e estética natural superior", icon: "Sparkles" },
        { title: "Estúdio Fotográfico Integrado", desc: "Planejamento digital do seu novo sorriso", icon: "Camera" },
        { title: "Ambiente SPA Sensorial", desc: "Conforto absoluto para reduzir ansiedade", icon: "ShieldCheck" },
        { title: "Mestres e Doutores", desc: "Especialistas renomados cuidando de você", icon: "Award" }
      ];
    }
    return [
      { title: "3D Dental Technology", desc: "Precise and painless diagnosis on first visit", icon: "Monitor" },
      { title: "Biocompatible Materials", desc: "Superior durability and natural aesthetics", icon: "Sparkles" },
      { title: "Integrated Photo Studio", desc: "Digital planning of your new smile", icon: "Camera" },
      { title: "Sensory SPA Environment", desc: "Absolute comfort to reduce anxiety", icon: "ShieldCheck" },
      { title: "Masters & Doctors", desc: "Renowned specialists caring for you", icon: "Award" }
    ];
  }
  
  `;

  // Replace old block with new props
  content = content.substring(0, startIdx) + newDentalProps + content.substring(endIdx);
  
  // Now find getDeterministicNicheCopy
  const copyStartIdx = content.indexOf('export function getDeterministicNicheCopy');
  const hvacIdx = content.indexOf('if (trade === "hvac") {', copyStartIdx);
  
  // Insert dentalBlock right before hvacIdx
  content = content.substring(0, hvacIdx) + dentalBlock + content.substring(hvacIdx);
  
  fs.writeFileSync('src/utils/nicheIntelligence.ts', content);
  console.log('Fixed dental block');
} else {
  console.log('Could not find boundaries');
}
