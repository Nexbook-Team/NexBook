const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

// Replace drop-shadow classes on the outer container but keep them on the SVG wrappers if we want,
// or just replace drop-shadow filters entirely with box-shadow if they are divs.
// Actually, for the outer container, we should use box-shadow.
// drop-shadow-silver -> shadow-[0_0_20px_rgba(156,163,175,0.5)]
// drop-shadow-gold -> shadow-[0_0_20px_rgba(250,204,21,0.5)]
// drop-shadow-bronze -> shadow-[0_0_20px_rgba(202,138,4,0.5)]

html = html.replace(/cursor-pointer drop-shadow-silver/g, 'cursor-pointer shadow-[0_0_20px_rgba(156,163,175,0.5)] will-change-transform');
html = html.replace(/cursor-pointer drop-shadow-gold/g, 'cursor-pointer shadow-[0_0_20px_rgba(250,204,21,0.5)] will-change-transform');
html = html.replace(/cursor-pointer drop-shadow-bronze/g, 'cursor-pointer shadow-[0_0_20px_rgba(202,138,4,0.5)] will-change-transform');

// Replace in the inner svgs drop shadow with filter to improve rendering
html = html.replace(/drop-shadow-silver/g, 'drop-shadow-silver translate-z-0');
html = html.replace(/drop-shadow-gold/g, 'drop-shadow-gold translate-z-0');
html = html.replace(/drop-shadow-bronze/g, 'drop-shadow-bronze translate-z-0');

fs.writeFileSync('index.html', html);
