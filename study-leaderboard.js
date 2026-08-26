// === Block 7 ===
// Study Material Data
const studyMaterialData = {
    streams: [
        { id: 'bsc', name: 'B.Sc. (Bachelor of Science)' },
        { id: 'bcom', name: 'B.Com. (Bachelor of Commerce)' },
        { id: 'ba', name: 'B.A. (Bachelor of Arts)' },
        { id: 'bca', name: 'B.C.A. (Bachelor of Computer Applications)' },
        { id: 'bba', name: 'B.B.A. (Bachelor of Business Administration)' },
        { id: 'msc', name: 'M.Sc. (Master of Science)' },
        { id: 'ma', name: 'M.A. (Master of Arts)' },
        { id: 'mcom', name: 'M.Com. (Master of Commerce)' },
        { id: 'mca', name: 'M.C.A. (Master of Computer Applications)' },
        { id: 'other', name: 'Additional Programs' }
    ],

    subjects: {
        bsc: ['Mathematics', 'Physics', 'Chemistry', 'Zoology', 'Botany', 'Microbiology', 'Biotechnology', 'Psychology', 'Statistics', 'Computer Science', 'Geography', 'Economics', 'Environmental Science'],
        bcom: ['ABST (Accountancy and Business Statistics)', 'EAFM (Economic Administration and Financial Management)', 'BADM (Business Administration)'],
        ba: ['Geography', 'History', 'Political Science', 'English', 'Hindi', 'Sociology', 'Public Administration', 'Sanskrit', 'Philosophy', 'Psychology', 'Economics', 'Physical Education', 'Journalism and Mass Communication', 'Music', 'Yoga'],
        bca: ['Computer Applications'],
        bba: ['Hotel Management', 'Retail Management', 'General BBA'],
        msc: ['Physics', 'Chemistry', 'Mathematics', 'Zoology', 'Botany', 'Environmental Science', 'Forensic Science', 'Microbiology', 'Biotechnology', 'Geography', 'Statistics', 'Economics', 'Psychology', 'Information Technology (IT)', 'Cyber Security', 'Artificial Intelligence & Data Science'],
        ma: ['Mathematics', 'Political Science', 'History', 'Public Administration', 'Hindi', 'English', 'Journalism and Mass Communication', 'Sociology', 'Yoga', 'Economics', 'Geography', 'Psychology'],
        mcom: ['ABST', 'EAFM', 'BADM'],
        mca: ['Computer Applications'],
        other: ['Diploma', 'Certificate Courses', 'VAC (Value Added Courses)', 'GEC (Generic Electives)', 'Ph.D. Programs']
    },

    years: ['2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017', '2016', '2015']
};

// Modal State
let modalState = {
    currentStep: 1,
    selectedType: '',
    selectedStream: null,
    selectedSubject: null,
    selectedYear: null
};

// DOM Elements
const modal = document.getElementById('studyMaterialModal');
const modalTitle = document.getElementById('modalTitle');
const modalContent = document.getElementById('modalContent');
const backButton = document.getElementById('backButton');
const closeButton = document.getElementById('closeModal');
const nextButton = document.getElementById('nextButton');
const stepIndicator = document.getElementById('stepIndicator');

// Open Modal
function openStudyMaterialModal(type) {
    resetModalState();
    openModalWithFreeze();
    modalState.selectedType = type;

    const titles = {
        'PYQ': 'Find PYQs',
        'Practicals': 'Find Practicals',
        'Assignments': 'Find Assignments',
        'Notes': 'Find Notes'
    };
    modalTitle.textContent = titles[type] || 'Find Study Material';

    // 1. Show modal instantly — no blocking
    window.ModalManager.open('studyMaterialModal');
    modal.classList.remove('opacity-0', 'pointer-events-none');

    // 2. Defer heavy HTML rendering so UI paints first
    requestAnimationFrame(() => {
        setTimeout(() => {
            showStep(1);
        }, 0);
    });
}

// Close Modal (scoped to Study Material modal only)
function closeStudyMaterialModal() {
    // The new ModalManager will handle closing
    window.ModalManager.close('studyMaterialModal');
    closeModalWithRestore(); // Apple-style restore
    modal.classList.add('opacity-0', 'pointer-events-none');
    resetModalState();
}

// Make close function globally available for inline onclick
window.closeStudyMaterialModal = closeStudyMaterialModal;

