const fs = require('fs');

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = dir + '/' + file;
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;
            
            if (content.includes('lead.auditResult?.scores.performance')) {
                content = content.replace(/lead\.auditResult\?\.scores\.performance/g, 'lead.auditResult?.scores?.performance');
                modified = true;
            }
            
            if (content.includes('lead.auditResult?.coreWebVitals.lcp.value')) {
                content = content.replace(/lead\.auditResult\?\.coreWebVitals\.lcp\.value/g, 'lead.auditResult?.coreWebVitals?.lcp?.value');
                modified = true;
            }
            
            if (content.includes('auditResult.scores.performance')) {
                content = content.replace(/auditResult\.scores\.performance/g, 'auditResult?.scores?.performance');
                modified = true;
            }

            if (content.includes('auditResult.scores.seo')) {
                content = content.replace(/auditResult\.scores\.seo/g, 'auditResult?.scores?.seo');
                modified = true;
            }

            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log('Fixed:', fullPath);
            }
        }
    }
}
processDir('src');
