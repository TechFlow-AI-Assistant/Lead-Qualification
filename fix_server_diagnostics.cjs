const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const dummyDiagnostics = `
        diagnostics: [
          {
            id: 'render-blocking-resources',
            title: 'Recursos bloqueadores de renderização',
            description: 'Scripts e CSS estão atrasando o primeiro desenho da página.',
            impact: 'critical',
            category: 'performance',
            recommendation: 'Use o modelo UAU (arquitetura sem bloqueios).',
            savings: '1.2s'
          },
          {
            id: 'unused-javascript',
            title: 'JavaScript não utilizado',
            description: 'Pacotes pesados estão travando a thread principal no mobile.',
            impact: 'high',
            category: 'performance',
            recommendation: 'Substitua por React minimalista (Incluso no UAU).',
            savings: '0.8s'
          },
          {
            id: 'unoptimized-images',
            title: 'Imagens não otimizadas (Falta WebP)',
            description: 'As imagens estão pesadas e consumindo banda desnecessária.',
            impact: 'high',
            category: 'performance',
            recommendation: 'Implemente WebP e lazy-loading nativo.',
            savings: '1.4MB'
          }
        ]`;

code = code.replace(/estimatedMonthlyRevenueLost: 2500\n\s+\};/g, "estimatedMonthlyRevenueLost: 2500,\n" + dummyDiagnostics + "\n      };");
code = code.replace(/estimatedMonthlyRevenueLost: 3200\n\s+\};/g, "estimatedMonthlyRevenueLost: 3200,\n" + dummyDiagnostics + "\n  };");

fs.writeFileSync('server.ts', code, 'utf-8');
console.log('Fixed PageSpeed audit diagnostics in server.ts');