// Reset Modal State
function resetModalState() {
    modalState = {
        currentStep: 1,
        selectedType: '',
        selectedStream: null,
        selectedSubject: null,
        selectedYear: null
    };
}

// Update Modal Title
function updateModalTitle(type) {
    let title = '';
    switch (type) {
        case 'pyq':
            title = 'Find PYQ';
            break;
        case 'practicals':
            title = 'Practicals';
            break;
        case 'assignments':
            title = 'Assignments';
            break;
        default:
            title = 'Study Material';
    }
    modalTitle.textContent = title;
}

// Show Step
function showStep(step) {
    modalState.currentStep = step;
    updateModalTitle(modalState.selectedType);
    updateStepIndicator();

    switch (step) {
        case 1:
            showStreams();
            backButton.classList.add('hidden');
            nextButton.disabled = !modalState.selectedStream;
            break;
        case 2:
            showSubjects();
            backButton.classList.remove('hidden');
            nextButton.disabled = !modalState.selectedSubject;
            break;
        case 3:
            showYears();
            nextButton.textContent = 'View Resources';
            nextButton.disabled = !modalState.selectedYear;
            break;
    }
}

// Update Step Indicator
function updateStepIndicator() {
    stepIndicator.textContent = `Step ${modalState.currentStep} of 3`;
}

// Show Streams
function showStreams() {
    let html = /*html*/`
    <h4 class="text-lg font-medium text-gray-700 mb-6">Select your main stream</h4>
    <div class="grid grid-cols-1 gap-3">
`;

    studyMaterialData.streams.forEach(stream => {
        const isSelected = modalState.selectedStream === stream.id;
        html += `
        <button 
            onclick="selectStream('${stream.id}')" 
            class="w-full text-left p-4 rounded-xl border ${isSelected ? 'border-black bg-gray-100' : 'border-gray-200 hover:border-gray-500'} transition-colors duration-200"
        >
            <div class="flex items-center">
                <div class="flex-1">
                    <h4 class="font-medium text-gray-900">${stream.name}</h4>
                </div>
                ${isSelected ? `
                    <div class="w-5 h-5 rounded-full bg-black flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-white" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                        </svg>
                    </div>
                ` : ''}
            </div>
        </button>
    `;
    });

    html += '</div>';
    modalContent.innerHTML = html;
}

// Show Subjects
function showSubjects() {
    if (!modalState.selectedStream) return;

    const streamName = studyMaterialData.streams.find(s => s.id === modalState.selectedStream)?.name || '';
    const subjects = studyMaterialData.subjects[modalState.selectedStream] || [];

    let html = /*html*/`
    <h4 class="text-lg font-medium text-gray-700 mb-6">Select subject in ${streamName}</h4>
    <div class="grid grid-cols-1 gap-3">
`;

    subjects.forEach(subject => {
        const isSelected = modalState.selectedSubject === subject;
        html += `
        <button 
            onclick="selectSubject('${subject}')" 
            class="w-full text-left p-4 rounded-xl border ${isSelected ? 'border-black bg-gray-100' : 'border-gray-200 hover:border-gray-500'} transition-colors duration-200"
        >
            <div class="flex items-center">
                <div class="flex-1">
                    <h4 class="font-medium text-gray-900">${subject}</h4>
                </div>
                ${isSelected ? `
                    <div class="w-5 h-5 rounded-full bg-black flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-white" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                        </svg>
                    </div>
                ` : ''}
            </div>
        </button>
    `;
    });

    html += '</div>';
    modalContent.innerHTML = html;
}

// Show Years
function showYears() {
    let html = /*html*/`
    <div class="mb-6">
        <h4 class="text-lg font-medium text-gray-700 mb-2">Select Year</h4>
        <p class="text-sm text-gray-500">Choose a year to view available resources</p>
    </div>
    <div class="space-y-4">
        <button 
            onclick="selectYear('pyq-pack')" 
            class="w-full text-left p-4 rounded-lg bg-black text-white hover:bg-black transition-colors duration-200"
        >
            <h4 class="font-medium text-white">PYQ Pack (Complete Set)</h4>
            <p class="text-sm text-white/80 mt-1">Get all previous year questions in one pack</p>
        </button>
        
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
`;

    studyMaterialData.years.forEach(year => {
        const isSelected = modalState.selectedYear === year;
        html += `
        <button 
            onclick="selectYear('${year}')" 
            class="p-3 rounded-lg border ${isSelected ? 'border-black bg-gray-100' : 'border-gray-200 hover:border-gray-500'} transition-colors duration-200 text-center"
        >
            <span class="font-medium text-gray-900">${year}</span>
        </button>
    `;
    });

    html += '</div></div>';
    modalContent.innerHTML = html;
}

