const fs = require('fs');
let content = fs.readFileSync('index.html', 'utf8');

const startMarker = '<!-- NEW: Synapse AI Promo Card -->';
const endMarker = '<!-- NEW: Free Books Section -->';

const startIndex = content.indexOf(startMarker);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  const replacement = `<!-- NEW: Synapse AI Promo Card -->
    <div class="relative w-full mx-auto p-4 sm:p-6 lg:p-8" style="background-color: transparent;">
        <div class="relative w-full max-w-[420px] mx-auto rounded-[2.5rem] p-8 md:p-10 apple-dark-glass cursor-pointer group transition-transform duration-700 ease-out hover:scale-[1.005]">
            <style>
                /* Apple Pro Typography settings */
                .apple-dark-glass {
                    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif;
                    -webkit-font-smoothing: antialiased;
                    -moz-osx-font-smoothing: grayscale;
                }
                
                /* Ultra-premium Deep Dark Glass */
                .apple-dark-glass {
                    /* Absolute dark gradient simulating polished dark metal/glass */
                    background: linear-gradient(180deg, rgba(28, 28, 30, 0.9) 0%, rgba(0, 0, 0, 0.95) 100%);
                    box-shadow: 
                        inset 0 1px 0px rgba(255, 255, 255, 0.15),  /* Crisp top highlight */
                        inset 0 0 0 1px rgba(255, 255, 255, 0.05),  /* Microscopic inner border */
                        0 30px 60px rgba(0, 0, 0, 0.6);             /* Deep elevation shadow */
                    backdrop-filter: blur(40px);
                    -webkit-backdrop-filter: blur(40px);
                }

                /* Metallic White Gradient for Heading */
                .text-silver-gradient {
                    background: linear-gradient(180deg, #FFFFFF 0%, #8E8E93 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    background-clip: text;
                }

                /* Button hover transition - smooth & weighty */
                .apple-btn-hover {
                    transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
                }
                @media (hover: hover) {
                    .apple-btn-hover:hover {
                        transform: scale(1.02);
                        box-shadow: 0 0 30px rgba(255, 255, 255, 0.2);
                        background-color: #ffffff;
                    }
                }
                
                /* Pill hover effect - snappy */
                .pill-hover {
                    transition: all 0.2s ease-out;
                }
                @media (hover: hover) {
                    .pill-hover:hover {
                        background-color: rgba(255, 255, 255, 0.12);
                        border-color: rgba(255, 255, 255, 0.2);
                    }
                }
            </style>
            
            <div class="flex flex-col text-left">
                
                <!-- Logo & Title Section -->
                <div class="flex items-center gap-4 mb-8">
                    <!-- Pure White Abstract AI Logo -->
                    <div class="w-11 h-11 flex-shrink-0 relative">
                        <div class="absolute inset-0 bg-white rounded-full md:blur-[10px] opacity-20"></div>
                        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" class="relative z-10">
                            <!-- Outer dotted ring -->
                            <circle cx="50" cy="50" r="42" stroke="white" stroke-width="1.5" stroke-dasharray="8 6" class="origin-center md:animate-[spin_40s_linear_infinite]" opacity="0.3"/>
                            <!-- Inner geometric shape -->
                            <path d="M50 20C66.5685 20 80 33.4315 80 50C80 66.5685 66.5685 80 50 80C33.4315 80 20 66.5685 20 50C20 33.4315 33.4315 20 50 20Z" stroke="white" stroke-width="2" opacity="0.9"/>
                            <path d="M50 32C59.9411 32 68 40.0589 68 50C68 59.9411 59.9411 68 50 68C40.0589 68 32 59.9411 32 50C32 40.0589 40.0589 32 50 32Z" stroke="white" stroke-width="1" opacity="0.4"/>
                            <!-- Solid Center Core -->
                            <circle cx="50" cy="50" r="8" fill="white"/>
                        </svg>
                    </div>
                    <h1 class="text-[22px] text-white font-medium tracking-tight">Synapse AI</h1>
                </div>

                <!-- Main Heading (Silver Gradient) -->
                <h2 class="text-[28px] leading-[1.15] font-semibold mb-4 tracking-tight text-silver-gradient">
                    Your Personal <br/>AI Classroom.
                </h2>

                <!-- Subheading -->
                <p class="text-[15px] text-[#A1A1A6] leading-relaxed mb-8 font-normal tracking-wide">
                    AI teachers, smart slides, and real-time voice explanations. A seamless intelligence engine.
                </p>

                <!-- Feature Tags (Dark Pills) -->
                <div class="flex flex-wrap gap-2.5 mb-12">
                    <!-- Tag 1: AI Teachers -->
                    <span class="pill-hover inline-flex items-center gap-2 px-3.5 py-2 bg-[#ffffff05] border border-[#ffffff10] rounded-full text-[#E5E5EA] text-[13px] font-medium md:backdrop-blur-md cursor-default shadow-sm">
                        <svg class="w-3.5 h-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                        AI Teachers
                    </span>
                    
                    <!-- Tag 2: AI Students -->
                    <span class="pill-hover inline-flex items-center gap-2 px-3.5 py-2 bg-[#ffffff05] border border-[#ffffff10] rounded-full text-[#E5E5EA] text-[13px] font-medium md:backdrop-blur-md cursor-default shadow-sm">
                        <svg class="w-3.5 h-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                        AI Students
                    </span>

                    <!-- Tag 3: Auto Slides -->
                    <span class="pill-hover inline-flex items-center gap-2 px-3.5 py-2 bg-[#ffffff05] border border-[#ffffff10] rounded-full text-[#E5E5EA] text-[13px] font-medium md:backdrop-blur-md cursor-default shadow-sm">
                        <svg class="w-3.5 h-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path></svg>
                        Auto Slides
                    </span>

                    <!-- Tag 4: Voice Sync -->
                    <span class="pill-hover inline-flex items-center gap-2 px-3.5 py-2 bg-[#ffffff05] border border-[#ffffff10] rounded-full text-[#E5E5EA] text-[13px] font-medium md:backdrop-blur-md cursor-default shadow-sm">
                        <svg class="w-3.5 h-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                        Voice Sync
                    </span>
                </div>

                <!-- Action Section -->
                <div class="flex flex-col gap-5">
                    <div class="flex items-center justify-between px-1">
                        <p class="text-[#8E8E93] text-[12px] font-medium tracking-wider uppercase">
                            Powered by 4 Core Agents
                        </p>
                        <div class="flex gap-1">
                            <div class="w-1.5 h-1.5 rounded-full bg-white/20"></div>
                            <div class="w-1.5 h-1.5 rounded-full bg-white/40"></div>
                            <div class="w-1.5 h-1.5 rounded-full bg-white/80 md:animate-pulse"></div>
                        </div>
                    </div>
                    
                    <!-- Pure White Apple Pro Button -->
                    <button class="w-full bg-[#F5F5F7] text-black rounded-full py-4 text-[15px] font-semibold flex justify-center items-center gap-2 apple-btn-hover group/btn">
                        <span>Enter Workspace</span>
                        <svg class="w-4 h-4 transform group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                </div>
                
            </div>
        </div>
    </div>
    
        `;
  
  content = content.substring(0, startIndex) + replacement + content.substring(endIndex);
  fs.writeFileSync('index.html', content);
  console.log('Replaced successfully');
} else {
  console.log('Markers not found');
}
