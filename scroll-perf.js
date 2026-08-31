(function () {
    'use strict';

    // 1. Preload lazy images 2 viewports ahead so fast scrolling never shows blanks
    if ('IntersectionObserver' in window) {
        var imgObserver = new IntersectionObserver(function (entries) {
            for (var i = 0; i < entries.length; i++) {
                if (entries[i].isIntersecting) {
                    var img = entries[i].target;
                    if (img.loading === 'lazy') {
                        img.loading = 'eager';
                    }
                    if (img.dataset.src) {
                        img.src = img.dataset.src;
                        delete img.dataset.src;
                    }
                    img.decoding = 'async';
                    imgObserver.unobserve(img);
                }
            }
        }, { rootMargin: '200% 0px 200% 0px' });

        function observeImages() {
            var imgs = document.querySelectorAll('img[loading="lazy"], img[data-src]');
            for (var i = 0; i < imgs.length; i++) {
                imgObserver.observe(imgs[i]);
            }
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', observeImages, { once: true });
        } else {
            observeImages();
        }

        // Re-observe when new images are added dynamically
        new MutationObserver(function () { observeImages(); })
            .observe(document.body, { childList: true, subtree: true });
    }

    // 2. Remove content-visibility from sections as they approach viewport
    //    This prevents the "blank section flash" during fast scroll
    var cvSections = document.querySelectorAll('[style*="content-visibility"], #free-books, #browse-courses, #college-essentials, #academy-x, #study-material, #how-it-works, #gamification, #safety, #join, #about-us');
    if (cvSections.length && 'IntersectionObserver' in window) {
        var sectionObserver = new IntersectionObserver(function (entries) {
            for (var i = 0; i < entries.length; i++) {
                if (entries[i].isIntersecting) {
                    entries[i].target.style.contentVisibility = 'visible';
                    sectionObserver.unobserve(entries[i].target);
                }
            }
        }, { rootMargin: '150% 0px 150% 0px' });

        for (var i = 0; i < cvSections.length; i++) {
            sectionObserver.observe(cvSections[i]);
        }
    }

    // 3. Passive wheel/touch listeners — ensure the browser never waits for JS before scrolling
    document.addEventListener('wheel', function () {}, { passive: true, capture: true });
    document.addEventListener('touchstart', function () {}, { passive: true, capture: true });
    document.addEventListener('touchmove', function () {}, { passive: true, capture: true });

})();