// Select Stream
function selectStream(streamId) {
    modalState.selectedStream = streamId;
    nextButton.disabled = false;
    showStreams();
    // Auto-advance to next step
    setTimeout(() => showStep(2), 100);
}

// Select Subject
function selectSubject(subject) {
    modalState.selectedSubject = subject;
    nextButton.disabled = false;
    showSubjects();
    // Auto-advance to next step
    setTimeout(() => showStep(3), 100);
}

// Select Year
function selectYear(year) {
    modalState.selectedYear = year;
    nextButton.disabled = false;
    showYears();
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Next Button
    nextButton.addEventListener('click', () => {
        if (modalState.currentStep < 3) {
            showStep(modalState.currentStep + 1);
        } else {
            // Final action when all steps are complete
            const { selectedType, selectedStream, selectedSubject, selectedYear } = modalState;
            console.log('Final Selection:', { selectedType, selectedStream, selectedSubject, selectedYear });
            // Here you would typically redirect to the resource page or show the content
            alert(`Loading ${selectedType} for ${selectedSubject} (${selectedYear})...`);
        }
    });

    // Back Button
    backButton.addEventListener('click', () => {
        if (modalState.currentStep > 1) {
            showStep(modalState.currentStep - 1);
        }
    });

    // Close Button - Ensure it works properly
    if (closeButton) {
        closeButton.onclick = function () {
            closeStudyMaterialModal();
        };
    }
});

// Make functions available globally
window.openStudyMaterialModal = openStudyMaterialModal;
window.selectStream = selectStream;
window.selectSubject = selectSubject;
window.selectYear = selectYear;

// === Block 8 ===
// Leaderboard Global Functions - Defined early for onclick handlers

// Switch between Hall of Fame and Books Donors
function switchLeaderboard(type) {
    const hallOfFame = document.getElementById('leaderboard-hall-of-fame');
    const booksDonors = document.getElementById('leaderboard-books-donors');
    const btnHallOfFame = document.getElementById('btn-hall-of-fame');
    const btnBooksDonors = document.getElementById('btn-books-donors');
    const subtitle = document.getElementById('leaderboard-subtitle');

    if (type === 'hall-of-fame') {
        // Show Hall of Fame
        hallOfFame.classList.remove('hidden');
        booksDonors.classList.add('hidden');

        // Update button styles
        btnHallOfFame.classList.add('leaderboard-switch-active', 'bg-black', 'border-black', 'text-white', 'shadow-lg');
        btnHallOfFame.classList.remove('bg-gray-100', 'border-gray-300', 'text-gray-600');

        btnBooksDonors.classList.remove('leaderboard-switch-active', 'bg-black', 'border-black', 'text-white', 'shadow-lg');
        btnBooksDonors.classList.add('bg-gray-100', 'border-gray-300', 'text-gray-600');

        // Update subtitle
        subtitle.textContent = 'Hall of Fame Champions';
    } else if (type === 'books-donors') {
        // Show Books Donors
        hallOfFame.classList.add('hidden');
        booksDonors.classList.remove('hidden');

        // Update button styles
        btnBooksDonors.classList.add('leaderboard-switch-active', 'bg-black', 'border-black', 'text-white', 'shadow-lg');
        btnBooksDonors.classList.remove('bg-gray-100', 'border-gray-300', 'text-gray-600');

        btnHallOfFame.classList.remove('leaderboard-switch-active', 'bg-black', 'border-black', 'text-white', 'shadow-lg');
        btnHallOfFame.classList.add('bg-gray-100', 'border-gray-300', 'text-gray-600');

        // Update subtitle
        subtitle.textContent = 'Our Top Books Donors';
    }
}

// Scroll Position Save/Restore for Modal
let savedScrollYNEXBOOK = 0;

