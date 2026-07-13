const fs = require('fs');

let css = fs.readFileSync('globals.css', 'utf8');
if (!css.includes('.is-scrolling')) {
    css += `
/* Fix mobile scrolling accidental taps */
body.is-scrolling {
    pointer-events: none !important;
}

body.is-scrolling * {
    pointer-events: none !important;
}

/* Make scrolling much smoother globally */
html {
    scroll-behavior: auto;
    -webkit-overflow-scrolling: touch;
}
.scrollable-container, .leaderboard-container, #study-material {
    -webkit-overflow-scrolling: touch;
    touch-action: pan-y;
}
* {
    -webkit-tap-highlight-color: transparent;
}
.apple-dark-glass, .bg-white\\/50.backdrop-blur-xl {
    transform: translateZ(0);
    will-change: transform;
}
`;
    fs.writeFileSync('globals.css', css);
}

let html = fs.readFileSync('index.html', 'utf8');

// Also inject the JS for the scroll class
if (!html.includes('document.body.classList.add(' + "'is-scrolling'")) {
    const scriptToInject = `
    <!-- Fix accidental taps and improve scroll performance -->
    <script>
        (function() {
            let scrollTimeout;
            window.addEventListener('scroll', function() {
                if (!document.body.classList.contains('is-scrolling')) {
                    document.body.classList.add('is-scrolling');
                }
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(function() {
                    document.body.classList.remove('is-scrolling');
                }, 150);
            }, { passive: true });
        })();
    </script>
    `;
    
    // insert right before </head>
    html = html.replace('</head>', scriptToInject + '\\n</head>');
    fs.writeFileSync('index.html', html);
}
