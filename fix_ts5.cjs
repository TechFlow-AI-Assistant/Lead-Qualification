const fs = require('fs');
let text = fs.readFileSync('server.ts', 'utf-8');
const lines = text.split('\n');

for (let i = 0; i < lines.length; i++) {
  if (lines[i] === "  return audit;" && lines[i+1] === "}" && lines[i+2] === "  return audit;" && lines[i+3] === "}") {
    lines.splice(i+2, 2);
    break;
  }
}

fs.writeFileSync('server.ts', lines.join('\n'));