// Badge Logic
const badgesNEXBOOK = [
    { name: "Royal Supporter", min: 1, color: "gray" },
    { name: "Crown Prince", min: 10, color: "yellow" },
    { name: "King", min: 15, color: "gray" },
    { name: "Emperor", min: 20, color: "yellow" },
    { name: "Legend", min: 50, color: "purple" }
];

function getBadgeInfoNEXBOOK(books) {
    let currentBadge = { name: "New Donor", min: 0 };
    let nextBadge = badgesNEXBOOK[0];

    for (let i = badgesNEXBOOK.length - 1; i >= 0; i--) {
        if (books >= badgesNEXBOOK[i].min) {
            currentBadge = badgesNEXBOOK[i];
            nextBadge = (i + 1 < badgesNEXBOOK.length) ? badgesNEXBOOK[i + 1] : null;
            break;
        }
    }
    if (books === 0) nextBadge = badgesNEXBOOK[0];
    return { currentBadge, nextBadge };
}

// Mock Data
const mockHistoryNEXBOOK = {
    "YOU": [
        { qty: 3, date: "Nov 10, 2025" },
        { qty: 2, date: "Nov 2, 2025" }
    ],
    "Aarav Sharma": [
        { qty: 10, date: "Nov 14, 2025" },
        { qty: 8, date: "Nov 8, 2025" }
    ],
    "Ananya Choudhary": [
        { qty: 15, date: "Nov 12, 2025" }
    ],
    "Rohit Meena": [
        { qty: 8, date: "Nov 8, 2025" }
    ],
    "Tanishka Singh": [
        { qty: 4, date: "Nov 10, 2025" },
        { qty: 2, date: "Nov 2, 2025" }
    ],
    "Riddhi Gupta": [
        { qty: 3, date: "Nov 13, 2025" }
    ],
    "Vikram Singh": [
        { qty: 8, date: "Nov 11, 2025" },
        { qty: 10, date: "Nov 5, 2025" }
    ],
    "Priya   ": [
        { qty: 7, date: "Nov 9, 2025" },
        { qty: 5, date: "Nov 3, 2025" }
    ],
    "Neha  ": [
        { qty: 8, date: "Nov 7, 2025" }
    ],
    "Rahul Desai": [
        { qty: 5, date: "Nov 6, 2025" }
    ],
    "Sanya Joshi": [
        { qty: 3, date: "Nov 4, 2025" }
    ]
};

const mockMessagesNEXBOOK = {
    "Aarav Sharma": "Every book is a new world. Keep donating! 📚",
    "Ananya Choudhary": "Khushi milti hai is nek kaam mein hissa lekar! 😊",
    "Rohit Meena": "Chalo, milkar badlaav laayein. Har kitaab se farak padta hai.",
    "Tanishka Singh": "Reading is my superpower!",
    "Riddhi Gupta": "Let's aim for the top! 🚀",
    "Vikram Singh": "Books change lives. Happy to contribute!",
    "Priya   ": "Sharing knowledge is the best gift.",
    "Neha  ": "Education for everyone! Keep reading! 📖",
    "Rahul Desai": "Small contributions make big differences.",
    "Sanya Joshi": "Let's build a better future together."
};

const mockGraphDataNEXBOOK = {
    "Aarav Sharma": [5, 10, 12, 15, 18, 20],
    "Ananya Choudhary": [2, 5, 8, 10, 12, 14],
    "Rohit Meena": [0, 2, 3, 5, 6, 7],
    "Tanishka Singh": [1, 2, 3, 4, 5, 6],
    "Riddhi Gupta": [0, 1, 2, 3, 3],
    "Vikram Singh": [3, 6, 10, 13, 16, 18],
    "Priya   ": [2, 4, 6, 8, 10, 12],
    "Neha  ": [1, 3, 4, 6, 7, 8],
    "Rahul Desai": [0, 1, 2, 3, 4, 5],
    "Sanya Joshi": [0, 1, 1, 2, 2, 3],
    "Default": [1, 2, 1, 3, 2, 4]
};

let donationChartNEXBOOK = null;
let observerNEXBOOK = null;

// List Toggle Functions
function showFullListNEXBOOK() {
    event.preventDefault();
    event.stopPropagation();

    document.getElementById('top-3-section-NEXBOOK').classList.add('hidden');
    document.getElementById('view-more-container-NEXBOOK').classList.add('hidden');
    document.getElementById('full-donor-list-NEXBOOK').classList.remove('hidden');

    // Scroll to gamification section
    const section = document.getElementById('gamification');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    runAllCountersNEXBOOK(true);
}

