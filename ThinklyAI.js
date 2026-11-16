// EMO Pet Chatbot Script with Enhanced Emotions and Animations
(function() {
    const bot = document.getElementById('emoBot');
    const left = document.getElementById('emoLeftGroup');
    const right = document.getElementById('emoRightGroup');
    const Lpath = document.getElementById('emoLeftArc');
    const Rpath = document.getElementById('emoRightArc');

    let baseX = 0, baseRot = 0;
    let currentEmotion = 'happy';
    const slowSeq = [ {x:-10, rot:-3, t:1400}, {x:10, rot:3, t:1400}, {x:0, rot:0, t:1800} ];
    
    // Advanced Features State
    let tapHistory = [];
    let sessionActions = {};
    let lastScrollY = window.scrollY;
    let scrollSpeed = 0;

    function applyLook(x, rot, smooth = true){
        if(smooth){
            left.style.transition = 'transform 1200ms cubic-bezier(0.34, 1.56, 0.64, 1)';
            right.style.transition = 'transform 1200ms cubic-bezier(0.34, 1.56, 0.64, 1)';
        } else {
            left.style.transition = 'none'; 
            right.style.transition = 'none';
        }
        left.style.transform = `translate(${x-6}px,${rot*0.12}px) rotate(${rot}deg)`;
        right.style.transform = `translate(${x+6}px,${rot*0.12}px) rotate(${rot}deg)`;
    }

    function cycleSlow(){
        let i = 0;
        function step(){
            const p = slowSeq[i];
            baseX = p.x; baseRot = p.rot;
            applyLook(baseX, baseRot);
            i = (i+1)%slowSeq.length;
            setTimeout(step, p.t);
        }
        step();
    }

    function slowBlink(){
        Lpath.style.transition = 'transform 220ms ease, stroke-opacity 220ms ease';
        Rpath.style.transition = 'transform 220ms ease, stroke-opacity 220ms ease';
        Lpath.style.transform = 'scaleY(0.18)';
        Rpath.style.transform = 'scaleY(0.18)';
        Lpath.style.strokeOpacity = 0.06;
        Rpath.style.strokeOpacity = 0.06;
        setTimeout(()=>{
            Lpath.style.transform = 'scaleY(1)';
            Rpath.style.transform = 'scaleY(1)';
            Lpath.style.strokeOpacity = 0.98;
            Rpath.style.strokeOpacity = 0.98;
        },260);
        setTimeout(slowBlink, 2800 + Math.random()*2000);
    }

    // All Emotion Expressions
    const expressions = {
        happy(){ Lpath.setAttribute('d','M60 65 C90 92, 110 92, 140 65'); Rpath.setAttribute('d','M160 65 C190 92, 210 92, 240 65'); },
        sad(){ Lpath.setAttribute('d','M60 75 C90 48, 110 48, 140 75'); Rpath.setAttribute('d','M160 75 C190 48, 210 48, 240 75'); },
        angry(){ Lpath.setAttribute('d','M60 80 C70 60, 130 55, 140 80'); Rpath.setAttribute('d','M160 80 C170 55, 230 60, 240 80'); },
        confused(){ Lpath.setAttribute('d','M60 70 C90 40, 110 80, 140 50'); Rpath.setAttribute('d','M160 50 C190 80, 210 40, 240 70'); },
        sleepy(){ Lpath.setAttribute('d','M60 75 C100 75, 100 75, 140 75'); Rpath.setAttribute('d','M160 75 C200 75, 200 75, 240 75'); },
        scared(){ Lpath.setAttribute('d','M60 55 C85 25, 115 25, 140 55'); Rpath.setAttribute('d','M160 55 C185 25, 215 25, 240 55'); },
        excited(){ Lpath.setAttribute('d','M60 60 C85 85, 115 85, 140 60'); Rpath.setAttribute('d','M160 60 C185 85, 215 85, 240 60'); },
        bored(){ Lpath.setAttribute('d','M60 70 C100 68, 100 68, 140 70'); Rpath.setAttribute('d','M160 70 C200 68, 200 68, 240 70'); },
        shocked(){ Lpath.setAttribute('d','M70 70 C70 50, 130 50, 130 70 C130 50, 70 50, 70 70'); Rpath.setAttribute('d','M170 70 C170 50, 230 50, 230 70 C230 50, 170 50, 170 70'); },
        wink(){ Lpath.setAttribute('d','M60 75 C100 75, 100 75, 140 75'); Rpath.setAttribute('d','M160 65 C190 92, 210 92, 240 65'); },
        sideEye(){ Lpath.setAttribute('d','M80 70 C100 40, 140 40, 160 70'); Rpath.setAttribute('d','M180 70 C200 40, 240 40, 260 70'); },
        mischievous(){ Lpath.setAttribute('d','M60 70 C85 50, 115 80, 140 65'); Rpath.setAttribute('d','M160 65 C185 80, 215 50, 240 70'); },
        laugh(){ Lpath.setAttribute('d','M60 60 C90 95, 110 95, 140 60'); Rpath.setAttribute('d','M160 60 C190 95, 210 95, 240 60'); },
        love(){ Lpath.setAttribute('d','M60 70 C70 60, 80 55, 90 60 C100 65, 110 65, 120 60 C130 55, 140 60, 140 70'); Rpath.setAttribute('d','M160 70 C170 60, 180 55, 190 60 C200 65, 210 65, 220 60 C230 55, 240 60, 240 70'); },
        surprised(){ Lpath.setAttribute('d','M65 70 C65 45, 135 45, 135 70 C135 45, 65 45, 65 70'); Rpath.setAttribute('d','M165 70 C165 45, 235 45, 235 70 C235 45, 165 45, 165 70'); },
        tired(){ Lpath.setAttribute('d','M60 78 C100 76, 100 76, 140 78'); Rpath.setAttribute('d','M160 78 C200 76, 200 76, 240 78'); },
        thinking(){ Lpath.setAttribute('d','M60 70 C90 45, 110 45, 140 70'); Rpath.setAttribute('d','M170 60 C190 60, 220 60, 240 60'); },
        curious(){ Lpath.setAttribute('d','M60 65 C85 35, 115 35, 140 65'); Rpath.setAttribute('d','M160 65 C185 35, 215 35, 240 65'); },
        playful(){ Lpath.setAttribute('d','M60 68 C90 90, 110 50, 140 68'); Rpath.setAttribute('d','M160 68 C190 50, 210 90, 240 68'); },
        normal(){ Lpath.setAttribute('d','M60 70 C80 40, 120 40, 140 70'); Rpath.setAttribute('d','M160 70 C180 40, 220 40, 240 70'); }
    };

    function showExpression(name, smooth = true){
        const fn = expressions[name];
        if(fn) {
            Lpath.style.transition = smooth ? 'd 800ms cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none';
            Rpath.style.transition = smooth ? 'd 800ms cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none';
            fn();
            currentEmotion = name;
        }
    }

    function detectTapSpeed() {
        const now = Date.now();
        tapHistory.push(now);
        
        if (tapHistory.length > 3) tapHistory.shift();
        
        if (tapHistory.length >= 2) {
            const timeDiff = tapHistory[tapHistory.length - 1] - tapHistory[tapHistory.length - 2];
            if (timeDiff < 300) return 'excited';
            else if (timeDiff > 2000) return 'bored';
        }
        return 'normal';
    }
    
    function recordAction(action) {
        if (!sessionActions[action]) sessionActions[action] = 0;
        sessionActions[action]++;
        try { localStorage.setItem('emo_session', JSON.stringify(sessionActions)); } catch(e) {}
    }
    
    function getSmarterReaction(action) {
        const count = sessionActions[action] || 0;
        if (count > 5) return 'happy';
        else if (count > 10) return 'excited';
        return 'normal';
    }
    
    try {
        const stored = localStorage.getItem('emo_session');
        if (stored) sessionActions = JSON.parse(stored);
    } catch(e) {}

    // 📱 FIX 1: Base History State Initialization
    // Ensures there is always a safe "home" state to return to, preventing tab closure.
    if (!history.state || (!history.state.home && !history.state.thinklyExpanded)) {
        history.replaceState({ home: true }, '', window.location.pathname + window.location.search);
    }

    function openThinklyAI(){
        if (typeof window.openThinklyChat === 'function') {
            window.openThinklyChat();
            return;
        }

        const thinklyHero = document.getElementById('thinkly-ai-hero');
        const expandedView = document.querySelector('#thinkly-ai-hero #expandedView');
        
        if(expandedView) {
            // Prevent double-execution
            if (expandedView.classList.contains('visible')) return;

            const scrollY = window.scrollY;
            window.thinklyScrollPosition = scrollY;
            
            thinklyHero.classList.add('skip-home');
            expandedView.classList.add('visible');
            
            // 📱 FIX 2: Push precise history state safely without hash in URL bar
            history.pushState({ thinklyExpanded: true }, '', window.location.pathname + window.location.search);
            
            requestAnimationFrame(() => {
                document.documentElement.style.overflow = "hidden";
                document.body.style.overflow = "hidden";
            });
            
            recordAction('openThinkly');
            const reaction = getSmarterReaction('openThinkly');
            showExpression(reaction);
            setTimeout(()=>{ showExpression('normal'); }, 1500);
        }
    }

    // 📱 FIX 3: Global Close Function
    window.closeThinklyAI = function(fromHistory = false) {
        if (typeof window.closeThinklyChat === 'function' && window.closeThinklyChat !== window.closeThinklyAI) {
            window.closeThinklyChat(fromHistory);
            return;
        }

        const expandedView = document.querySelector('#thinkly-ai-hero #expandedView');
        const thinklyHero = document.getElementById('thinkly-ai-hero');
        
        if (expandedView) expandedView.classList.remove('visible');
        if (thinklyHero) thinklyHero.classList.remove('skip-home');
        
        // Remove scroll locks
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.left = "";
        document.body.style.right = "";
        document.body.style.width = "";
        document.body.style.overflow = "";
        document.documentElement.style.overflow = "";
        
        // Restore scroll position
        requestAnimationFrame(() => {
            window.scrollTo(0, window.thinklyScrollPosition || 0);
        });

        // History back is managed by index.html now
    };

    // (FIX 4 removed since index.html fully handles close button)

    // 📱 Mobile scroll guard — track touch start position to detect scroll vs tap
    let _touchStartY = 0;
    let _touchStartX = 0;
    let _didScroll = false;
    let pressT = null;

    bot.addEventListener('touchstart', (e) => {
        _touchStartY = e.touches[0].clientY;
        _touchStartX = e.touches[0].clientX;
        _didScroll = false;
        pressT = setTimeout(() => { showExpression('sleepy'); }, 700);
    }, { passive: true });

    bot.addEventListener('touchmove', (e) => {
        const dy = Math.abs(e.touches[0].clientY - _touchStartY);
        const dx = Math.abs(e.touches[0].clientX - _touchStartX);
        // If finger moved more than 10px in any direction, treat as scroll
        if (dy > 10 || dx > 10) {
            _didScroll = true;
            clearTimeout(pressT);
        }
    }, { passive: true });

    bot.addEventListener('touchend', () => {
        clearTimeout(pressT);
        if (!_didScroll) {
            setTimeout(() => { showExpression('happy'); }, 700);
        }
    }, { passive: true });

    bot.addEventListener('click', (e) => {
        // Block click if it was triggered by a scroll gesture on mobile
        if (_didScroll) {
            e.preventDefault();
            e.stopPropagation();
            _didScroll = false;
            return false;
        }

        e.preventDefault();
        e.stopPropagation();
        
        bot.style.transition = 'transform 150ms cubic-bezier(0.34, 1.56, 0.64, 1)';
        bot.style.animation = 'none'; 
        bot.style.transform = 'scale(1.1) translateY(-5px)';
        showExpression('excited');
        
        setTimeout(() => { 
            bot.style.transform = 'scale(1) translateY(0) rotate(0)';
            bot.style.animation = 'emo-minimal-bounce 3s ease-in-out infinite'; 
        }, 150);
        
        openThinklyAI();
        return false;
    }, { passive: false });

    // Catch Nav bar button clicks to open smoothly
    const navBtn = document.getElementById('aiHelperBtnNav');
    if (navBtn) {
        navBtn.addEventListener('click', (e) => {
            e.preventDefault();
            openThinklyAI();
        });
    }


    function emotionCycle(){
        const commonEmotions = ['happy', 'excited', 'wink', 'mischievous', 'laugh', 'love', 'surprised', 'curious', 'playful', 'thinking', 'confused', 'bored', 'shocked', 'sideEye'];
        const rareEmotions = ['sad', 'angry', 'scared', 'sleepy', 'tired'];
        
        function nextEmotion() {
            const useRare = Math.random() < 0.08;
            const emotionList = useRare ? rareEmotions : commonEmotions;
            const randomEmotion = emotionList[Math.floor(Math.random() * emotionList.length)];
            
            showExpression(randomEmotion, true);
            setTimeout(nextEmotion, 3000); 
        }
        nextEmotion();
    }

    function rotate360(){
        bot.style.transition = 'transform 2s cubic-bezier(0.34, 1.56, 0.64, 1)';
        bot.style.transform = 'rotate(360deg)';
        
        setTimeout(() => {
            bot.style.transition = 'none';
            bot.style.transform = 'rotate(0deg)';
            setTimeout(() => { bot.style.transition = 'transform 520ms ease'; }, 50);
        }, 2000);
        
        setTimeout(rotate360, 10000); 
    }

    function idleJitter(){
        const jx = (Math.random()*2 - 1) * 2;
        const jr = (Math.random()*2 - 1) * 0.6;
        applyLook(baseX + jx, baseRot + jr);
        setTimeout(idleJitter, 600 + Math.random()*900);
    }

    cycleSlow();
    setTimeout(slowBlink, 1200 + Math.random()*800);
    setTimeout(emotionCycle, 1800); 
    setTimeout(rotate360, 10000); 
    setTimeout(idleJitter, 700);

    let cachedBotRect = null;
    function refreshBotRect() { 
        requestAnimationFrame(() => {
            cachedBotRect = bot.getBoundingClientRect(); 
        });
    }
    refreshBotRect();
    
    let botRectTicking = false;
    function debouncedRefreshBotRect() {
        if (!botRectTicking) {
            requestAnimationFrame(() => {
                refreshBotRect();
                botRectTicking = false;
            });
            botRectTicking = true;
        }
    }
    
    window.addEventListener('resize', debouncedRefreshBotRect, { passive: true });
    window.addEventListener('scroll', debouncedRefreshBotRect, { passive: true });

    let pointerRafPending = false;
    window.addEventListener('pointermove', (e)=>{
        if(e.pointerType !== 'mouse') return;
        if (pointerRafPending) return;
        pointerRafPending = true;
        const clientX = e.clientX; 
        requestAnimationFrame(() => {
            pointerRafPending = false;
            if (!cachedBotRect) return;
            const cx = cachedBotRect.left + cachedBotRect.width / 2;
            const dx = (clientX - cx) / cachedBotRect.width;
            baseX = Math.max(-1, Math.min(1, dx)) * 10;
            baseRot = Math.max(-1, Math.min(1, dx)) * 3;
        });
    }, { passive: true });

    window.addEventListener('pointerleave', ()=>{ baseX = 0; baseRot = 0; });
    
    let scrollTimeout;
    let scrollRafPending = false;
    window.addEventListener('scroll', () => {
        if (scrollRafPending) return;
        scrollRafPending = true;

        requestAnimationFrame(() => {
            scrollRafPending = false;
            const currentScrollY = window.scrollY;
            scrollSpeed = Math.abs(currentScrollY - lastScrollY);

            clearTimeout(scrollTimeout);
            const direction = currentScrollY > lastScrollY ? 1 : -1;
            baseX = direction * 8;
            baseRot = direction * 3;
            applyLook(baseX, baseRot);

            lastScrollY = currentScrollY;

            scrollTimeout = setTimeout(() => {
                baseX = 0;
                baseRot = 0;
                applyLook(baseX, baseRot);
            }, 500);
        });
    }, { passive: true });

    // 🛡️ FIX 5: THE GATEKEEPER - Handle the actual back button hardware press natively
    window.addEventListener('popstate', function(event) {
        const expandedView = document.querySelector('#thinkly-ai-hero #expandedView');
        
        // Ensure we intercept ONLY if Thinkly AI is currently visible
        if (expandedView && expandedView.classList.contains('visible')) {
            
            // Check if we are navigating backwards to a state where Thinkly isn't expanded
            if (!event.state || !event.state.thinklyExpanded) {
                // Safely close Thinkly AI natively (true = from history, so don't push another state)
                if (typeof window.closeThinklyAI === 'function') {
                    window.closeThinklyAI(true);
                }
            }
        }
    });

})();
