// --- Premium Chat Bar Logic ---

function setupPremiumChatBar(prefix) {
    const isExpanded = prefix === 'expanded';
    const plusBtn = document.getElementById(isExpanded ? 'expandedPlusBtn' : 'plusBtn');
    const premiumMenu = document.getElementById(isExpanded ? 'expandedPremiumMenu' : 'premiumMenu');
    const chipTrack = document.getElementById(isExpanded ? 'expandedChipTrack' : 'chipTrack');
    const inputField = document.getElementById(isExpanded ? 'expandedSearchInput' : 'searchInput');
    const sendBtnWrap = document.getElementById(isExpanded ? 'expandedSendBtnWrap' : 'sendBtnWrap');
    const micBtn = document.getElementById(isExpanded ? 'expandedMicBtn' : 'micBtn');
    const inputCore = document.getElementById(isExpanded ? 'expandedInputCore' : 'inputCore');

    if (!plusBtn || !premiumMenu) return;

    // Menu Logic
    plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        plusBtn.classList.toggle('active');
        premiumMenu.classList.toggle('visible');
    });

    document.addEventListener('click', (e) => {
        if (!premiumMenu.contains(e.target) && !plusBtn.contains(e.target)) {
            plusBtn.classList.remove('active');
            premiumMenu.classList.remove('visible');
        }
    });

    // Send Button State
    function updateSendButton() {
        if (inputField.value.trim().length > 0 || window.activeFeature) {
            sendBtnWrap.classList.add('active');
            // Remove disabled class from inner button if exists
            const sendBtn = sendBtnWrap.querySelector('button');
            if(sendBtn) sendBtn.classList.remove('disabled');
        } else {
            sendBtnWrap.classList.remove('active');
            const sendBtn = sendBtnWrap.querySelector('button');
            if(sendBtn) sendBtn.classList.add('disabled');
        }
    }

    inputField.addEventListener('input', () => {
        updateSendButton();
    });

    // Mic Logic
    if (micBtn && inputCore) {
        micBtn.addEventListener('click', () => {
            micBtn.classList.toggle('listening');
            inputCore.classList.toggle('listening');
            if (!micBtn.classList.contains('listening')) {
                inputField.focus();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setupPremiumChatBar('inline');
    setupPremiumChatBar('expanded');
});

window.activeFeature = null;

window.selectFeature = function(name, svgPath, isExpanded = false) {
    const prefix = isExpanded ? 'expanded' : '';
    const plusBtnId = isExpanded ? 'expandedPlusBtn' : 'plusBtn';
    const menuId = isExpanded ? 'expandedPremiumMenu' : 'premiumMenu';
    const trackId = isExpanded ? 'expandedChipTrack' : 'chipTrack';
    const inputId = isExpanded ? 'expandedSearchInput' : 'searchInput';

    const plusBtn = document.getElementById(plusBtnId);
    const premiumMenu = document.getElementById(menuId);
    const chipTrack = document.getElementById(trackId);
    const inputField = document.getElementById(inputId);

    if (plusBtn) plusBtn.classList.remove('active');
    if (premiumMenu) premiumMenu.classList.remove('visible');

    window.activeFeature = name;

    if (chipTrack) {
        chipTrack.innerHTML = `
            <div class="premium-chip">
                ${svgPath}
                ${name}
                <div class="chip-close" onclick="removeFeature(event, ${isExpanded})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </div>
            </div>
        `;
    }

    if (inputField) {
        inputField.placeholder = `Add details for ${name}...`;
        inputField.focus();
        // trigger input event to update send button
        inputField.dispatchEvent(new Event('input'));
    }
};

window.removeFeature = function(e, isExpanded = false) {
    if (e) e.stopPropagation();
    window.activeFeature = null;
    
    const trackId = isExpanded ? 'expandedChipTrack' : 'chipTrack';
    const inputId = isExpanded ? 'expandedSearchInput' : 'searchInput';
    
    const chipTrack = document.getElementById(trackId);
    const inputField = document.getElementById(inputId);

    if (chipTrack) chipTrack.innerHTML = '';
    
    if (inputField) {
        inputField.value = '';
        inputField.placeholder = isExpanded ? 'Ask Anything...' : 'Ask Thinkly anything about your studies…';
        inputField.dispatchEvent(new Event('input'));
    }
};