function showTop3NEXBOOK() {
    event.preventDefault();
    event.stopPropagation();

    document.getElementById('top-3-section-NEXBOOK').classList.remove('hidden');
    document.getElementById('view-more-container-NEXBOOK').classList.remove('hidden');
    document.getElementById('full-donor-list-NEXBOOK').classList.add('hidden');

    // Scroll to gamification section
    const section = document.getElementById('gamification');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    runAllCountersNEXBOOK(true);
}

// Books Donors List Toggle Functions
function showFullListNEXBOOKDonors() {
    event.preventDefault();
    event.stopPropagation();

    document.getElementById('top-3-section-NEXBOOK-donors').classList.add('hidden');
    document.getElementById('view-more-container-NEXBOOK-donors').classList.add('hidden');
    document.getElementById('full-donor-list-NEXBOOK-donors').classList.remove('hidden');

    // Scroll to gamification section
    const section = document.getElementById('gamification');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    runAllCountersNEXBOOK(true);
}

function showTop3NEXBOOKDonors() {
    event.preventDefault();
    event.stopPropagation();

    document.getElementById('top-3-section-NEXBOOK-donors').classList.remove('hidden');
    document.getElementById('view-more-container-NEXBOOK-donors').classList.remove('hidden');
    document.getElementById('full-donor-list-NEXBOOK-donors').classList.add('hidden');

    // Scroll to gamification section
    const section = document.getElementById('gamification');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    runAllCountersNEXBOOK(false);
}

