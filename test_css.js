const fs = require('fs');
const content = fs.readFileSync('/Users/sauravthakur/Desktop/nexbook admin 32 copy 39.html/globals.css', 'utf8');
const lines = content.split('\n');
const start = lines.findIndex(l => l.includes('.thinkly-send-btn-wrap.active .OEueve'));
console.log(lines.slice(start, start + 10).join('\n'));
