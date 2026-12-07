const fs = require('fs');
let code = fs.readFileSync('src/utils/nicheIntelligence.ts', 'utf8');

const ptModel1Replacement = `model1: {
          headline: \`Excelência Odontológica e Tecnologia no \${neighborhood}\`,
          subheadline: \`Transforme seu sorriso com a equipe mais renomada de \${city}. Tratamentos com precisão digital e conforto absoluto.\`,
          ctaPrimary: "Agendar Avaliação VIP",
          ctaSecondary: "Conhecer Tratamentos",
          trustBadge: \`Eleita Referência em \${city}\`,
          stat1: { value: "5.000+", label: "Sorrisos Transformados", sub: "100% de satisfação" },
          stat2: { value: \`\${rating} ★\`, label: "Avaliação Google", sub: \`\${reviewCount}+ reviews\` },
          stat3: { value: "15+ Anos", label: "Tradição", sub: \`Em \${city}\` },
          guarantee: { title: "Garantia de Qualidade", description: "Todos os nossos materiais são certificados e de alta durabilidade." },`;

const ptModel2Replacement = `model2: {
          headline: \`O Sorriso dos Seus Sonhos Está em \${city}\`,
          subheadline: \`Descubra porque mais de \${reviewCount} pacientes confiam na nossa equipe. Agende sua avaliação e conheça nosso padrão de qualidade.\`,
          ctaPrimary: "Garantir Minha Vaga",
          ctaSecondary: "Falar no WhatsApp",
          trustBadge: \`⚡ Condição Especial no \${neighborhood}\`,
          stat1: { value: "24h", label: "Atendimento Rápido", sub: "Para urgências" },
          stat2: { value: \`\${rating} ★\`, label: "Google", sub: \`\${reviewCount} reviews\` },
          stat3: { value: "100%", label: "Digital", sub: "Sem dor e rápido" },
          guarantee: { title: "Resultados Comprovados", description: "Trabalhamos com previsibilidade digital para você ver o resultado antes." },`;

const ptModel3Replacement = `model3: {
          headline: \`Cuidado Odontológico Premium em \${city}\`,
          subheadline: \`Conforto, tecnologia e estética avançada. Um novo conceito em saúde bucal esperando por você no \${neighborhood}.\`,
          ctaPrimary: "Solicitar Consulta",
          ctaSecondary: "Ver Nossos Especialistas",
          trustBadge: \`Design & Saúde Bucal\`,
          stat1: { value: "Premium", label: "Ambiente SPA", sub: "Conforto total" },
          stat2: { value: \`\${rating} ★\`, label: "Avaliação", sub: \`\${reviewCount} reviews\` },
          stat3: { value: "Top 10", label: "Clínicas de", sub: \`\${city}\` },
          guarantee: { title: "Atenção Exclusiva", description: "Nosso foco é proporcionar uma experiência relaxante e sem traumas." },`;

const enModel1Replacement = `model1: {
        headline: \`Dental Excellence & Technology in \${neighborhood}\`,
        subheadline: \`Transform your smile with \${city}'s most renowned team. Precision treatments with absolute comfort.\`,
        ctaPrimary: "Schedule VIP Consultation",
        ctaSecondary: "Explore Treatments",
        trustBadge: \`Voted #1 in \${city}\`,
        stat1: { value: "5,000+", label: "Smiles Transformed", sub: "100% satisfaction" },
        stat2: { value: \`\${rating} ★\`, label: "Google Rating", sub: \`\${reviewCount}+ reviews\` },
        stat3: { value: "15+ Years", label: "Track Record", sub: \`In \${city}\` },
        guarantee: { title: "Quality Guarantee", description: "All our materials are certified and of the highest durability." },`;

const enModel2Replacement = `model2: {
        headline: \`The Smile of Your Dreams is in \${city}\`,
        subheadline: \`Discover why over \${reviewCount} patients trust our team. Schedule your evaluation and experience our quality standard.\`,
        ctaPrimary: "Claim My Spot",
        ctaSecondary: "Direct WhatsApp",
        trustBadge: \`⚡ Special Offer in \${neighborhood}\`,
        stat1: { value: "24h", label: "Fast Response", sub: "For emergencies" },
        stat2: { value: \`\${rating} ★\`, label: "Google Maps", sub: \`\${reviewCount} reviews\` },
        stat3: { value: "100%", label: "Digital", sub: "Painless & Fast" },
        guarantee: { title: "Proven Results", description: "We use digital predictability so you can see the result before we start." },`;

const enModel3Replacement = `model3: {
        headline: \`Premium Dental Care in \${city}\`,
        subheadline: \`Comfort, technology, and advanced aesthetics. A new concept in oral health waiting for you in \${neighborhood}.\`,
        ctaPrimary: "Request Appointment",
        ctaSecondary: "View Specialists",
        trustBadge: \`Design & Oral Health\`,
        stat1: { value: "Premium", label: "SPA Environment", sub: "Absolute comfort" },
        stat2: { value: \`\${rating} ★\`, label: "Rating", sub: \`\${reviewCount} reviews\` },
        stat3: { value: "Top 10", label: "Clinics in", sub: \`\${city}\` },
        guarantee: { title: "Exclusive Attention", description: "Our focus is to provide a relaxing, trauma-free experience." },`;


code = code.replace(
  /model1: \{\s*headline: \`Excelência Odontológica e Tecnologia no \$\{neighborhood\}\`,\s*subheadline: \`Transforme seu sorriso com a equipe mais renomada de \$\{city\}\. Tratamentos com precisão digital e conforto absoluto\.\`,/g,
  ptModel1Replacement
);

code = code.replace(
  /model2: \{\s*headline: \`O Sorriso dos Seus Sonhos Está em \$\{city\}\`,\s*subheadline: \`Descubra porque mais de \$\{reviewCount\} pacientes confiam na nossa equipe\. Agende sua avaliação e conheça nosso padrão de qualidade\.\`,/g,
  ptModel2Replacement
);

code = code.replace(
  /model3: \{\s*headline: \`Cuidado Odontológico Premium em \$\{city\}\`,\s*subheadline: \`Conforto, tecnologia e estética avançada\. Um novo conceito em saúde bucal esperando por você no \$\{neighborhood\}\.\`,/g,
  ptModel3Replacement
);


code = code.replace(
  /model1: \{\s*headline: \`Dental Excellence & Technology in \$\{neighborhood\}\`,\s*subheadline: \`Transform your smile with \$\{city\}'s most renowned team\. Precision treatments with absolute comfort\.\`,/g,
  enModel1Replacement
);

code = code.replace(
  /model2: \{\s*headline: \`The Smile of Your Dreams is in \$\{city\}\`,\s*subheadline: \`Discover why over \$\{reviewCount\} patients trust our team\. Schedule your evaluation and experience our quality standard\.\`,/g,
  enModel2Replacement
);

code = code.replace(
  /model3: \{\s*headline: \`Premium Dental Care in \$\{city\}\`,\s*subheadline: \`Comfort, technology, and advanced aesthetics\. A new concept in oral health waiting for you in \$\{neighborhood\}\.\`,/g,
  enModel3Replacement
);

fs.writeFileSync('src/utils/nicheIntelligence.ts', code);
console.log('Fixed dental models CTAs and Stats');