// Modal Functions
async function showProfileModalNEXBOOK(name, books, badgeName, rank, event) {
    await ensureLazyModalLoaded('profile-modal-NEXBOOK');
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const modalNEXBOOK = document.getElementById('profile-modal-NEXBOOK');
    if (!modalNEXBOOK) {
        console.error('Leaderboard profile modal could not be loaded.');
        return;
    }

    // CRITICAL FIX: Save scroll position AND prevent scroll jump
    savedScrollYNEXBOOK = window.scrollY;

    // Freeze body scroll BEFORE showing modal
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollYNEXBOOK}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    const modalName = document.getElementById('modal-name-NEXBOOK');
    const modalBadge = document.getElementById('modal-badge-NEXBOOK');
    const modalAvatar = document.getElementById('modal-avatar-NEXBOOK');
    const avatarUploadSection = document.getElementById('avatar-upload-section-NEXBOOK');
    const goalText = document.getElementById('modal-goal-text-NEXBOOK');
    const goalProgressText = document.getElementById('modal-goal-progress-text-NEXBOOK');
    const progressBar = document.getElementById('modal-progress-bar-NEXBOOK');
    const goalRemaining = document.getElementById('modal-goal-remaining-NEXBOOK');
    const historyList = document.getElementById('modal-history-list-NEXBOOK');
    const bioSection = document.getElementById('modal-bio-section-NEXBOOK');
    const bioLocked = document.getElementById('modal-bio-locked-NEXBOOK');
    const bioUnlocked = document.getElementById('modal-bio-unlocked-NEXBOOK');
    const bioText = document.getElementById('modal-bio-text-NEXBOOK');

    modalName.innerText = name;
    modalBadge.innerText = badgeName;

    // Handle YOU profile special cases
    if (name === 'YOU') {
        // Load avatar from localStorage or use default
        const savedAvatar = localStorage.getItem('userAvatarUrlNEXBOOK');
        if (savedAvatar) {
            modalAvatar.src = savedAvatar;
        } else {
            modalAvatar.src = `https://ui-avatars.com/api/?name=YOU&background=6366f1&color=fff&size=128`;
        }

        // Show upload section and make avatar clickable
        if (avatarUploadSection) {
            avatarUploadSection.classList.remove('hidden');
        }
        modalAvatar.classList.add('cursor-pointer', 'hover:opacity-80', 'transition-opacity');
        modalAvatar.onclick = triggerAvatarUploadNEXBOOK;
    } else {
        // Set Avatar for other users
        const avatarText = name.split(' ').map(n => n[0]).join('').substring(0, 2);
        let avatarColor = "1e293b/94a3b8";
        if (name === "Aarav Sharma") avatarColor = "714b1b/fde047";
        if (name === "Ananya Choudhary") avatarColor = "7c2d12/fb923c";
        if (name === "Rohit Meena") avatarColor = "4a5568/e2e8f0";
        if (name === "Tanishka Singh") avatarColor = "1e293b/94a3b8";
        if (name === "Riddhi Gupta") avatarColor = "1e293b/94a3b8";

        modalAvatar.src = `https://placehold.co/80x80/${avatarColor}?text=${avatarText}`;

        // Hide upload section and make avatar not clickable
        if (avatarUploadSection) {
            avatarUploadSection.classList.add('hidden');
        }
        modalAvatar.classList.remove('cursor-pointer', 'hover:opacity-80', 'transition-opacity');
        modalAvatar.onclick = null;
    }

    // Calculate Goal
    const { currentBadge, nextBadge } = getBadgeInfoNEXBOOK(books);
    modalBadge.innerText = currentBadge.name;

    if (nextBadge) {
        const progressBooks = books;
        const targetBooks = nextBadge.min;
        const percent = Math.max(0, (progressBooks / targetBooks) * 100);
        const remaining = nextBadge.min - books;

        goalText.innerText = `Next: ${nextBadge.name} (${targetBooks} books)`;
        goalProgressText.innerText = `${progressBooks} / ${targetBooks}`;
        progressBar.style.width = `${percent}%`;
        goalRemaining.innerText = (remaining > 0) ? `You need to donate ${remaining} more books!` : `You've completed this goal!`;
    } else {
        goalText.innerText = "You've achieved the highest badge!";
        goalProgressText.innerText = `${books} Books`;
        progressBar.style.width = '100%';
        goalRemaining.innerText = "You're a superstar! 🎉";
    }

    // Populate History
    historyList.innerHTML = "";
    const history = mockHistoryNEXBOOK[name] || [{ qty: books, date: "N/A" }];
    if (history.length === 0 || (history.length === 1 && history[0].date === "N/A")) {
        historyList.innerHTML = `<li class="text-gray-500 history-li-NEXBOOK" style="animation-delay: 200ms;">No history for this month.</li>`;
    } else {
        history.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = "flex justify-between items-center text-gray-600 p-2 bg-gray-50 rounded-lg history-li-NEXBOOK";
            li.style.animationDelay = `${(index * 100) + 200}ms`;
            li.innerHTML = `
            <span>${item.qty} books</span>
            <span class="text-sm font-medium text-gray-500">${item.date}</span>
        `;
            historyList.appendChild(li);
        });
    }

    // Populate Bio/Message
    if (rank <= 5) {
        bioSection.style.display = 'block';
        bioLocked.style.display = 'none';
        bioUnlocked.style.display = 'block';

        const message = mockMessagesNEXBOOK[name] || "This donor hasn't set a message yet.";
        bioText.innerText = message;
    } else {
        bioSection.style.display = 'block';
        bioLocked.style.display = 'block';
        bioUnlocked.style.display = 'none';
    }

    // Show modal
    modalNEXBOOK.classList.add('modal-visible-nexbook');
    document.body.classList.add('body-no-scroll-nexbook');

    // Delay chart creation — lazy-load Chart.js first
    setTimeout(async () => {
        try {
            await loadChartJS();
        } catch (e) { console.warn('Chart.js load failed:', e); return; }
        const chartCanvas = document.getElementById('modal-donation-chart-NEXBOOK');
        const graphData = mockGraphDataNEXBOOK[name] || mockGraphDataNEXBOOK["Default"];

        if (donationChartNEXBOOK) {
            donationChartNEXBOOK.destroy();
        }

        if (typeof Chart !== 'undefined') {
            donationChartNEXBOOK = new Chart(chartCanvas, {
                type: 'line',
                data: {
                    labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
                    datasets: [{
                        label: 'Books Donated',
                        data: graphData,
                        fill: true,
                        backgroundColor: 'rgba(79, 70, 229, 0.1)',
                        borderColor: 'rgba(79, 70, 229, 1)',
                        borderWidth: 2,
                        tension: 0.3,
                        pointBackgroundColor: 'rgba(79, 70, 229, 1)',
                    }]
                },
                options: {
                    animation: {
                        duration: 2000,
                        delay: 100,
                        easing: 'easeOutQuart'
                    },
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: { beginAtZero: true, ticks: { precision: 0 } },
                        x: { grid: { display: false } }
                    },
                    plugins: {
                        legend: { display: false }
                    }
                }
            });
        }
    }, 100);
}

