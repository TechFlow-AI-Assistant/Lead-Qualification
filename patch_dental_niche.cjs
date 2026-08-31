const fs = require('fs');
let code = fs.readFileSync('src/utils/nicheIntelligence.ts', 'utf8');

const dentalCopy = `
  if (trade === "dental") {
    if (isPT) {
      return {
        uiLabels: {
          exclusiveServiceBar: \`Odontologia Premium em \${city} • Avaliação Prioritária\`,
          headerBadge: "Referência em Saúde Bucal",
          scheduleVip: "Agendar Avaliação VIP",
          reviewsLabel: "avaliações no Google Maps",
          servicesTitle: "Tratamentos Odontológicos Especializados",
          servicesSub: "Nossas Especialidades",
          checkPricing: "Falar com Nossa Recepção",
          calculatorTitle: "Agende sua Consulta de Forma Rápida",
          calculatorDesc: "Não deixe sua saúde bucal para depois. Nossa equipe de especialistas está pronta para te atender com o mais alto padrão tecnológico.",
          calculatorCta: "Agendar pelo WhatsApp",
          calculatorSavings: "✨ Ambientes climatizados, equipamentos de última geração e atendimento humanizado.",
          testimonialsTitle: "8 Motivos para Sorrir Conosco (Avaliações Google Maps)",
          faqTitle: "Dúvidas Frequentes sobre Nossos Tratamentos",
          formTitle: "Solicitar Contato da Clínica",
          formSub: "Deixe seus dados e nossa equipe entrará em contato em minutos.",
          formNameLabel: "Seu Nome Completo",
          formNamePlaceholder: "Ex: Maria Silva",
          formPhoneLabel: "WhatsApp / Celular",
          formPhonePlaceholder: "(00) 00000-0000",
          formSubmit: "Solicitar Contato",
          formSecurity: "Seus dados estão protegidos.",
          formSuccessTitle: "Contato Recebido!",
          formSuccessDesc: "Nossa equipe de recepção falará com você em breve.",
          formSuccessCta: "Voltar para o site",
          urgencyBar: \`⚡ Vagas limitadas na agenda desta semana em \${neighborhood}\`,
          footerRights: \`© \${new Date().getFullYear()} \${businessName}. Todos os direitos reservados.\`,
          rightsReserved: "Todos os direitos reservados."
        },
        model1: {
          headline: \`Excelência Odontológica e Tecnologia no \${neighborhood}\`,
          subheadline: \`Transforme seu sorriso com a equipe mais renomada de \${city}. Tratamentos com precisão digital e conforto absoluto.\`,
          services: [
            { name: "Implantes & Próteses", tagline: "Sorriso Completo e Seguro", benefits: ["Tecnologia 3D", "Materiais Biocompatíveis"], featured: true },
            { name: "Estética & Lentes de Contato", tagline: "Harmonia e Brilho", benefits: ["Design Digital", "Resultados Naturais"], featured: false },
            { name: "Ortodontia & Invisíveis", tagline: "Alinhamento Discreto", benefits: ["Aparelhos Transparentes", "Tratamento Acelerado"], featured: false }
          ],
          painPoints: [
            { title: "Medo de dor e desconforto?", desc: "Tratamentos antigos causavam trauma e longas recuperações.", solution: "Usamos anestesia computadorizada e protocolos de conforto extremo." }
          ],
          valueProps: [
            { title: "Especialistas Mestres", desc: "Equipe altamente qualificada" },
            { title: "Tecnologia Digital", desc: "Precisão em cada etapa" },
            { title: "Atendimento Humanizado", desc: "Foco no seu bem-estar" }
          ],
          faq: [
            { question: "Aceitam convênios?", answer: "Trabalhamos com consultas particulares para garantir o mais alto nível de atenção, mas emitimos notas para reembolso." }
          ]
        },
        model2: {
          headline: \`O Sorriso dos Seus Sonhos Está em \${city}\`,
          subheadline: \`Descubra porque mais de \${reviewCount} pacientes confiam na nossa equipe. Agende sua avaliação e conheça nosso padrão de qualidade.\`,
          services: [
            { name: "Reabilitação Oral", tagline: "Função e Estética", benefits: ["Planejamento Integrado", "Devolve a Mastigação"], featured: true },
            { name: "Clareamento a Laser", tagline: "Brilho Imediato", benefits: ["Sessão Única", "Sem Sensibilidade"], featured: false }
          ],
          painPoints: [
            { title: "Insatisfeito com seu sorriso?", desc: "Esconder os dentes afeta sua autoestima e confiança profissional.", solution: "Oferecemos um planejamento digital para você ver o resultado antes mesmo de começar." }
          ],
          valueProps: [
            { title: "Avaliação Detalhada", desc: "Check-up fotográfico e raio-x" },
            { title: "Materiais Premium", desc: "Maior durabilidade" }
          ],
          faq: [
            { question: "Quanto tempo dura um tratamento?", answer: "Varia conforme a complexidade, mas utilizamos tecnologia para acelerar o processo sem perder a qualidade." }
          ]
        },
        model3: {
          headline: \`Cuidado Odontológico Premium em \${city}\`,
          subheadline: \`Conforto, tecnologia e estética avançada. Um novo conceito em saúde bucal esperando por você no \${neighborhood}.\`,
          services: [
            { name: "Odontologia Preventiva", tagline: "Saúde Contínua", benefits: ["Limpeza Profunda", "Prevenção de Cáries"], featured: true }
          ],
          painPoints: [
            { title: "Ambientes clínicos estressantes?", desc: "Muitas pessoas evitam o dentista pelo ambiente frio e barulhento.", solution: "Nossa clínica foi desenhada como um spa: aromas, música ambiente e total relaxamento." }
          ],
          valueProps: [
            { title: "Design Sensorial", desc: "Ambiente que reduz a ansiedade" }
          ],
          faq: [
            { question: "Como funciona a primeira consulta?", answer: "Faremos uma anamnese completa, fotografias iniciais e discutiremos seus desejos para construir o plano ideal." }
          ]
        }
      };
    }

    return {
      uiLabels: {
        exclusiveServiceBar: \`Premium Dental Care in \${city} • Priority Scheduling\`,
        headerBadge: "Top Tier Dental Authority",
        scheduleVip: "Schedule VIP Consultation",
        reviewsLabel: "verified reviews on Google Maps",
        servicesTitle: "Specialized Dental Treatments",
        servicesSub: "Our Specialties",
        checkPricing: "Speak with our Concierge",
        calculatorTitle: "Schedule Your Visit Quickly",
        calculatorDesc: "Don't postpone your oral health. Our team of specialists is ready to serve you with the highest technological standards.",
        calculatorCta: "Book via WhatsApp",
        calculatorSavings: "✨ Climate-controlled environments, state-of-the-art equipment, and personalized care.",
        testimonialsTitle: "8 Reasons to Smile with Us (Google Maps Reviews)",
        faqTitle: "Frequently Asked Questions",
        formTitle: "Request Clinic Contact",
        formSub: "Leave your details and our team will contact you in minutes.",
        formNameLabel: "Full Name",
        formNamePlaceholder: "e.g. John Doe",
        formPhoneLabel: "Phone Number",
        formPhonePlaceholder: "(555) 000-0000",
        formSubmit: "Request Contact",
        formSecurity: "Your data is strictly confidential.",
        formSuccessTitle: "Contact Received!",
        formSuccessDesc: "Our reception team will reach out to you shortly.",
        formSuccessCta: "Return to site",
        urgencyBar: \`⚡ Limited priority openings available this week in \${neighborhood}!\`,
        footerRights: \`© \${new Date().getFullYear()} \${businessName}. All rights reserved.\`,
        rightsReserved: "All rights reserved."
      },
      model1: {
        headline: \`Dental Excellence & Technology in \${neighborhood}\`,
        subheadline: \`Transform your smile with \${city}'s most renowned team. Precision treatments with absolute comfort.\`,
        services: [
          { name: "Implants & Prosthetics", tagline: "Secure & Complete Smile", benefits: ["3D Technology", "Biocompatible Materials"], featured: true },
          { name: "Cosmetic Dentistry & Veneers", tagline: "Harmony & Brilliance", benefits: ["Digital Design", "Natural Results"], featured: false },
          { name: "Orthodontics & Clear Aligners", tagline: "Discreet Alignment", benefits: ["Invisible Braces", "Accelerated Treatment"], featured: false }
        ],
        painPoints: [
          { title: "Fear of pain and discomfort?", desc: "Old treatments caused trauma and long recoveries.", solution: "We use computerized anesthesia and extreme comfort protocols." }
        ],
        valueProps: [
          { title: "Master Specialists", desc: "Highly qualified team" },
          { title: "Digital Technology", desc: "Precision at every step" },
          { title: "Compassionate Care", desc: "Focused on your well-being" }
        ],
        faq: [
          { question: "Do you accept insurance?", answer: "We work with private consultations to ensure the highest level of care, but we provide all necessary documentation for out-of-network reimbursement." }
        ]
      },
      model2: {
        headline: \`The Smile of Your Dreams is in \${city}\`,
        subheadline: \`Discover why over \${reviewCount} patients trust our team. Schedule your evaluation and experience our quality standard.\`,
        services: [
          { name: "Full Mouth Rehabilitation", tagline: "Function & Aesthetics", benefits: ["Integrated Planning", "Restores Chewing"], featured: true },
          { name: "Laser Teeth Whitening", tagline: "Immediate Brilliance", benefits: ["Single Session", "Zero Sensitivity"], featured: false }
        ],
        painPoints: [
          { title: "Dissatisfied with your smile?", desc: "Hiding your teeth affects your self-esteem and professional confidence.", solution: "We offer digital smile planning so you can see the results before we even start." }
        ],
        valueProps: [
          { title: "Detailed Evaluation", desc: "Photographic check-up & X-rays" },
          { title: "Premium Materials", desc: "Maximum durability" }
        ],
        faq: [
          { question: "How long does treatment take?", answer: "It varies based on complexity, but we utilize advanced technology to safely accelerate the process without compromising quality." }
        ]
      },
      model3: {
        headline: \`Premium Dental Care in \${city}\`,
        subheadline: \`Comfort, technology, and advanced aesthetics. A new concept in oral health waiting for you in \${neighborhood}.\`,
        services: [
          { name: "Preventive Dentistry", tagline: "Continuous Health", benefits: ["Deep Cleaning", "Cavity Prevention"], featured: true }
        ],
        painPoints: [
          { title: "Stressful clinical environments?", desc: "Many avoid the dentist due to cold, noisy atmospheres.", solution: "Our clinic is designed like a spa: soothing aromas, ambient music, and total relaxation." }
        ],
        valueProps: [
          { title: "Sensory Design", desc: "Anxiety-reducing environment" }
        ],
        faq: [
          { question: "What happens at the first visit?", answer: "We perform a comprehensive exam, initial photography, and discuss your goals to build the ideal plan." }
        ]
      }
    };
  }
`;

code = code.replace(
  /\/\/ General Fallback/,
  dentalCopy + '\n  // General Fallback'
);

fs.writeFileSync('src/utils/nicheIntelligence.ts', code);
console.log('Patched nicheIntelligence.ts with dental copy');
