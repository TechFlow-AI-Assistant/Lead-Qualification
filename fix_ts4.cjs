const fs = require('fs');
let text = fs.readFileSync('server.ts', 'utf-8');
const lines = text.split('\n');

// Find the index of "    speedBoostMultiplier: '4x'"
let idx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("speedBoostMultiplier: '4x'")) {
    idx = i;
    break;
  }
}

if (idx !== -1) {
  lines.splice(idx + 1, 1, 
    "    }",
    "  };",
    "",
    "  return audit;",
    "}"
  );
  fs.writeFileSync('server.ts', lines.join('\n'));
  console.log("Fixed brace!");
} else {
  console.log("Could not find line");
}