function hideProfileModalNEXBOOK(event) {
    const modalNEXBOOK = document.getElementById('profile-modal-NEXBOOK');
    if (!modalNEXBOOK) return;
    const modalBackdrop = modalNEXBOOK.querySelector('.modal-backdrop-nexbook');
    if (event && event.target !== modalBackdrop && event.target !== modalNEXBOOK) {
        return;
    }
    modalNEXBOOK.classList.remove('modal-visible-nexbook');
    document.body.classList.remove('body-no-scroll-nexbook');

    // CRITICAL FIX: Restore body scroll perfectly
    const scrollY = savedScrollYNEXBOOK;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';

    // Restore scroll to exact position instantly
    window.scrollTo({
        top: scrollY,
        left: 0,
        behavior: 'instant'
    });
}

// Avatar Upload Functions
function triggerAvatarUploadNEXBOOK() {
    const fileInput = document.getElementById('avatar-upload-input-NEXBOOK');
    if (fileInput) {
        fileInput.click();
    }
}

async function uploadImageNEXBOOK(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
    }

    const statusElement = document.getElementById('avatar-upload-status-NEXBOOK');
    const modalAvatar = document.getElementById('modal-avatar-NEXBOOK');
    const mainProfileImg = document.getElementById('main-profile-img-NEXBOOK');
    const listProfileImg = document.getElementById('list-profile-img-you-NEXBOOK');
    const modalLoader = document.getElementById('modal-avatar-loader-NEXBOOK');
    const mainLoader = document.getElementById('main-profile-loader-NEXBOOK');

    try {
        // Show loaders
        if (modalLoader) {
            modalLoader.classList.remove('loader-hidden-nexbook');
            modalAvatar.classList.add('uploading-image-nexbook');
        }
        if (mainLoader) mainLoader.classList.remove('loader-hidden-nexbook');
        if (mainProfileImg) mainProfileImg.classList.add('uploading-image-nexbook');

        if (statusElement) {
            statusElement.textContent = 'Uploading...';
            statusElement.className = 'text-sm text-gray-950 mt-2';
        }

        // Compress image
        const compressedBlob = await compressImageNEXBOOK(file, 300);

        // New upload logic
        const reader = new FileReader();
        reader.readAsDataURL(compressedBlob);
        await new Promise((resolve, reject) => {
            reader.onloadend = async () => {
                const base64Image = reader.result.split(',')[1];
                try {
                    const response = await fetch('/.netlify/functions/upload', {
                        method: 'POST',
                        body: JSON.stringify({ image: base64Image }),
                    });
                    const data = await response.json();
                    if (data.success) {
                        console.log("Image Uploaded!", data.data.url);
                        const imageUrl = data.data.url;

                        // Update all avatar images
                        if (modalAvatar) modalAvatar.src = imageUrl;
                        if (mainProfileImg) mainProfileImg.src = imageUrl;
                        if (listProfileImg) listProfileImg.src = imageUrl;

                        // Save to localStorage
                        localStorage.setItem('userAvatarUrlNEXBOOK', imageUrl);

                        if (statusElement) {
                            statusElement.textContent = 'Photo updated successfully!';
                            statusElement.className = 'text-sm text-green-600 mt-2';
                            setTimeout(() => {
                                statusElement.textContent = '';
                            }, 3000);
                        }
                        resolve(); // Resolve the promise on success
                    } else {
                        console.error("Upload Error:", data);
                        reject(new Error(data.message || 'Upload failed'));
                    }
                } catch (error) {
                    console.error("Network Error:", error);
                    reject(error);
                }
            };
            reader.onerror = (error) => {
                console.error('FileReader error:', error);
                reject(error);
            }
        });
    } catch (error) {
        console.error('Upload error:', error);
        if (statusElement) {
            statusElement.textContent = 'Upload failed. Please try again.';
            statusElement.className = 'text-sm text-red-600 mt-2';
        }
    } finally {
        // Hide loaders
        if (modalLoader) {
            modalLoader.classList.add('loader-hidden-nexbook');
            modalAvatar.classList.remove('uploading-image-nexbook');
        }
        if (mainLoader) mainLoader.classList.add('loader-hidden-nexbook');
        if (mainProfileImg) mainProfileImg.classList.remove('uploading-image-nexbook');

        // Reset file input
        event.target.value = '';
    }
}

function compressImageNEXBOOK(file, maxWidth) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    resolve(blob);
                }, file.type, 0.8);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Load saved avatar on page load
function loadSavedAvatarNEXBOOK() {
    const savedAvatar = localStorage.getItem('userAvatarUrlNEXBOOK');
    if (savedAvatar) {
        const mainProfileImg = document.getElementById('main-profile-img-NEXBOOK');
        const listProfileImg = document.getElementById('list-profile-img-you-NEXBOOK');

        if (mainProfileImg) mainProfileImg.src = savedAvatar;
        if (listProfileImg) listProfileImg.src = savedAvatar;
    }
}

// Counter Animation
const animateCounterNEXBOOK = (el) => {
    const target = +el.getAttribute('data-target');
    if (el.dataset.animated === 'true' && +el.innerText.replace(/,/g, '') === target) return;

    el.dataset.animated = 'true';
    el.innerText = target.toLocaleString();
};

function runAllCountersNEXBOOK(fullList = false) {
    // Select cards from both Hall of Fame and Books Donors
    let selector = '';
    if (fullList) {
        selector = '#full-donor-list-NEXBOOK.glass-card, #full-list-NEXBOOK.glass-card';
    } else {
        selector = '#top-3-section-NEXBOOK> div > div, #top-3-section-NEXBOOK-donors > div > div';
    }
    const cards = document.querySelectorAll(selector);

    if (observerNEXBOOK) {
        observerNEXBOOK.disconnect();
    }
    observerNEXBOOK = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('card-in-view-NEXBOOK');
                const countersInEntry = entry.target.querySelectorAll('.counter-val-NEXBOOK');
                countersInEntry.forEach(animateCounterNEXBOOK);
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    cards.forEach(card => {
        observerNEXBOOK.observe(card);
    });
}

// Initialize counters and load avatars when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
        runAllCountersNEXBOOK(false);
        loadSavedAvatarNEXBOOK();
    });
} else {
    runAllCountersNEXBOOK(false);
    loadSavedAvatarNEXBOOK();
}

// === Block 9 ===
// ===================================
// EARLY PWA INSTALL FUNCTION STUB
// (Will be fully implemented by PWA script later)
// ===================================
window.installPWA = window.installPWA || function () {
    console.log('[PWA] Install function called but not yet fully loaded. Waiting...');
    return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
            if (window.pwaReady) {
                clearInterval(checkInterval);
                window.installPWA();
                resolve();
            }
        }, 50);
        // Timeout after 5 seconds
        setTimeout(() => {
            clearInterval(checkInterval);
            console.error('[PWA] Timeout waiting for PWA system');
            if (typeof showToast === 'function') {
                showToast('⚠️ Please refresh and try again');
            }
            resolve();
        }, 5000);
    });
};

function revealSite(target) {
    const hiddenContent = document.getElementById('hidden-content');
    const mainNav = document.getElementById('main-nav');

    // Remove hidden class and fade in
    hiddenContent.classList.remove('hidden');

    // Show navbar
    if (mainNav) {
        mainNav.classList.remove('hidden');
    }

    // Allow time for display:block to apply before changing opacity
    setTimeout(() => {
        hiddenContent.classList.remove('opacity-0');
    }, 10);

    // Scroll Logic
    if (target === 'explore') {
        // Scroll to the marquee section first
        setTimeout(() => {
            document.getElementById('marquee-section').scrollIntoView({ behavior: 'smooth' });
        }, 100);
    } else if (target === 'join') {
        // Scroll to join section
        setTimeout(() => {
            document.getElementById('join').scrollIntoView({ behavior: 'smooth' });
        }, 100);
    }
}

const nav = document.querySelector('nav');
let navTicking = false;
document.addEventListener('scroll', () => {
    if (!navTicking) {
        window.requestAnimationFrame(() => {
            if (window.scrollY > 50) {
                // Keep it clean on scroll too, no size change needed really if transparent
                nav.classList.add('py-4');
                nav.classList.remove('py-6');
            } else {
                nav.classList.add('py-6');
                nav.classList.remove('py-4');
            }
            navTicking = false;
        });
        navTicking = true;
    }
}, { passive: true });
