// TTSIO Application Logic & Screen Controller - Full Ecosystem with Gemini AI Flow

// Application State
const state = {
  currentView: 'landing', // 'landing' | 'dashboard' | 'levels' | 'play' | 'leaderboard' | 'settings' | 'admin-overview' | 'admin-create' | 'admin-modules' | 'admin-daily' | 'admin-students' | 'admin-reports' | 'login' | 'register'
  registerStep: 2,
  passwordVisible: false,
  selectedDifficulty: 'Medium',
  selectedCategory: 'All Categories',
  selectedLeaderboardTab: 'Minggu Ini',
  selectedSettingsTab: 'General',
  selectedAdminTab: 'Sedang Berjalan (Aktif)',
  activeClue: '1-across',
  volumeLevel: 80,
  sfxEnabled: true,
  dailyReminderEnabled: true,
  hintsRemaining: 3,
  isFlowModalOpen: false,
  isGeminiModalOpen: false,
  isGeneratingAI: false,
  isVictoryModalOpen: false,
  currentTopic: 'Ibukota & Geografi Asia Tenggara',
  currentSubject: 'Geografi (IPS)',
  currentGrade: 'Kelas VII',
  currentWords: [
    { word: 'JAKARTA', clue: 'Ibukota Indonesia di pulau Jawa bagian barat', num: 1, dir: 'across' },
    { word: 'BANGKOK', clue: 'Ibukota Thailand dengan sebutan Krung Thep', num: 2, dir: 'down' },
    { word: 'MANILA', clue: 'Ibukota negara Filipina di kawasan teluk Luzon', num: 3, dir: 'across' },
    { word: 'HANOI', clue: 'Ibukota Vietnam di tepi Sungai Merah', num: 4, dir: 'across' },
    { word: 'KUALALUMPUR', clue: 'Ibukota Malaysia dengan Menara Kembar Petronas', num: 5, dir: 'down' }
  ],
  userStats: {
    level: 14,
    streak: 7,
    hearts: 12,
    xpCurrent: 2450,
    xpMax: 3000,
    bestStreak: 5,
    ttsCompleted: 12,
    accuracyRate: 89,
    topicProgress: 75
  },
  dockCategory: 'auto'
};

// Playful SVG Icons Suite
const icons = {
  crosswordLogo: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path><path d="M9 3v18"></path><path d="M15 3v18"></path></svg>`,
  home: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>`,
  play: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>`,
  levels: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"></path><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>`,
  leaderboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>`,
  settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
  logout: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>`,
  fire: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>`,
  heart: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path></svg>`,
  calendar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
  arrowLeft: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>`,
  mail: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>`,
  lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
  eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
  grid: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>`,
  zap: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`,
  search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>`,
  plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 12h14"></path><path d="M12 5v14"></path></svg>`,
  users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  book: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path><path d="M6 6h10"></path><path d="M6 10h10"></path></svg>`,
  barChart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="20" x2="12" y2="10"></line><line x1="18" y1="20" x2="18" y2="4"></line><line x1="6" y1="20" x2="6" y2="16"></line></svg>`,
  clock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
  target: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>`,

  // Playful specialized SVG icons (replaces raw emojis with clean vector graphics)
  mapPlayful: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon><line x1="9" y1="3" x2="9" y2="18"></line><line x1="15" y1="6" x2="15" y2="21"></line><circle cx="9" cy="9" r="1.5" fill="#FBBF24"></circle></svg>`,
  studentPlayful: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"></path></svg>`,
  teacherPlayful: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="13" rx="2"></rect><path d="M8 21h8"></path><path d="M12 16v5"></path><path d="m7 8 2.5 2.5 5.5-5.5"></path></svg>`,
  keyPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3"></path></svg>`,
  gamepadPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="12" x2="10" y2="12"></line><line x1="8" y1="10" x2="8" y2="14"></line><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line><rect x="2" y="6" width="20" height="12" rx="6"></rect></svg>`,
  sparklesPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"></path></svg>`,
  trophyPlayful: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>`,
  chartPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>`,
  crownPlayful: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"></path></svg>`,
  bulbPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.76.76 1.23 1.52 1.41 2.5"></path></svg>`,
  compassPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>`,
  clockPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
  firePlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>`,
  targetPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>`,
  checkPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
  usersPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  bookPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path><path d="M6 6h10"></path><path d="M6 10h10"></path></svg>`,
  calendarPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
  rocketPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path><path d="M9 12H4s.55-3.03 2-4.5c1.62-1.63 5-2 5-2"></path><path d="M12 15v5s3.03-.55 4.5-2c1.63-1.62 2-5 2-5"></path></svg>`,
  planetPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"></circle><path d="M2.5 16c3-1 7.5-3 12.5-3s6.5 1 6.5 1"></path><path d="M2.5 12c2.5-3 8-6 15-4"></path></svg>`,
  dnaPlayful: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c6.667-6 13.333 0 20-6"></path><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"></path><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"></path><path d="m17 6-2.5-2.5"></path><path d="m14 8-1-1"></path><path d="m7 18 2.5 2.5"></path><path d="m3.5 14.5.5.5"></path><path d="m20 9 .5.5"></path><path d="m6.5 12.5 1 1"></path><path d="m16.5 10.5 1 1"></path><path d="M10 16 9 15"></path></svg>`
};

window.setDockCategory = function(cat) {
  state.dockCategory = cat;
  render();
};

// Global Render App
function render() {
  const app = document.getElementById('app');
  app.innerHTML = `
    ${renderView(state.currentView)}
    ${state.isFlowModalOpen ? renderFlowModal() : ''}
    ${state.isGeminiModalOpen ? renderGeminiModal() : ''}
    ${state.isVictoryModalOpen ? renderVictoryModal() : ''}
    ${renderDemoDock()}
  `;
}

function renderView(view) {
  switch (view) {
    case 'dashboard':
      return renderDashboardView();
    case 'levels':
      return renderLevelsView();
    case 'play':
      return renderPlayScreenView();
    case 'leaderboard':
      return renderLeaderboardView();
    case 'settings':
      return renderSettingsView();
    case 'admin-overview':
      return renderAdminOverviewView();
    case 'admin-create':
      return renderAdminCreateView();
    case 'admin-modules':
      return renderAdminModulesView();
    case 'admin-daily':
      return renderAdminDailyView();
    case 'admin-students':
      return renderAdminStudentsView();
    case 'admin-reports':
      return renderAdminReportsView();
    case 'admin':
      return renderAdminOverviewView();
    case 'login':
      return renderLoginView();
    case 'register':
      return renderRegisterView();
    case 'landing':
    default:
      return renderLandingView();
  }
}

window.navigateTo = function(viewName) {
  state.currentView = viewName;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
};

// ========================================================
// SIDEBARS & TOPBAR HELPERS
// ========================================================
function renderUserSidebar(activeNav) {
  return `
    <aside class="dash-sidebar">
      <div class="dash-logo-area">
        <div class="brand-badge cursor-pointer" onclick="navigateTo('landing')">
          <div class="brand-icon-box">${icons.crosswordLogo}</div>
          <span>TTSIO</span>
        </div>
      </div>
      <nav class="dash-menu">
        <a class="dash-menu-item ${activeNav === 'home' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('dashboard')">
          <span class="dash-menu-icon" style="${activeNav === 'home' ? 'color: #F05D38;' : ''}">${icons.home}</span>
          <span>Home</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'play' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('play')">
          <span class="dash-menu-icon">${icons.play}</span>
          <span>Play</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'levels' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('levels')">
          <span class="dash-menu-icon">${icons.levels}</span>
          <span>Levels</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'leaderboard' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('leaderboard')">
          <span class="dash-menu-icon">${icons.leaderboard}</span>
          <span>Leaderboard</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'settings' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('settings')">
          <span class="dash-menu-icon">${icons.settings}</span>
          <span>Settings</span>
        </a>
      </nav>
      <div class="dash-sidebar-footer">
        <button class="btn-sidebar-logout" onclick="navigateTo('landing')">
          ${icons.logout}
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  `;
}

function renderUserTopbar() {
  return `
    <header class="dash-topbar">
      <div class="dash-level-group">
        <span class="dash-level-text">Level ${state.userStats.level}</span>
        <span class="badge-streak">
          ${icons.fire}
          <span>${state.userStats.streak} DAYS STREAK</span>
        </span>
      </div>
      <div class="dash-user-metrics">
        <div class="dash-heart-count">
          ${icons.heart}
          <span>${state.userStats.hearts}</span>
        </div>
        <div class="dash-xp-progress">
          <div class="dash-xp-track">
            <div class="dash-xp-bar" style="width: ${(state.userStats.xpCurrent / state.userStats.xpMax) * 100}%;"></div>
          </div>
          <span class="dash-xp-text">${state.userStats.xpCurrent}/${state.userStats.xpMax} XP</span>
        </div>
        <button class="chip-btn" onclick="openFlowModal()" style="background: #F3EEFE; color: #7C3AED; border-color: #DDD6FE; font-size: 12px; padding: 4px 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">
          ${icons.mapPlayful} <span>Peta Alur</span>
        </button>
        <button class="chip-btn" onclick="navigateTo('admin-overview')" style="background: #FFF0EB; color: #F05D38; border-color: #FCD3C1; font-size: 12px; padding: 4px 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">
          ${icons.teacherPlayful} <span>Portal Guru</span>
        </button>
      </div>
    </header>
  `;
}

function renderAdminSidebar(activeNav) {
  return `
    <aside class="dash-sidebar" style="background: #FAF7EE;">
      <div class="dash-logo-area">
        <div class="brand-badge cursor-pointer" onclick="navigateTo('landing')">
          <div class="brand-icon-box" style="background: #F05D38; color: #FFF;">${icons.crosswordLogo}</div>
          <div style="display: flex; flex-direction: column;">
            <span>TTSIO</span>
            <span class="admin-badge-role">Portal Guru</span>
          </div>
        </div>
      </div>
      <nav class="dash-menu">
        <a class="dash-menu-item ${activeNav === 'overview' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('admin-overview')">
          <span class="dash-menu-icon" style="${activeNav === 'overview' ? 'color: #F05D38;' : ''}">${icons.barChart}</span>
          <span>Ringkasan Overview</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'create' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('admin-create')">
          <span class="dash-menu-icon" style="${activeNav === 'create' ? 'color: #F05D38;' : ''}">${icons.plus}</span>
          <span>Buat Modul TTS (AI)</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'modules' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('admin-modules')">
          <span class="dash-menu-icon" style="${activeNav === 'modules' ? 'color: #F05D38;' : ''}">${icons.book}</span>
          <span>Bank Soal & Stage</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'daily' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('admin-daily')">
          <span class="dash-menu-icon" style="${activeNav === 'daily' ? 'color: #F05D38;' : ''}">${icons.calendar}</span>
          <span>Tantangan Harian</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'students' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('admin-students')">
          <span class="dash-menu-icon" style="${activeNav === 'students' ? 'color: #F05D38;' : ''}">${icons.users}</span>
          <span>Siswa & Kelas</span>
        </a>
        <a class="dash-menu-item ${activeNav === 'reports' ? 'active' : ''}" href="javascript:void(0)" onclick="navigateTo('admin-reports')">
          <span class="dash-menu-icon" style="${activeNav === 'reports' ? 'color: #F05D38;' : ''}">${icons.barChart}</span>
          <span>Laporan & Statistik</span>
        </a>
      </nav>
      <div class="dash-sidebar-footer">
        <div style="background: #FFF; border: 1px solid #ECE7DA; border-radius: 12px; padding: 10px; margin-bottom: 10px; display: flex; align-items: center; gap: 10px;">
          <div style="width: 32px; height: 32px; border-radius: 50%; background: #3B3835; color: #FFF; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px;">HY</div>
          <div style="flex: 1; font-size: 11.5px; line-height: 1.2;">
            <div style="font-weight: 800;">Bpk. Haryono</div>
            <div style="color: #78716C;">Guru IPS & IPA</div>
          </div>
        </div>
        <button class="chip-btn" onclick="openFlowModal()" style="width: 100%; margin-bottom: 8px; font-size: 12px; padding: 6px 10px; background: #F3EEFE; color: #7C3AED; border-color: #DDD6FE; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 6px;">
          ${icons.mapPlayful} <span>Peta Alur Sistem</span>
        </button>
        <button class="btn-sidebar-logout" style="background: #1C1917;" onclick="navigateTo('dashboard')">
          <span>Kembali ke Siswa</span>
        </button>
      </div>
    </aside>
  `;
}

// ========================================================
// 1. ADMIN REPORTS & STATS (Screenshot 1)
// ========================================================
function renderAdminReportsView() {
  return `
    <div class="dashboard-layout">
      ${renderAdminSidebar('reports')}
      <main class="dash-main">
        <header class="dash-topbar">
          <div>
            <div style="font-size: 12px; color: #78716C; font-weight: 700; text-transform: uppercase;">Portal Guru / Laporan & Statistik</div>
            <h1 style="font-size: 24px; font-weight: 800; color: #1C1917;">Laporan & Statistik Pembelajaran</h1>
          </div>
          <div class="admin-top-actions">
            <button class="chip-btn" style="display: flex; align-items: center; gap: 6px;">
              <span>📅</span> Periode: 30 Hari Terakhir ▼
            </button>
            <button class="btn-outline-pill" style="padding: 8px 18px; font-size: 13px;" onclick="showToast('Mengunduh PDF Laporan...')">
              Unduh PDF Laporan
            </button>
            <button class="btn-orange-pill" style="padding: 8px 20px; font-size: 13px;" onclick="showToast('Format Laporan Baru')">
              + Buat Format Laporan
            </button>
          </div>
        </header>

        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px;">
          <!-- Left Column: Bar Chart & Class Comparison -->
          <div>
            <!-- Dual Bar Chart Card -->
            <div class="chart-container-card">
              <div class="chart-header">
                <div>
                  <h2 style="font-size: 17px; font-weight: 800; color: #1C1917; margin-bottom: 2px;">Tren Rata-rata Skor & Partisipasi Mingguan</h2>
                  <p style="font-size: 13px; color: #78716C;">Perkembangan nilai rata-rata siswa dan tingkat penyelesaian tugas per minggu.</p>
                </div>
                <div class="chart-legend">
                  <div class="legend-item"><span class="legend-dot" style="background: #F05D38;"></span> Rata-rata Skor</div>
                  <div class="legend-item"><span class="legend-dot" style="background: #10B981;"></span> Partisipasi (%)</div>
                </div>
              </div>

              <!-- Bar visual -->
              <div class="bar-chart-visual">
                <div class="chart-bar-group">
                  <div class="chart-bars-wrap">
                    <div class="chart-bar score" style="height: 105px;" title="Skor: 72"></div>
                    <div class="chart-bar part" style="height: 115px;" title="Partisipasi: 78%"></div>
                  </div>
                  <span class="chart-col-label">Minggu 1</span>
                </div>

                <div class="chart-bar-group">
                  <div class="chart-bars-wrap">
                    <div class="chart-bar score" style="height: 118px;" title="Skor: 78"></div>
                    <div class="chart-bar part" style="height: 125px;" title="Partisipasi: 82%"></div>
                  </div>
                  <span class="chart-col-label">Minggu 2</span>
                </div>

                <div class="chart-bar-group">
                  <div class="chart-bars-wrap">
                    <div class="chart-bar score" style="height: 122px;" title="Skor: 81"></div>
                    <div class="chart-bar part" style="height: 130px;" title="Partisipasi: 85%"></div>
                  </div>
                  <span class="chart-col-label">Minggu 3</span>
                </div>

                <div class="chart-bar-group">
                  <div class="chart-bars-wrap">
                    <div class="chart-bar score" style="height: 130px;" title="Skor: 84"></div>
                    <div class="chart-bar part" style="height: 136px;" title="Partisipasi: 87%"></div>
                  </div>
                  <span class="chart-col-label">Minggu 4</span>
                </div>

                <div class="chart-bar-group">
                  <div class="chart-bars-wrap">
                    <div class="chart-bar score" style="height: 128px;" title="Skor: 83"></div>
                    <div class="chart-bar part" style="height: 132px;" title="Partisipasi: 86%"></div>
                  </div>
                  <span class="chart-col-label">Minggu 5</span>
                </div>

                <div class="chart-bar-group">
                  <div class="chart-bars-wrap">
                    <div class="chart-bar score" style="height: 145px; background: #DE4C27;" title="Puncak: 89.2"></div>
                    <div class="chart-bar part" style="height: 150px; background: #059669;" title="Partisipasi: 94%"></div>
                  </div>
                  <span class="chart-col-label active">Minggu 6 (Aktif)</span>
                </div>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 12.5px; color: #78716C;">
                <span>🟢 Nilai rata-rata meningkat <strong>4.8%</strong> dibanding bulan sebelumnya. Partisipasi stabil &gt; 85%.</span>
                <span class="level-status-pill done" style="font-size: 11px;">Puncak Skor: 89.2% (Minggu 6)</span>
              </div>
            </div>

            <!-- Class Comparison Table -->
            <div class="leaderboard-table-card">
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 18px 20px 10px;">
                <div>
                  <h3 style="font-size: 16px; font-weight: 800;">Perbandingan Performa Antar Rombel</h3>
                  <div style="font-size: 12px; color: #78716C;">Hasil kumulatif pengerjaan modul pembelajaran TTS</div>
                </div>
                <span style="font-size: 12px; font-weight: 700; color: #F05D38; cursor: pointer;">Urutkan per Skor ▼</span>
              </div>
              <table class="lb-table">
                <thead>
                  <tr>
                    <th>Rombel</th>
                    <th>Wali Kelas</th>
                    <th>Siswa</th>
                    <th>Modul Selesai</th>
                    <th>Rata-rata Skor</th>
                    <th>Partisipasi</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Kelas VII-A</strong></td>
                    <td>Bpk. Haryono</td>
                    <td>24 Siswa</td>
                    <td>24/24 Modul</td>
                    <td style="font-weight: 800; color: #F05D38;">88.5</td>
                    <td><div style="color: #0A7D75; font-weight: 700;">96.0%</div></td>
                    <td><span class="level-status-pill done">Sangat Baik</span></td>
                  </tr>
                  <tr>
                    <td><strong>Kelas VII-B</strong></td>
                    <td>Ibu Pertiwi</td>
                    <td>26 Siswa</td>
                    <td>22/24 Modul</td>
                    <td style="font-weight: 800; color: #F05D38;">84.0</td>
                    <td><div style="color: #0A7D75; font-weight: 700;">92.5%</div></td>
                    <td><span class="level-status-pill done">Optimal</span></td>
                  </tr>
                  <tr>
                    <td><strong>Kelas VIII-C</strong></td>
                    <td>Bpk. Ridwan</td>
                    <td>25 Siswa</td>
                    <td>18/24 Modul</td>
                    <td style="font-weight: 800; color: #D97706;">79.2</td>
                    <td><div style="color: #D97706; font-weight: 700;">78.0%</div></td>
                    <td><span class="level-status-pill now">Perlu Perhatian</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Right Column: Topic Mastery & Remedial -->
          <div>
            <div class="side-info-card">
              <div class="side-info-header">
                <span>🎯</span>
                <span>Penguasaan Materi (Topik)</span>
              </div>
              <p style="font-size: 12px; color: #78716C; margin-bottom: 14px;">Berdasarkan persentase akurasi jawaban siswa</p>

              <div style="margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-bottom: 4px;">
                  <span>Ibu Kota & Geografi Asia</span>
                  <span style="color: #0A7D75;">91%</span>
                </div>
                <div class="game-progress-track" style="width: 100%; height: 6px;"><div class="game-progress-fill" style="width: 91%;"></div></div>
              </div>

              <div style="margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-bottom: 4px;">
                  <span>Pahlawan Nasional Indonesia</span>
                  <span style="color: #0A7D75;">85%</span>
                </div>
                <div class="game-progress-track" style="width: 100%; height: 6px;"><div class="game-progress-fill" style="width: 85%;"></div></div>
              </div>

              <div style="margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-bottom: 4px;">
                  <span>Istilah Anatomi & Biologi</span>
                  <span style="color: #D97706;">70%</span>
                </div>
                <div class="game-progress-track" style="width: 100%; height: 6px;"><div class="game-progress-fill" style="width: 70%; background: #F59E0B;"></div></div>
              </div>

              <div style="margin-bottom: 18px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-bottom: 4px;">
                  <span>Rumus & Tata Surya (Fisika)</span>
                  <span style="color: #E11D48;">64%</span>
                </div>
                <div class="game-progress-track" style="width: 100%; height: 6px;"><div class="game-progress-fill" style="width: 64%; background: #E11D48;"></div></div>
              </div>

              <button class="btn-outline-pill" style="width: 100%; font-size: 12.5px; padding: 8px;">Detail Analisis Materi Lain</button>
            </div>

            <!-- Remedial Topics -->
            <div class="side-info-card">
              <div class="side-info-header">
                <span>⚠️</span>
                <span>Topik yang Perlu Remidi</span>
              </div>
              <p style="font-size: 12px; color: #78716C; margin-bottom: 14px;">Topik dengan akurasi &lt; 75% membutuhkan pengayaan</p>

              <div style="border-bottom: 1px solid #ECE7DA; padding-bottom: 10px; margin-bottom: 10px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 800;">
                  <span>Tata Surya & Galaksi</span>
                  <span style="color: #E11D48;">32% Salah</span>
                </div>
                <div style="font-size: 11.5px; color: #78716C;">Banyak salah pada urutan planet dari matahari</div>
              </div>

              <div style="border-bottom: 1px solid #ECE7DA; padding-bottom: 12px; margin-bottom: 10px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 800;">
                  <span>Sistem Peredaran Darah</span>
                  <span style="color: #E11D48;">28% Salah</span>
                </div>
                <div style="font-size: 11.5px; color: #78716C; margin-bottom: 6px;">Kebingungan antara fungsi vena & arteri</div>
                <button class="btn-orange-pill" style="padding: 4px 10px; font-size: 11px; background: linear-gradient(135deg, #F05D38 0%, #7C3AED 100%);" onclick="triggerRemedialGemini('Sistem Peredaran Darah Manusia', 'Biologi / IPA')">
                  ✨ Buat TTS Remidi Gemini AI &gt;
                </button>
              </div>

              <div>
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 800;">
                  <span>Perjanjian Linggarjati</span>
                  <span style="color: #D97706;">25% Salah</span>
                </div>
                <div style="font-size: 11.5px; color: #78716C;">Salah pada tanggal & tokoh penandatangan</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

// ========================================================
// 2. ADMIN STUDENTS & CLASS MANAGEMENT (Screenshot 2)
// ========================================================
function renderAdminStudentsView() {
  return `
    <div class="dashboard-layout">
      ${renderAdminSidebar('students')}
      <main class="dash-main">
        <header class="dash-topbar">
          <div>
            <div style="font-size: 12px; color: #78716C; font-weight: 700; text-transform: uppercase;">Portal Guru / Siswa & Kelas</div>
            <h1 style="font-size: 24px; font-weight: 800; color: #1C1917;">Manajemen Siswa & Kelas</h1>
          </div>
          <div class="admin-top-actions">
            <button class="btn-outline-pill" style="padding: 8px 18px; font-size: 13px;" onclick="showToast('Impor data dari CSV/Excel...')">
              Impor Data Siswa (CSV/Excel)
            </button>
            <button class="btn-orange-pill" style="padding: 8px 20px; font-size: 13px;" onclick="showToast('Buka Form Tambah Siswa')">
              + Tambah Siswa / Buat Akun
            </button>
          </div>
        </header>

        <!-- 4 Stat Cards -->
        <div class="admin-stats-four-grid">
          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">TOTAL SISWA AKTIF</span>
              <span class="stat-icon-square yellow icon-pop" style="width: 32px; height: 32px;">${icons.usersPlayful}</span>
            </div>
            <div class="admin-stat-number">180 Siswa</div>
            <div style="font-size: 12px; color: #F05D38; font-weight: 700;">+12 Siswa baru bulan ini</div>
          </div>

          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">RATA-RATA PENYELESAIAN</span>
              <span class="stat-icon-square cyan icon-pop" style="width: 32px; height: 32px;">${icons.checkPlayful}</span>
            </div>
            <div class="admin-stat-number">84.4%</div>
            <div style="font-size: 12px; color: #0A7D75; font-weight: 700;">Rata-rata pengerjaan TTS mingguan</div>
          </div>

          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">TOTAL XP TERKUMPUL</span>
              <span class="stat-icon-square yellow icon-pop" style="width: 32px; height: 32px;">${icons.sparklesPlayful}</span>
            </div>
            <div class="admin-stat-number">148,250 XP</div>
            <div style="font-size: 12px; color: #D97706; font-weight: 700;">Rata-rata 823 XP per siswa</div>
          </div>

          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">SISWA PERLU BANTUAN</span>
              <span class="stat-icon-square purple icon-pop" style="width: 32px; height: 32px; background: #FEE2E2; color: #DC2626;">${icons.targetPlayful}</span>
            </div>
            <div class="admin-stat-number" style="color: #DC2626;">8 Siswa</div>
            <div style="font-size: 12px; color: #DC2626; font-weight: 700;">Belum submit tugas &gt; 3 hari</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 2.1fr 1fr; gap: 24px;">
          <!-- Left: Students Table -->
          <div>
            <div class="category-chips-row" style="margin-bottom: 16px;">
              <button class="chip-btn active" style="background: #F05D38; border-color: #F05D38;">SEMUA KELAS (180)</button>
              <button class="chip-btn">KELAS VII-A (24)</button>
              <button class="chip-btn">KELAS VII-B (26)</button>
              <button class="chip-btn">KELAS VIII-A (25)</button>
              <button class="chip-btn">KELAS VIII-B (25)</button>
            </div>

            <!-- Search & Filters -->
            <div style="display: flex; gap: 12px; margin-bottom: 16px;">
              <input type="text" class="input-box" style="flex: 1; padding-left: 14px;" placeholder="Cari siswa berdasarkan nama, NISN, atau kelas..." />
              <button class="btn-orange-pill btn-tactile-3d" style="padding: 10px 18px; font-size: 13px;" onclick="showToast('Filter diterapkan')">Terapkan Filter</button>
            </div>

            <div class="leaderboard-table-card">
              <div style="padding: 14px 20px; font-weight: 800; font-size: 15px; border-bottom: 1px solid var(--border-light); background: #FAF7EE;">
                Daftar Anggota Siswa (Kelas VII-A • 24 Siswa)
              </div>
              <table class="lb-table">
                <thead>
                  <tr>
                    <th>Siswa</th>
                    <th>Kelas & NISN</th>
                    <th>Modul Selesai</th>
                    <th>Total Skor & XP</th>
                    <th>Streak</th>
                    <th>Tingkat Akurasi</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><div class="lb-user-cell"><div class="lb-avatar" style="background: #FFE4D6; color: #DE4C27; font-weight: 800; font-size: 12.5px;">AA</div><div><strong>Anisa Azzahra</strong><div style="font-size: 11px; color: #78716C;">anisa@gmail.com</div></div></div></td>
                    <td>VII-A (2108)</td>
                    <td>24/24 Selesai</td>
                    <td><strong style="color: #F05D38;">4,250 XP</strong></td>
                    <td><span style="display: inline-flex; align-items: center; gap: 3px;">${icons.firePlayful} 14 Hari</span></td>
                    <td><span class="level-status-pill done">94%</span></td>
                    <td><button class="chip-btn" style="padding: 4px 10px; font-size: 11px;" onclick="showToast('Detail Siswa Anisa')">Detail</button></td>
                  </tr>
                  <tr>
                    <td><div class="lb-user-cell"><div class="lb-avatar" style="background: #E0F2FE; color: #0284C7; font-weight: 800; font-size: 12.5px;">BS</div><div><strong>Budi Santoso</strong><div style="font-size: 11px; color: #78716C;">budi@gmail.com</div></div></div></td>
                    <td>VII-A (2112)</td>
                    <td>22/24 Selesai</td>
                    <td><strong style="color: #F05D38;">2,850 XP</strong></td>
                    <td><span style="display: inline-flex; align-items: center; gap: 3px;">${icons.firePlayful} 5 Hari</span></td>
                    <td><span class="level-status-pill done">82%</span></td>
                    <td><button class="chip-btn" style="padding: 4px 10px; font-size: 11px;" onclick="showToast('Detail Siswa Budi')">Detail</button></td>
                  </tr>
                  <tr>
                    <td><div class="lb-user-cell"><div class="lb-avatar" style="background: #FEF3C7; color: #B45309; font-weight: 800; font-size: 12.5px;">JS</div><div><strong>Jonathan Smith</strong><div style="font-size: 11px; color: #78716C;">jonathan@gmail.com</div></div></div></td>
                    <td>VII-A (2115)</td>
                    <td>24/24 Selesai</td>
                    <td><strong style="color: #F05D38;">3,890 XP</strong></td>
                    <td><span style="display: inline-flex; align-items: center; gap: 3px;">${icons.firePlayful} 10 Hari</span></td>
                    <td><span class="level-status-pill done">91%</span></td>
                    <td><button class="chip-btn" style="padding: 4px 10px; font-size: 11px;" onclick="showToast('Detail Siswa Jonathan')">Detail</button></td>
                  </tr>
                  <tr>
                    <td><div class="lb-user-cell"><div class="lb-avatar" style="background: #FCE7F3; color: #BE185D; font-weight: 800; font-size: 12.5px;">SF</div><div><strong>Siti Fatimah</strong><div style="font-size: 11px; color: #78716C;">siti@gmail.com</div></div></div></td>
                    <td>VII-A (2120)</td>
                    <td>23/24 Selesai</td>
                    <td><strong style="color: #F05D38;">3,120 XP</strong></td>
                    <td><span style="display: inline-flex; align-items: center; gap: 3px;">${icons.firePlayful} 6 Hari</span></td>
                    <td><span class="level-status-pill done">87%</span></td>
                    <td><button class="chip-btn" style="padding: 4px 10px; font-size: 11px;" onclick="showToast('Detail Siswa Siti')">Detail</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Right Column: Classes Distribution -->
          <div>
            <div class="side-info-card">
              <div class="side-info-header">
                <span class="playful-icon-badge badge-teal icon-pop">${icons.bookPlayful}</span>
                <span>Distribusi Kelas Aktif</span>
              </div>

              <div class="module-list-card" style="margin-bottom: 8px;">
                <div>
                  <div style="font-weight: 800;">Kelas VII-A</div>
                  <div style="font-size: 12px; color: #78716C;">24 Siswa • Akurasi 88.5%</div>
                </div>
                <button class="chip-btn" style="font-size: 11px; padding: 4px 10px;">Kelola</button>
              </div>

              <div class="module-list-card" style="margin-bottom: 8px;">
                <div>
                  <div style="font-weight: 800;">Kelas VII-B</div>
                  <div style="font-size: 12px; color: #78716C;">26 Siswa • Akurasi 84.0%</div>
                </div>
                <button class="chip-btn" style="font-size: 11px; padding: 4px 10px;">Kelola</button>
              </div>

              <div class="module-list-card" style="margin-bottom: 8px;">
                <div>
                  <div style="font-weight: 800;">Kelas VIII-A</div>
                  <div style="font-size: 12px; color: #78716C;">25 Siswa • Akurasi 81.2%</div>
                </div>
                <button class="chip-btn" style="font-size: 11px; padding: 4px 10px;">Kelola</button>
              </div>

              <div class="module-list-card" style="margin-bottom: 16px;">
                <div>
                  <div style="font-weight: 800;">Kelas VIII-B</div>
                  <div style="font-size: 12px; color: #78716C;">25 Siswa • Akurasi 79.2%</div>
                </div>
                <button class="chip-btn" style="font-size: 11px; padding: 4px 10px;">Kelola</button>
              </div>

              <button class="btn-outline-pill" style="width: 100%; font-size: 12.5px; padding: 8px;" onclick="showToast('Tambah Rombel Baru')">
                + Tambah Rombel Baru
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

// ========================================================
// 3. ADMIN BANK SOAL & STAGE MANAGEMENT (Screenshot 3)
// ========================================================
function renderAdminModulesView() {
  return `
    <div class="dashboard-layout">
      ${renderAdminSidebar('modules')}
      <main class="dash-main">
        <header class="dash-topbar">
          <div>
            <div style="font-size: 12px; color: #78716C; font-weight: 700; text-transform: uppercase;">Portal Guru / Bank Soal & Manajemen Stage</div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <h1 style="font-size: 24px; font-weight: 800; color: #1C1917;">Bank Soal & Manajemen Stage</h1>
              <span class="badge-streak" style="font-size: 10px; padding: 3px 10px;">48 MODUL AKTIF</span>
            </div>
          </div>
          <div class="admin-top-actions">
            <button class="btn-outline-pill" style="padding: 8px 18px; font-size: 13px;" onclick="showToast('Import Soal Excel/CSV...')">
              Import Soal (Excel / CSV)
            </button>
            <button class="btn-orange-pill" style="padding: 8px 20px; font-size: 13px;" onclick="navigateTo('admin-create')">
              + Tambah Stage / Modul Baru
            </button>
          </div>
        </header>

        <!-- Search & Filter Chips -->
        <div style="margin-bottom: 20px;">
          <input type="text" class="input-box" style="padding-left: 16px; margin-bottom: 14px;" placeholder="Cari judul modul, topik, atau kata kunci pertanyaan..." />
          <div class="category-chips-row" style="margin-bottom: 0;">
            <button class="chip-btn active">Semua Modul (48)</button>
            <button class="chip-btn">Geografi & Peta (14)</button>
            <button class="chip-btn">Bahasa & Kosakata (12)</button>
            <button class="chip-btn">Sains & Alam (12)</button>
            <button class="chip-btn">Sejarah Populer (10)</button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px;">
          <!-- Modules List -->
          <div>
            <!-- Module 1 -->
            <div class="stage-main-card" style="margin-bottom: 16px; padding: 22px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                <div>
                  <div style="display: flex; gap: 8px; margin-bottom: 4px;">
                    <span class="level-status-pill done">Level Aktif</span>
                    <span class="level-status-pill" style="background: #FEF3D6; color: #D97706;">24 Siswa Selesai</span>
                  </div>
                  <h3 style="font-size: 18px; font-weight: 800;">Ibukota & Geografi Asia Tenggara</h3>
                  <p style="font-size: 13px; color: #78716C;">Menguji pemahaman ibukota dan geografi negara-negara anggota ASEAN.</p>
                </div>
                <div style="display: flex; gap: 8px;">
                  <button class="chip-btn" style="font-size: 12px;" onclick="navigateTo('play')">Preview</button>
                  <button class="btn-orange-pill" style="padding: 6px 14px; font-size: 12px;" onclick="navigateTo('admin-create')">Edit Modul</button>
                </div>
              </div>
              <div style="display: flex; gap: 24px; font-size: 12.5px; border-top: 1px solid #ECE7DA; padding-top: 12px;">
                <span><strong>10 Kata</strong> / TTS</span>
                <span>Penyelesaian: <strong>75%</strong></span>
                <span>Akurasi: <strong style="color: #0A7D75;">88.5%</strong></span>
              </div>
            </div>

            <!-- Module 2 -->
            <div class="stage-main-card" style="margin-bottom: 16px; padding: 22px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                <div>
                  <div style="display: flex; gap: 8px; margin-bottom: 4px;">
                    <span class="level-status-pill done">Level Aktif</span>
                    <span class="level-status-pill" style="background: #E0F2FE; color: #0284C7;">18 Siswa Selesai</span>
                  </div>
                  <h3 style="font-size: 18px; font-weight: 800;">Kosakata Sains: Tata Surya & Atmosfer</h3>
                  <p style="font-size: 13px; color: #78716C;">Pengenalan istilah planet, lapisan udara, dan orbit gravitasi bumi.</p>
                </div>
                <div style="display: flex; gap: 8px;">
                  <button class="chip-btn" style="font-size: 12px;" onclick="navigateTo('play')">Preview</button>
                  <button class="btn-orange-pill" style="padding: 6px 14px; font-size: 12px;" onclick="navigateTo('admin-create')">Edit Modul</button>
                </div>
              </div>
              <div style="display: flex; gap: 24px; font-size: 12.5px; border-top: 1px solid #ECE7DA; padding-top: 12px;">
                <span><strong>12 Kata</strong> / TTS</span>
                <span>Penyelesaian: <strong>60%</strong></span>
                <span>Akurasi: <strong style="color: #0A7D75;">79.2%</strong></span>
              </div>
            </div>

            <!-- Module 3 -->
            <div class="stage-main-card" style="margin-bottom: 16px; padding: 22px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                <div>
                  <div style="display: flex; gap: 8px; margin-bottom: 4px;">
                    <span class="level-status-pill done">Level Aktif</span>
                    <span class="level-status-pill" style="background: #FEF3D6; color: #D97706;">20 Siswa Selesai</span>
                  </div>
                  <h3 style="font-size: 18px; font-weight: 800;">Kerajaan Hindu-Buddha di Nusantara</h3>
                  <p style="font-size: 13px; color: #78716C;">Sejarah awal Sriwijaya, Majapahit, Mataram Kuno, dan peninggalan candi.</p>
                </div>
                <div style="display: flex; gap: 8px;">
                  <button class="chip-btn" style="font-size: 12px;" onclick="navigateTo('play')">Preview</button>
                  <button class="btn-orange-pill" style="padding: 6px 14px; font-size: 12px;" onclick="navigateTo('admin-create')">Edit Modul</button>
                </div>
              </div>
              <div style="display: flex; gap: 24px; font-size: 12.5px; border-top: 1px solid #ECE7DA; padding-top: 12px;">
                <span><strong>15 Kata</strong> / TTS</span>
                <span>Penyelesaian: <strong>90%</strong></span>
                <span>Akurasi: <strong style="color: #0A7D75;">84.0%</strong></span>
              </div>
            </div>
          </div>

          <!-- Right Column -->
          <div>
            <div class="side-info-card">
              <div class="side-info-header">
                <span>📊</span>
                <span>Statistik Stage & Level</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px;">
                <span>Total Level Tersedia</span>
                <strong>48 Level</strong>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px;">
                <span>Modul Geografi</span>
                <strong>14/14 Selesai</strong>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 16px;">
                <span>Modul Sains</span>
                <strong>8/12 Selesai</strong>
              </div>
            </div>

            <div class="side-info-card">
              <div class="side-info-header">
                <span>📚</span>
                <span>Bank Soal Terdaftar</span>
              </div>
              <div style="font-size: 26px; font-weight: 900; color: #1C1917; margin-bottom: 4px;">584 Kata</div>
              <div style="font-size: 12px; color: #0A7D75; font-weight: 700; margin-bottom: 14px;">100% Kunci Jawaban Valid</div>
              <button class="btn-outline-pill" style="width: 100%; font-size: 12.5px; padding: 8px;" onclick="showToast('Unduh PDF Bank Soal...')">
                Unduh PDF Bank Soal
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

// ========================================================
// 4. ADMIN EDITOR & GENERATOR TTS (Screenshot 4)
// ========================================================
function renderAdminCreateView() {
  return `
    <div class="dashboard-layout">
      ${renderAdminSidebar('create')}
      <main class="dash-main">
        <header class="dash-topbar">
          <div>
            <div style="font-size: 12px; color: #78716C; font-weight: 700; text-transform: uppercase;">Portal Guru / Buat Modul TTS Baru</div>
            <h1 style="font-size: 24px; font-weight: 800; color: #1C1917;">Editor & Generator Teka-Teki Silang</h1>
          </div>
          <div class="admin-top-actions">
            <button class="btn-outline-pill" style="padding: 8px 18px; font-size: 13px;" onclick="showToast('Draft modul disimpan')">Simpan Draft</button>
            <button class="btn-outline-pill btn-tactile-3d" style="padding: 8px 18px; font-size: 13px; color: #F05D38; border-color: #FCD3C1; font-weight: 700; display: inline-flex; align-items: center; gap: 6px;" onclick="navigateTo('play')">
              ${icons.gamepadPlayful} <span>Pratinjau Siswa</span>
            </button>
            <button class="btn-orange-pill btn-tactile-3d" style="padding: 8px 22px; font-size: 13px;" onclick="publishCurrentModule()">Publikasikan Modul</button>
          </div>
        </header>

        <!-- Stepper -->
        <div class="editor-stepper-row">
          <div class="editor-step-chip completed" style="display: inline-flex; align-items: center; gap: 4px;">${icons.checkPlayful} 1. Detail Modul</div>
          <div class="editor-step-chip active">2. Input Kata & Petunjuk</div>
          <div class="editor-step-chip">3. Susunan Grid TTS</div>
          <div class="editor-step-chip">4. Aturan & Rilis</div>
        </div>

        <!-- Gemini AI Banner -->
        <div class="gemini-ai-banner">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div class="icon-pop" style="width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, #F05D38 0%, #8B5CF6 100%); display: flex; align-items: center; justify-content: center; font-size: 22px; color: #FFF; box-shadow: 0 4px 12px rgba(240, 93, 56, 0.3);">
              ${icons.sparklesPlayful}
            </div>
            <div>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 2px;">
                <span class="gemini-badge-ai">GENERATOR GEMINI AI</span>
                <span class="gemini-api-badge"><span class="ai-pulse-dot"></span> API Key Terhubung</span>
              </div>
              <div style="font-weight: 800; font-size: 15px; color: #1C1917;">Generate Soal & Kisi-Kisi TTS Otomatis dengan AI</div>
              <div style="font-size: 12px; color: #78716C;">Ketik topik kurikulum, biarkan Gemini AI menyusun kosakata berpotongan dan petunjuk edukatif menantang.</div>
            </div>
          </div>
          <button class="btn-gemini-generate btn-tactile-3d" onclick="openGeminiModal()">
            <span style="display: inline-flex; align-items: center; gap: 6px;">${icons.sparklesPlayful} Buka Generator Gemini</span>
          </button>
        </div>

        <div class="editor-two-col">
          <!-- Left: Module Configuration & Words List -->
          <div>
            <!-- Config Box -->
            <div class="side-info-card" style="margin-bottom: 20px;">
              <h3 style="font-size: 15px; font-weight: 800; margin-bottom: 14px;">DETAIL MODUL PEMBELAJARAN</h3>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                <div class="form-group">
                  <label class="form-label">Judul Modul TTS</label>
                  <input type="text" id="module-title-input" class="input-box" style="padding-left: 14px; font-weight: 700;" value="${state.currentTopic}" onchange="state.currentTopic = this.value" />
                </div>
                <div class="form-group">
                  <label class="form-label">Mata Pelajaran</label>
                  <input type="text" class="input-box" style="padding-left: 14px;" value="${state.currentSubject}" onchange="state.currentSubject = this.value" />
                </div>
              </div>
              <div style="display: flex; gap: 12px;">
                <div class="diff-toggle-group">
                  <button class="diff-toggle-btn ${state.selectedDifficulty === 'Mudah' ? 'active' : ''}" onclick="setDifficulty('Mudah')">Mudah</button>
                  <button class="diff-toggle-btn ${state.selectedDifficulty === 'Medium' ? 'active' : ''}" onclick="setDifficulty('Medium')">Medium</button>
                  <button class="diff-toggle-btn ${state.selectedDifficulty === 'Sulit' ? 'active' : ''}" onclick="setDifficulty('Sulit')">Sulit</button>
                </div>
                <div style="font-size: 12px; color: #78716C; display: flex; align-items: center;">Durasi: 15 Menit • KKM: 75%</div>
              </div>
            </div>

            <!-- Words & Clues List -->
            <div class="side-info-card">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
                <h3 style="font-size: 15px; font-weight: 800;">DAFTAR KATA KUNCI & PETUNJUK (${state.currentWords.length} TERDAFTAR)</h3>
                <div style="display: flex; gap: 8px;">
                  <button class="chip-btn" style="font-size: 12px;" onclick="showToast('Grid diacak ulang!')">Acak Ulang</button>
                  <button class="btn-orange-pill" style="padding: 6px 12px; font-size: 12px;" onclick="openGeminiModal()">+ Buat via AI</button>
                </div>
              </div>

              ${state.currentWords.map((item) => `
                <div class="word-entry-item">
                  <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span class="word-badge">${item.word}</span>
                      <span class="level-status-pill done" style="font-size: 10px; padding: 2px 8px;">${item.dir.toUpperCase()} #${item.num}</span>
                    </div>
                    <div style="font-size: 12px; color: #78716C; margin-top: 4px;">${item.clue}</div>
                  </div>
                  <button class="chip-btn" style="font-size: 11px; padding: 4px 8px;" onclick="showToast('Ubah petunjuk: ${item.word}')">Edit</button>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Right: Live Generator Grid Preview -->
          <div>
            <div class="side-info-card">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
                <h3 style="font-size: 15px; font-weight: 800;">PRATINJAU GENERATOR (8 x 8)</h3>
                <span class="level-status-pill done">Auto-Generated</span>
              </div>

              <div class="generator-grid-preview" style="margin-bottom: 16px;">
                ${renderDynamicGridPreview(state.currentWords)}
              </div>

              <!-- Validation checklist -->
              <div style="font-size: 13px; color: #78716C; margin-bottom: 12px;">
                <div style="color: #0A7D75; font-weight: 700;">✓ Semua ${state.currentWords.length} kata saling berpotongan</div>
                <div style="color: #0A7D75; font-weight: 700;">✓ Kunci jawaban & petunjuk terverifikasi</div>
                <div>Kapasitas Grid: 72% Terpakai • Ukuran Optimal</div>
              </div>

              <button class="btn-orange-pill btn-tactile-3d" style="width: 100%; font-size: 13.5px; padding: 10px; display: inline-flex; align-items: center; justify-content: center; gap: 8px;" onclick="navigateTo('play')">
                ${icons.gamepadPlayful} <span>Buka Pratinjau Gameplay Siswa</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

// ========================================================
// 5. ADMIN DAILY CHALLENGE MANAGEMENT (Screenshot 5)
// ========================================================
function renderAdminDailyView() {
  return `
    <div class="dashboard-layout">
      ${renderAdminSidebar('daily')}
      <main class="dash-main">
        <header class="dash-topbar">
          <div>
            <div style="font-size: 12px; color: #78716C; font-weight: 700; text-transform: uppercase;">Portal Guru / Tantangan Harian</div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <h1 style="font-size: 24px; font-weight: 800; color: #1C1917;">Manajemen Tantangan Harian</h1>
              <span class="badge-streak" style="font-size: 10px; padding: 3px 10px;">AKTIF HARI INI: 30 SEP 2026</span>
            </div>
          </div>
          <div class="admin-top-actions">
            <button class="btn-outline-pill" style="padding: 8px 18px; font-size: 13px;" onclick="showToast('Buka Kalender Tantangan')">
              Jadwalkan Kalender
            </button>
            <button class="btn-orange-pill btn-tactile-3d" style="padding: 8px 20px; font-size: 13px;" onclick="showToast('Buat Tantangan Baru')">
              + Buat Tantangan Baru
            </button>
          </div>
        </header>

        <!-- 4 Stats Cards -->
        <div class="admin-stats-four-grid">
          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">TANTANGAN HARI INI</span>
              <span class="stat-icon-square yellow icon-pop" style="width: 32px; height: 32px;">${icons.firePlayful}</span>
            </div>
            <div class="admin-stat-number" style="font-size: 20px;">World Capitals Quiz</div>
            <div style="font-size: 12px; color: #0A7D75; font-weight: 700;">Sedang Berjalan Aktif</div>
          </div>

          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">TOTAL SISWA MENYELESAIKAN</span>
              <span class="stat-icon-square cyan icon-pop" style="width: 32px; height: 32px;">${icons.usersPlayful}</span>
            </div>
            <div class="admin-stat-number">18 / 24 Siswa</div>
            <div style="font-size: 12px; color: #0A7D75; font-weight: 700;">75% Partisipasi Kelas</div>
          </div>

          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">RATA-RATA WAKTU SOLVE</span>
              <span class="stat-icon-square yellow icon-pop" style="width: 32px; height: 32px;">${icons.clockPlayful}</span>
            </div>
            <div class="admin-stat-number">04m 18s /TTS</div>
            <div style="font-size: 12px; color: #D97706; font-weight: 700;">Optimal - 2m lebih cepat</div>
          </div>

          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">TOTAL EXP DIBAGIKAN</span>
              <span class="stat-icon-square purple icon-pop" style="width: 32px; height: 32px;">${icons.sparklesPlayful}</span>
            </div>
            <div class="admin-stat-number">+ 2,700 XP</div>
            <div style="font-size: 12px; color: #7C3AED; font-weight: 700;">150 XP per siswa</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px;">
          <!-- Left: Schedule & Daily Puzzles -->
          <div>
            <div class="category-chips-row" style="margin-bottom: 16px;">
              <button class="chip-btn">Semua Kalender</button>
              <button class="chip-btn active" style="background: #F05D38; border-color: #F05D38;">Aktif Hari Ini</button>
              <button class="chip-btn">Mendatang (3 Jadwal)</button>
              <button class="chip-btn">Riwayat Arsip</button>
            </div>

            <!-- Featured Today Card -->
            <div class="stage-main-card" style="margin-bottom: 20px; border: 2px solid #F05D38;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <div style="display: flex; gap: 8px;">
                  <span class="level-status-pill done" style="background: #F05D38; color: #FFF;">HARI INI (RABU)</span>
                  <span class="level-status-pill" style="background: #FEF3D6; color: #D97706;">Berakhir dalam 08:42:10</span>
                </div>
                <span style="font-size: 11px; font-weight: 800; color: #78716C;">REWARD: 150 XP + STREAK</span>
              </div>
              <h2 style="font-size: 20px; font-weight: 800; margin-bottom: 4px;">Misteri Kategori Geografi: Peta Dunia</h2>
              <p style="font-size: 13px; color: #78716C; margin-bottom: 16px;">Tantangan harian untuk menguji kecepatan mengingat ibukota dunia.</p>
              
              <div style="margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; margin-bottom: 4px;">
                  <span>18 dari 24 Siswa Selesai</span>
                  <span style="color: #0A7D75;">75%</span>
                </div>
                <div class="game-progress-track" style="width: 100%; height: 8px;"><div class="game-progress-fill" style="width: 75%;"></div></div>
              </div>

              <div style="display: flex; gap: 10px;">
                <button class="btn-orange-pill btn-tactile-3d" style="padding: 8px 18px; font-size: 13px;" onclick="navigateTo('play')">Pratinjau Tantangan</button>
                <button class="chip-btn" onclick="showToast('Ubah Soal Tantangan')">Ubah Soal</button>
              </div>
            </div>

            <!-- Upcoming List -->
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 12px;">JADWAL MENDATANG</h3>
            
            <div class="daily-schedule-card">
              <div style="display: flex; align-items: center; gap: 16px;">
                <div class="date-badge-box">
                  <span class="date-day">01</span>
                  <span class="date-month">OKT</span>
                </div>
                <div>
                  <div style="font-weight: 800; font-size: 15px;">Kosakata Alam: Cuaca & Fenomena Atmosfer</div>
                  <div style="font-size: 12px; color: #78716C;">IPA • Kamis • Rilis otomatis 06:00 WIB</div>
                </div>
              </div>
              <button class="chip-btn" style="font-size: 12px;" onclick="showToast('Edit jadwal 1 Okt')">Edit</button>
            </div>

            <div class="daily-schedule-card">
              <div style="display: flex; align-items: center; gap: 16px;">
                <div class="date-badge-box">
                  <span class="date-day">02</span>
                  <span class="date-month">OKT</span>
                </div>
                <div>
                  <div style="font-weight: 800; font-size: 15px;">Sejarah Kemerdekaan: Sumpah Pemuda & Tokoh</div>
                  <div style="font-size: 12px; color: #78716C;">Sejarah • Jumat • Rilis otomatis 06:00 WIB</div>
                </div>
              </div>
              <button class="chip-btn" style="font-size: 12px;" onclick="showToast('Edit jadwal 2 Okt')">Edit</button>
            </div>
          </div>

          <!-- Right Column -->
          <div>
            <div class="side-info-card">
              <div class="side-info-header">
                <span class="playful-icon-badge badge-teal icon-pop">${icons.settings}</span>
                <span>Pengaturan Tantangan</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
                <div>
                  <div style="font-weight: 700; font-size: 13.5px;">Auto-Publish Harian</div>
                  <div style="font-size: 11px; color: #78716C;">Rilis otomatis setiap pagi</div>
                </div>
                <label class="switch-toggle"><input type="checkbox" checked /><span class="switch-slider"></span></label>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px;">
                <span>Waktu Rilis</span>
                <strong>06:00 WIB</strong>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 16px;">
                <span>Batas Waktu</span>
                <strong>23:59 WIB</strong>
              </div>
            </div>

            <!-- Top Solvers Today -->
            <div class="side-info-card">
              <div class="side-info-header">
                <span class="playful-icon-badge badge-yellow icon-pop">${icons.trophyPlayful}</span>
                <span>Top 5 Solver Hari Ini</span>
              </div>
              <div class="activity-item-row">
                <span class="lb-rank-badge lb-rank-1" style="width: 22px; height: 22px; font-size: 11px;">1</span>
                <div style="flex: 1; font-size: 13px;"><strong>Anisa Azzahra</strong></div>
                <span style="font-weight: 800; color: #0A7D75; font-size: 12px;">02:45 • 100 Poin</span>
              </div>
              <div class="activity-item-row">
                <span class="lb-rank-badge lb-rank-2" style="width: 22px; height: 22px; font-size: 11px;">2</span>
                <div style="flex: 1; font-size: 13px;"><strong>Budi Santoso</strong></div>
                <span style="font-weight: 800; color: #0A7D75; font-size: 12px;">03:12 • 95 Poin</span>
              </div>
              <div class="activity-item-row">
                <span class="lb-rank-badge lb-rank-3" style="width: 22px; height: 22px; font-size: 11px;">3</span>
                <div style="flex: 1; font-size: 13px;"><strong>Jonathan Smith</strong></div>
                <span style="font-weight: 800; color: #0A7D75; font-size: 12px;">03:40 • 95 Poin</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

// ========================================================
// 6. ADMIN OVERVIEW (Screenshot from Prompt 2)
// ========================================================
function renderAdminOverviewView() {
  return `
    <div class="dashboard-layout">
      ${renderAdminSidebar('overview')}
      <main class="dash-main">
        <header class="dash-topbar">
          <div>
            <div style="font-size: 12px; color: #78716C; font-weight: 700; text-transform: uppercase;">Admin Portal / Monitoring Pembelajaran</div>
            <h1 style="font-size: 24px; font-weight: 800; color: #1C1917;">Dashboard & Monitoring Pembelajaran</h1>
          </div>
          <div class="admin-top-actions">
            <div style="position: relative;">
              <span style="position: absolute; left: 12px; top: 10px; color: #9CA3AF;">${icons.search}</span>
              <input type="text" class="search-input-pill" placeholder="Cari modul, topik, atau siswa..." />
            </div>
            <button class="btn-orange-pill" style="padding: 9px 20px; font-size: 13.5px;" onclick="navigateTo('admin-create')">
              ${icons.plus} <span>Buat Modul TTS</span>
            </button>
          </div>
        </header>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px;">
          <div class="category-chips-row" style="margin-bottom: 0; padding-bottom: 0;">
            <button class="chip-btn">Semua Modul</button>
            <button class="chip-btn active" style="background: #F05D38; border-color: #F05D38;">Sedang Berjalan (Aktif)</button>
            <button class="chip-btn">Kelas VII-A</button>
            <button class="chip-btn">Kelas VII-B</button>
            <button class="chip-btn">Kelas VIII-C</button>
          </div>
          <div style="font-size: 13px; font-weight: 700; color: #78716C;">
            Periode: <span style="color: #1C1917;">Minggu Ini ▼</span>
          </div>
        </div>

        <div class="admin-stats-four-grid">
          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">TOTAL SISWA AKTIF</span>
              <span class="stat-icon-square cyan icon-pop" style="width: 32px; height: 32px;">${icons.usersPlayful}</span>
            </div>
            <div class="admin-stat-number">24 Siswa</div>
            <div style="font-size: 12px; color: #0A7D75; font-weight: 700;">+12.5% minggu ini</div>
          </div>
          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">RATA-RATA SKOR SISWA</span>
              <span class="stat-icon-square yellow icon-pop" style="width: 32px; height: 32px;">${icons.chartPlayful}</span>
            </div>
            <div class="admin-stat-number">78% Rata-Rata</div>
            <div class="game-progress-track" style="width: 100%; height: 6px;"><div class="game-progress-fill" style="width: 78%; background: #F59E0B;"></div></div>
          </div>
          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">MODUL TERSELESAIKAN</span>
              <span class="stat-icon-square yellow icon-pop" style="width: 32px; height: 32px;">${icons.checkPlayful}</span>
            </div>
            <div class="admin-stat-number">84.2% Selesai</div>
            <div style="font-size: 12px; color: #0A7D75; font-weight: 700;">+4.8% target tercapai</div>
          </div>
          <div class="admin-stat-card">
            <div class="admin-stat-top">
              <span class="admin-stat-label">RATA-RATA WAKTU SOLVE</span>
              <span class="stat-icon-square purple icon-pop" style="width: 32px; height: 32px;">${icons.clockPlayful}</span>
            </div>
            <div class="admin-stat-number">06m 42s /TTS</div>
            <div style="font-size: 12px; color: #7C3AED; font-weight: 700;">Optimal - Sesuai Standar</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1.8fr 1.2fr; gap: 24px;">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
              <h2 style="font-size: 18px; font-weight: 800;">Modul Pembelajaran Terpopuler</h2>
              <a href="javascript:void(0)" onclick="navigateTo('admin-modules')" style="font-size: 13px; font-weight: 700; color: #F05D38;">Lihat Semua (12) &gt;</a>
            </div>
            <div class="module-list-card">
              <div>
                <div style="display: flex; gap: 6px; margin-bottom: 4px;">
                  <span class="level-status-pill done">Geografi</span>
                  <span class="level-status-pill" style="background: #FAF7EE; color: #78716C;">Kelas VII</span>
                </div>
                <div style="font-weight: 800; font-size: 15px;">Ibukota & Geografi Asia Tenggara</div>
                <div style="font-size: 12px; color: #78716C;">24/24 Siswa Selesai • Skor Rata-rata: <strong>88.5</strong></div>
              </div>
              <button class="chip-btn" onclick="navigateTo('admin-reports')">Detail</button>
            </div>
            <div class="module-list-card">
              <div>
                <div style="display: flex; gap: 6px; margin-bottom: 4px;">
                  <span class="level-status-pill done">IPA</span>
                  <span class="level-status-pill" style="background: #FAF7EE; color: #78716C;">Kelas VIII</span>
                </div>
                <div style="font-weight: 800; font-size: 15px;">Kosakata Anatomi & Biologi</div>
                <div style="font-size: 12px; color: #78716C;">18/24 Siswa Selesai • Skor Rata-rata: <strong>79.2</strong></div>
              </div>
              <button class="chip-btn" onclick="navigateTo('admin-reports')">Detail</button>
            </div>
          </div>

          <div>
            <div class="side-info-card">
              <div class="side-info-header">
                <span class="playful-icon-badge badge-yellow icon-pop">${icons.sparklesPlayful}</span>
                <span>Aktivitas Siswa Terkini</span>
              </div>
              <div class="activity-item-row">
                <div class="lb-avatar" style="background: #FFE4D6; color: #DE4C27; font-weight: 800; font-size: 12px;">AA</div>
                <div style="flex: 1;">
                  <div><strong>Anisa Azzahra</strong> menyelesaikan <em>World Capitals</em></div>
                  <div style="font-size: 11px; color: #78716C;">Skor 95 • 2 menit yang lalu</div>
                </div>
              </div>
              <div class="activity-item-row">
                <div class="lb-avatar" style="background: #FEF3C7; color: #B45309; font-weight: 800; font-size: 12px;">JS</div>
                <div style="flex: 1;">
                  <div><strong>Jonathan Smith</strong> meraih streak 10 hari</div>
                  <div style="font-size: 11px; color: #78716C;">Bonus +50 XP • 15 menit yang lalu</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

// Include Student Views & Landing
function renderDashboardView() {
  return `
    <div class="dashboard-layout">
      ${renderUserSidebar('home')}
      <main class="dash-main">
        ${renderUserTopbar()}
        <div class="dash-hero-grid">
          <div class="card-current-topic">
            <div>
              <span class="badge-current-topic">CURRENT TOPIC</span>
              <h2 class="topic-title">World Capitals</h2>
              <p class="topic-diff">Difficulty: Medium</p>
            </div>
            <div>
              <div class="topic-progress-wrap">
                <div class="topic-progress-labels"><span>Progress</span><span>${state.userStats.topicProgress}%</span></div>
                <div class="topic-progress-track"><div class="topic-progress-fill" style="width: ${state.userStats.topicProgress}%;"></div></div>
              </div>
              <button class="btn-orange-pill btn-continue-playing" onclick="navigateTo('play')">
                <span>Continue Playing</span> <span style="font-weight: 800; font-size: 16px;">&gt;</span>
              </button>
            </div>
          </div>
          <div class="card-daily-challenge">
            <div class="daily-header">${icons.calendar} <span>Daily Challenge</span></div>
            <div class="daily-crossword-preview">
              <div class="mini-grid">
                <div class="mini-tile empty"></div><div class="mini-tile filled">P</div><div class="mini-tile empty"></div><div class="mini-tile empty"></div>
                <div class="mini-tile filled">R</div><div class="mini-tile filled">O</div><div class="mini-tile filled">M</div><div class="mini-tile filled">E</div>
                <div class="mini-tile empty"></div><div class="mini-tile filled">P</div><div class="mini-tile empty"></div><div class="mini-tile empty"></div>
              </div>
              <span class="daily-subtext">Puzzle refreshes daily</span>
            </div>
            <button class="btn-start-challenge" onclick="navigateTo('play')">Start Challenge</button>
          </div>
        </div>
        <section class="dash-stats-section">
          <h3 class="stats-title">Your Stats</h3>
          <div class="stats-cards-grid">
            <div class="stat-item-card">
              <div class="stat-icon-square yellow"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg></div>
              <div><div class="stat-value">${state.userStats.bestStreak}</div><div class="stat-label">Best Streak</div></div>
            </div>
            <div class="stat-item-card">
              <div class="stat-icon-square cyan">${icons.grid}</div>
              <div><div class="stat-value">${state.userStats.ttsCompleted}</div><div class="stat-label">TTS Completed</div></div>
            </div>
            <div class="stat-item-card">
              <div class="stat-icon-square purple">${icons.target}</div>
              <div><div class="stat-value">${state.userStats.accuracyRate}%</div><div class="stat-label">Accuracy Rate</div></div>
            </div>
          </div>
        </section>
      </main>
    </div>
  `;
}

function renderLevelsView() {
  return `
    <div class="dashboard-layout">
      ${renderUserSidebar('levels')}
      <main class="dash-main">
        ${renderUserTopbar()}
        <div class="levels-header-bar">
          <div>
            <h1 style="font-size: 26px; font-weight: 800; color: #1C1917;">Stage Map & Levels</h1>
            <p style="font-size: 14px; color: #78716C;">Pilih level dan tantangan TTS. Kumpulkan bintang, buka stage baru!</p>
          </div>
          <div class="diff-toggle-group">
            <button class="diff-toggle-btn ${state.selectedDifficulty === 'Mudah' ? 'active' : ''}" onclick="setDifficulty('Mudah')">Mudah</button>
            <button class="diff-toggle-btn ${state.selectedDifficulty === 'Medium' ? 'active' : ''}" onclick="setDifficulty('Medium')">Medium</button>
            <button class="diff-toggle-btn ${state.selectedDifficulty === 'Sulit' ? 'active' : ''}" onclick="setDifficulty('Sulit')">Sulit</button>
          </div>
        </div>
        <div class="category-chips-row">
          <button class="chip-btn ${state.selectedCategory === 'All Categories' ? 'active' : ''}" onclick="setCategory('All Categories')">All Categories</button>
          <button class="chip-btn ${state.selectedCategory === 'Geography' ? 'active' : ''}" onclick="setCategory('Geography')">Geography</button>
          <button class="chip-btn ${state.selectedCategory === 'Vocabulary' ? 'active' : ''}" onclick="setCategory('Vocabulary')">Vocabulary</button>
          <button class="chip-btn ${state.selectedCategory === 'Science & Nature' ? 'active' : ''}" onclick="setCategory('Science & Nature')">Science & Nature</button>
        </div>
        <div class="levels-two-col">
          <div class="stage-main-card">
            <div class="stage-banner-header">
              <div class="stage-title-wrap">
                <div class="stage-icon-circle">WG</div>
                <div><div style="display: flex; align-items: center; gap: 8px;"><h2 style="font-size: 18px; font-weight: 800;">World Capitals & Geography</h2><span class="level-status-pill done">4/5 Bintang</span></div><div style="font-size: 13px; color: #78716C;">Stage Ke-3 • 78% Selesai</div></div>
              </div>
            </div>
            <div class="stage-cards-grid">
              <div class="level-item-card"><div><div class="level-card-top"><span class="level-num-tag">LEVEL 11</span><span class="level-status-pill done">Selesai</span></div><h3 class="level-name">Benua & Negara Asia</h3><div class="level-stars">★★★</div></div><button class="btn-level-replay" onclick="navigateTo('play')">Replay</button></div>
              <div class="level-item-card"><div><div class="level-card-top"><span class="level-num-tag">LEVEL 12</span><span class="level-status-pill done">Selesai</span></div><h3 class="level-name">Kota Bersejarah</h3><div class="level-stars">★★★</div></div><button class="btn-level-replay" onclick="navigateTo('play')">Replay</button></div>
              <div class="level-item-card active-play"><div><div class="level-card-top"><span class="level-num-tag" style="color: #F05D38;">LEVEL 13</span><span class="level-status-pill now">LEVEL AKTIF</span></div><h3 class="level-name">World Capitals</h3><div class="level-stars">★★☆</div></div><button class="btn-level-play" onclick="navigateTo('play')"><span>Mainkan</span> <span>&gt;</span></button></div>
            </div>
          </div>
          <div>
            <div class="side-info-card">
              <div class="side-info-header"><span class="icon-pop" style="display: inline-flex; align-items: center;">${icons.trophyPlayful}</span> <span>Pencapaian Milestone</span></div>
              <div style="font-size: 13px; color: #78716C; margin-bottom: 6px;">Kemajuan: 80% • Reward: Explorer Badge</div>
              <div class="game-progress-track" style="width: 100%;"><div class="game-progress-fill" style="width: 80%;"></div></div>
            </div>
            <div class="side-info-card">
              <div class="side-info-header"><span class="icon-pop" style="display: inline-flex; align-items: center;">${icons.calendarPlayful}</span> <span>Tantangan Daily Spesial</span></div>
              <button class="btn-start-challenge btn-tactile-3d" onclick="navigateTo('play')">Mulai Daily Challenge</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

function renderPlayScreenView() {
  const acrossClues = state.currentWords.filter(w => w.dir === 'across');
  const downClues = state.currentWords.filter(w => w.dir === 'down');

  return `
    <div class="game-screen">
      <header class="game-topbar">
        <button class="game-back-btn icon-pop" onclick="navigateTo('levels')">${icons.arrowLeft}</button>
        <div class="brand-badge" style="font-size: 22px;">
          <div class="brand-icon-box" style="width: 32px; height: 32px;">${icons.crosswordLogo}</div>
          <span>TTSIO</span>
        </div>
        
        <div style="display: flex; align-items: center; gap: 8px; background: #FFF; border: 1.5px solid #E5D9C4; border-radius: 9999px; padding: 4px 14px;">
          <span style="font-size: 11px; font-weight: 800; color: #F05D38;">TOPIK:</span>
          <span style="font-size: 12.5px; font-weight: 800; color: #1C1917;">${state.currentTopic}</span>
        </div>

        <div class="game-progress-wrap">
          <div class="game-progress-track"><div class="game-progress-fill" style="width: ${state.userStats.topicProgress}%;"></div></div>
          <span class="game-progress-text">${state.userStats.topicProgress}% Complete</span>
        </div>

        <div class="game-controls-right">
          <div class="game-timer-badge"><span class="icon-pop" style="display: inline-flex; align-items: center;">${icons.clockPlayful}</span> <span>08:48</span></div>
          <button class="btn-game-hint btn-tactile-3d" onclick="useHint()"><span class="icon-pop" style="display: inline-flex; align-items: center;">${icons.bulbPlayful}</span> <span>Hint (${state.hintsRemaining})</span></button>
        </div>
      </header>
      <main class="game-main-area">
        <div class="board-container">
          <div class="crossword-board-grid">
            <div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell tile active-word"><span class="board-cell-num">1</span><input maxlength="1" value="P" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell tile active-word"><input maxlength="1" value="A" /></div><div class="board-cell"></div><div class="board-cell tile"><span class="board-cell-num">2</span><input maxlength="1" value="T" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell tile active-word"><input maxlength="1" value="R" /></div><div class="board-cell"></div><div class="board-cell tile"><input maxlength="1" value="O" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell tile correct"><span class="board-cell-num">3</span><input maxlength="1" value="R" /></div><div class="board-cell tile correct"><input maxlength="1" value="O" /></div><div class="board-cell tile correct"><input maxlength="1" value="M" /></div><div class="board-cell tile correct"><input maxlength="1" value="E" /></div><div class="board-cell"></div><div class="board-cell tile"><input maxlength="1" value="K" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell tile"><input maxlength="1" value="U" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell tile"><span class="board-cell-num">4</span><input maxlength="1" value="J" /></div><div class="board-cell tile"><input maxlength="1" value="Y" /></div><div class="board-cell tile"><input maxlength="1" value="A" /></div><div class="board-cell tile"><input maxlength="1" value="K" /></div><div class="board-cell tile"><input maxlength="1" value="A" /></div>
            <div class="board-cell tile"><input maxlength="1" value="S" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell tile"><input maxlength="1" value="A" /></div><div class="board-cell tile"><input maxlength="1" value="O" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell tile"><input maxlength="1" value="H" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell tile"><input maxlength="1" value="K" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell tile"><input maxlength="1" value="I" /></div><div class="board-cell tile"><input maxlength="1" value="N" /></div><div class="board-cell tile"><input maxlength="1" value="D" /></div><div class="board-cell tile"><input maxlength="1" value="I" /></div><div class="board-cell tile"><input maxlength="1" value="A" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
            <div class="board-cell tile"><input maxlength="1" value="A" /></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div><div class="board-cell"></div>
          </div>
        </div>
        <div class="clues-panel-card">
          <h2 class="clues-panel-title">Clues Panel</h2>
          <div class="clues-content">
            <div class="clues-section-label">ACROSS (MENDATAR)</div>
            ${acrossClues.map(c => `
              <div class="clue-entry ${state.activeClue === c.num + '-across' ? 'highlighted' : ''}" onclick="selectClue('${c.num}-across')">
                <strong>${c.num}.</strong> ${c.clue} <span style="font-weight: 800; color: #F05D38;">(${c.word})</span>
              </div>
            `).join('')}

            <div class="clues-section-label" style="margin-top: 18px;">DOWN (MENURUN)</div>
            ${downClues.map(c => `
              <div class="clue-entry ${state.activeClue === c.num + '-down' ? 'highlighted' : ''}" onclick="selectClue('${c.num}-down')">
                <strong>${c.num}.</strong> ${c.clue} <span style="font-weight: 800; color: #0A7D75;">(${c.word})</span>
              </div>
            `).join('')}
          </div>
        </div>
      </main>
      <footer class="game-bottom-bar">
        <button class="btn-game-submit btn-tactile-3d" onclick="submitGameSolution()">Submit Answers (+250 XP)</button>
      </footer>
    </div>
  `;
}

function renderLeaderboardView() {
  return `
    <div class="dashboard-layout">
      ${renderUserSidebar('leaderboard')}
      <main class="dash-main">
        ${renderUserTopbar()}
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <div><h1 style="font-size: 26px; font-weight: 800; color: #1C1917;">Leaderboard & Rankings</h1><p style="font-size: 14px; color: #78716C;">Peringkat para penakluk TTS. Dapatkan XP & raih puncak!</p></div>
          <div class="diff-toggle-group">
            <button class="diff-toggle-btn">Hari Ini</button><button class="diff-toggle-btn active">Minggu Ini</button><button class="diff-toggle-btn">Bulan Ini</button>
          </div>
        </div>
        <div class="podium-container">
          <div class="podium-card"><span class="podium-rank-tag" style="background: #E2E8F0; color: #334155; display: inline-flex; align-items: center; gap: 4px;"><span class="icon-pop">${icons.sparklesPlayful}</span> #2 Perak</span><div class="podium-avatar-wrap" style="background: #E0F2FE; color: #0284C7; font-weight: 900; font-size: 16px;">JS</div><h3 style="font-size: 16px; font-weight: 800;">JonathanSmith</h3><div style="font-size: 12px; color: #78716C;">Level 13</div><div style="font-weight: 800; color: #F05D38;">3,890 XP</div></div>
          <div class="podium-card first"><span class="podium-rank-tag" style="display: inline-flex; align-items: center; gap: 4px;"><span class="icon-pop">${icons.crownPlayful}</span> #1 Juara</span><div class="podium-avatar-wrap" style="background: #FEF3C7; color: #B45309; font-weight: 900; font-size: 18px;">AA</div><h3 style="font-size: 18px; font-weight: 900;">AnisaAzzahra</h3><div style="font-size: 12.5px; color: #D97706; font-weight: 700;">Master Pro • 14 Hari</div><div style="font-weight: 900; color: #F05D38; font-size: 18px;">4,250 XP</div></div>
          <div class="podium-card"><span class="podium-rank-tag" style="background: #FED7AA; color: #9A3412; display: inline-flex; align-items: center; gap: 4px;"><span class="icon-pop">${icons.trophyPlayful}</span> #3 Perunggu</span><div class="podium-avatar-wrap" style="background: #FEE2E2; color: #B91C1C; font-weight: 900; font-size: 16px;">RH</div><h3 style="font-size: 16px; font-weight: 800;">RahmatHidayat</h3><div style="font-size: 12px; color: #78716C;">Level 12</div><div style="font-weight: 800; color: #F05D38;">3,410 XP</div></div>
        </div>
        <div class="my-rank-banner">
          <div style="display: flex; align-items: center; gap: 14px;"><span class="lb-rank-badge" style="background: #F05D38; color: #FFF;">12</span><div><div style="font-weight: 800; font-size: 15px;">Anda (You) • Patricia</div><div style="font-size: 12px; color: #78716C;">Level 14 • 7 Hari Streak</div></div></div>
          <div style="text-align: right;"><div style="font-weight: 800; color: #F05D38; font-size: 16px;">2,450 XP</div><div style="font-size: 11px; color: #0A7D75; font-weight: 700;">+200 XP menuju Rank 10</div></div>
        </div>
      </main>
    </div>
  `;
}

function renderSettingsView() {
  return `
    <div class="dashboard-layout">
      ${renderUserSidebar('settings')}
      <main class="dash-main">
        ${renderUserTopbar()}
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <div><h1 style="font-size: 26px; font-weight: 800; color: #1C1917;">Settings & Preferences</h1><p style="font-size: 14px; color: #78716C;">Kelola profil, audio suara, dan sinkronisasi akun</p></div>
          <div style="display: flex; gap: 12px;"><button class="btn-outline-pill" onclick="navigateTo('dashboard')">Batal</button><button class="btn-orange-pill" onclick="saveSettings()">Simpan Perubahan</button></div>
        </div>
        <div class="settings-tabs-row">
          <button class="chip-btn active">General</button><button class="chip-btn">Akun & Privasi</button><button class="chip-btn">Audio/Suara</button><button class="chip-btn">Notifikasi</button>
        </div>
        <div class="settings-two-col">
          <div class="side-info-card">
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 14px;">Student Profile</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
              <div class="form-group"><label class="form-label">Nama Depan</label><input type="text" class="input-box" value="Ali" /></div>
              <div class="form-group"><label class="form-label">Nama Belakang</label><input type="text" class="input-box" value="Budi" /></div>
            </div>
            <div class="form-group"><label class="form-label">Username/Email</label><input type="text" class="input-box" value="patricia@gmail.com" /></div>
          </div>
          <div class="side-info-card">
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 14px;">Daily Reminder</h3>
            <div style="display: flex; justify-content: space-between; align-items: center; background: #FAF7EE; padding: 12px 16px; border-radius: 12px;">
              <span style="font-weight: 800; font-size: 15px;">20:00 WIB</span>
              <label class="switch-toggle"><input type="checkbox" checked /><span class="switch-slider"></span></label>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

function renderLandingView() {
  return `
    <div class="landing-page">
      <nav class="landing-nav">
        <div class="brand-badge cursor-pointer" onclick="navigateTo('landing')">
          <div class="brand-icon-box">${icons.crosswordLogo}</div>
          <span>TTSIO</span>
        </div>
        <div class="nav-links">
          <a href="#how-it-works" class="nav-link">How It Works</a>
          <a href="#game-modes" class="nav-link">Game Modes</a>
          <a href="#rank-system" class="nav-link">Rank System</a>
          <a href="javascript:void(0)" class="nav-link" onclick="openFlowModal()" style="color: #7C3AED; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">${icons.mapPlayful} <span>Peta Alur</span></a>
          <a href="javascript:void(0)" class="nav-link" onclick="navigateTo('admin-overview')" style="color: #F05D38; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">${icons.teacherPlayful} <span>Portal Guru</span></a>
        </div>
        <div class="nav-actions">
          <button class="btn-nav-login" onclick="navigateTo('login')">Login</button>
          <button class="btn-orange-pill btn-tactile-3d" onclick="navigateTo('register')">Daftar Gratis</button>
        </div>
      </nav>

      <!-- Hero Section -->
      <section class="hero-section">
        <h1 class="hero-title">
          The <span class="text-color-orange">Free</span>, <span class="text-color-teal">Fun</span>, and <span class="text-color-brown">Effective</span><br/>
          way to solve crosswords!
        </h1>
        <p class="hero-subtitle">
          Platform Teka-Teki Silang edukatif bertenaga AI untuk siswa dan guru. Asah ingatan aktif, taklukkan ribuan kosakata kurikulum, dan raih posisi puncak di leaderboard harian.
        </p>
        <div class="hero-cta-group">
          <button class="btn-orange-pill btn-hero-play btn-tactile-3d" onclick="navigateTo('dashboard')">
            MAIN SEKARANG &gt;
          </button>
          <span class="hero-sub-link" onclick="navigateTo('login')">
            Sudah punya akun? Masuk di sini
          </span>
        </div>
        <div class="hero-visual-card">
          <img src="/assets/hero_crossword.jpg" alt="Crossword Game Board" />
        </div>
      </section>

      <!-- How It Works Section -->
      <section id="how-it-works" style="padding: 60px 40px; background: #FAF7EE; text-align: center;">
        <span class="level-status-pill done" style="margin-bottom: 12px; display: inline-block;">CARA KERJA</span>
        <h2 style="font-size: 32px; font-weight: 900; margin-bottom: 12px; color: #1C1917;">4 Langkah Mudah Menguasai Materi</h2>
        <p style="font-size: 15px; color: #78716C; max-width: 600px; margin: 0 auto 40px;">
          Belajar mandiri maupun tugas sekolah jadi seru dan adiktif dengan mekanisme permainan interaktif.
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; max-width: 1100px; margin: 0 auto; text-align: left;">
          <div class="side-info-card">
            <span class="stat-icon-square yellow" style="margin-bottom: 14px;">1</span>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">Pilih Topik & Level</h3>
            <p style="font-size: 13px; color: #78716C;">Pilih modul dari Geografi, Sains, Sejarah, hingga Bahasa sesuai kurikulum kelasmu.</p>
          </div>
          <div class="side-info-card">
            <span class="stat-icon-square cyan" style="margin-bottom: 14px;">2</span>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">Pecahkan Petunjuk</h3>
            <p style="font-size: 13px; color: #78716C;">Gunakan active recall untuk menebak kata mendatar dan menurun dalam kisi silang berpotongan.</p>
          </div>
          <div class="side-info-card">
            <span class="stat-icon-square purple" style="margin-bottom: 14px;">3</span>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">Kumpulkan XP & Streak</h3>
            <p style="font-size: 13px; color: #78716C;">Raih +250 XP setiap level terselesaikan. Jaga streak berturut-turut untuk bonus multiplier.</p>
          </div>
          <div class="side-info-card">
            <span class="stat-icon-square yellow" style="margin-bottom: 14px;">4</span>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">Puncaki Peringkat</h3>
            <p style="font-size: 13px; color: #78716C;">Bandingkan skormu di papan peringkat mingguan kelas atau tantang teman dalam duel TTS.</p>
          </div>
        </div>
      </section>

      <!-- Game Modes Section -->
      <section id="game-modes" style="padding: 60px 40px; background: #FFFFFF; text-align: center;">
        <span class="level-status-pill now" style="margin-bottom: 12px; display: inline-block;">MODE PERMAINAN</span>
        <h2 style="font-size: 32px; font-weight: 900; margin-bottom: 12px; color: #1C1917;">Pilihan Mode untuk Setiap Gaya Belajar</h2>
        <p style="font-size: 15px; color: #78716C; max-width: 600px; margin: 0 auto 40px;">
          Dari eksplorasi santai hingga kompetisi cepat berbatas waktu.
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; max-width: 1100px; margin: 0 auto; text-align: left;">
          <div class="stage-main-card cursor-pointer" onclick="navigateTo('levels')">
            <div class="playful-icon-badge badge-orange icon-pop" style="margin-bottom: 14px; width: 48px; height: 48px;">
              <span style="transform: scale(1.3); display: flex;">${icons.mapPlayful}</span>
            </div>
            <h3 style="font-size: 19px; font-weight: 800; margin-bottom: 6px;">Mode Stage Map</h3>
            <p style="font-size: 13px; color: #78716C; margin-bottom: 16px;">Jelajahi peta berjenjang dengan kesulitan Mudah, Sedang, hingga Sulit. Kumpulkan 3 bintang di setiap level.</p>
            <span style="font-size: 13px; font-weight: 800; color: #F05D38;">Buka Peta Stage &gt;</span>
          </div>

          <div class="stage-main-card cursor-pointer" onclick="navigateTo('play')">
            <div class="playful-icon-badge badge-red icon-pop" style="margin-bottom: 14px; width: 48px; height: 48px;">
              <span style="transform: scale(1.3); display: flex;">${icons.firePlayful}</span>
            </div>
            <h3 style="font-size: 19px; font-weight: 800; margin-bottom: 6px;">Tantangan Harian</h3>
            <p style="font-size: 13px; color: #78716C; margin-bottom: 16px;">Puzzle tematik baru dirilis setiap pukul 06:00 WIB. Pertahankan streak dan raih XP ganda!</p>
            <span style="font-size: 13px; font-weight: 800; color: #F05D38;">Mainkan Tantangan Hari Ini &gt;</span>
          </div>

          <div class="stage-main-card cursor-pointer" onclick="navigateTo('leaderboard')">
            <div class="playful-icon-badge badge-yellow icon-pop" style="margin-bottom: 14px; width: 48px; height: 48px;">
              <span style="transform: scale(1.3); display: flex;">${icons.trophyPlayful}</span>
            </div>
            <h3 style="font-size: 19px; font-weight: 800; margin-bottom: 6px;">Speed Run Leaderboard</h3>
            <p style="font-size: 13px; color: #78716C; margin-bottom: 16px;">Selesaikan teka-teki silang secepat mungkin tanpa petunjuk untuk mencetak rekor waktu terbaik.</p>
            <span style="font-size: 13px; font-weight: 800; color: #F05D38;">Lihat Peringkat &gt;</span>
          </div>

          <div class="stage-main-card cursor-pointer" onclick="navigateTo('admin-overview')">
            <div class="playful-icon-badge badge-purple icon-pop" style="margin-bottom: 14px; width: 48px; height: 48px;">
              <span style="transform: scale(1.3); display: flex;">${icons.teacherPlayful}</span>
            </div>
            <h3 style="font-size: 19px; font-weight: 800; margin-bottom: 6px;">Ruang Tugas Guru (AI)</h3>
            <p style="font-size: 13px; color: #78716C; margin-bottom: 16px;">Guru dapat membuat modul TTS otomatis menggunakan Gemini AI dalam hitungan detik dan memantau analitik kelas.</p>
            <span style="font-size: 13px; font-weight: 800; color: #F05D38;">Masuk Portal Guru &gt;</span>
          </div>
        </div>
      </section>

      <!-- Final Call To Action -->
      <section style="padding: 70px 40px; background: linear-gradient(135deg, #FFF0EB 0%, #FAF7EE 100%); text-align: center;">
        <div style="max-width: 700px; margin: 0 auto;">
          <h2 style="font-size: 34px; font-weight: 900; margin-bottom: 14px; color: #1C1917;">Siap Menjadi Master Teka-Teki Silang?</h2>
          <p style="font-size: 15px; color: #78716C; margin-bottom: 28px;">
            Bergabunglah bersama ribuan siswa lain yang belajar lebih cerdas, lebih cepat, dan menyenangkan.
          </p>
          <div style="display: flex; justify-content: center; gap: 14px; flex-wrap: wrap;">
            <button class="btn-orange-pill btn-tactile-3d" style="padding: 12px 28px; font-size: 15px; font-weight: 800;" onclick="navigateTo('register')">
              Daftar Akun Gratis &gt;
            </button>
            <button class="btn-outline-pill btn-tactile-3d" style="padding: 12px 28px; font-size: 15px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px;" onclick="openFlowModal()">
              ${icons.mapPlayful} <span>Pratinjau Alur Lengkap</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer style="padding: 30px 40px; background: #1C1917; color: #A8A29E; font-size: 13px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div class="brand-icon-box" style="width: 28px; height: 28px; background: #F05D38; color: #FFF;">${icons.crosswordLogo}</div>
          <span style="font-weight: 800; color: #FFF; font-size: 16px;">TTSIO</span>
          <span>— EdTech Crossword Learning Ecosystem</span>
        </div>
        <div style="display: flex; gap: 20px;">
          <a href="javascript:void(0)" onclick="navigateTo('dashboard')" style="color: #D6D3D1;">Beranda Siswa</a>
          <a href="javascript:void(0)" onclick="navigateTo('levels')" style="color: #D6D3D1;">Stage Map</a>
          <a href="javascript:void(0)" onclick="navigateTo('admin-overview')" style="color: #F05D38; font-weight: 700;">Portal Guru (AI)</a>
          <a href="javascript:void(0)" onclick="openFlowModal()" style="color: #8B5CF6; font-weight: 700;">Peta Alur</a>
        </div>
      </footer>
    </div>
  `;
}

function renderLoginView() {
  return `
    <div class="auth-page">
      <button class="auth-back-btn" onclick="navigateTo('landing')">${icons.arrowLeft}</button>
      <div class="auth-top-switcher"><button class="auth-switch-btn active" onclick="navigateTo('login')">Login</button><button class="auth-switch-btn" onclick="navigateTo('register')">Register</button></div>
      ${renderFloatingTiles()}
      <div class="auth-card">
        <div class="auth-mascot-wrap"><img src="/assets/book_mascot.jpg" alt="Mascot" class="auth-mascot-img" /></div>
        <h2 class="auth-card-title">Welcome Back!</h2>
        <form class="auth-form" onsubmit="handleLoginSubmit(event)">
          <div class="form-group"><div class="input-wrap"><span class="input-icon-left">${icons.mail}</span><input type="email" class="input-box" value="patricia@gmail.com" required /></div></div>
          <div class="form-group"><div class="input-wrap"><span class="input-icon-left">${icons.lock}</span><input type="password" class="input-box" value="secret123" required /></div></div>
          <button type="submit" class="btn-auth-orange">Login</button>
        </form>
      </div>
    </div>
  `;
}

function renderRegisterView() {
  return `
    <div class="auth-page">
      <button class="auth-back-btn" onclick="navigateTo('landing')">${icons.arrowLeft}</button>
      <div class="auth-top-switcher"><button class="auth-switch-btn" onclick="navigateTo('login')">Login</button><button class="auth-switch-btn active" onclick="navigateTo('register')">Register</button></div>
      ${renderFloatingTiles()}
      <div class="auth-card">
        <h2 class="auth-card-title">Register</h2>
        <div class="auth-stepper">
          <div class="auth-stepper-line"></div><div class="auth-stepper-progress"></div>
          <div class="stepper-step"><div class="stepper-circle completed">${icons.check}</div><span class="stepper-label">1. Basic Info</span></div>
          <div class="stepper-step"><div class="stepper-circle active">2</div><span class="stepper-label active">2. Account Details</span></div>
          <div class="stepper-step"><div class="stepper-circle">3</div><span class="stepper-label">3. Preferences</span></div>
        </div>
        <form class="auth-form" onsubmit="handleRegisterSubmit(event)">
          <div class="form-group"><label class="form-label">Email</label><input type="email" class="input-box" value="patricia@gmail.com" required /></div>
          <div class="form-group"><label class="form-label">Password</label><input type="password" class="input-box" value="••••••••" required /></div>
          <button type="submit" class="btn-auth-teal">Continue</button>
        </form>
      </div>
    </div>
  `;
}

function renderFloatingTiles() {
  const tiles = [
    { letter: 'B', top: '10%', left: '6%', class: '', rot: '-6deg' },
    { letter: 'K', top: '17%', left: '3%', class: '', rot: '4deg' },
    { letter: 'P', top: '35%', left: '7%', class: '', rot: '10deg' },
    { letter: 'X', top: '75%', left: '4%', class: 'brown', rot: '-8deg' },
    { letter: 'T', top: '72%', left: '8%', class: 'gold', rot: '6deg' },
    { letter: 'X', top: '6%', right: '14%', class: 'orange', rot: '8deg' },
    { letter: 'O', top: '6%', right: '7%', class: 'gold', rot: '-5deg' },
    { letter: 'Y', top: '21%', right: '6%', class: 'orange', rot: '14deg' },
    { letter: 'L', top: '68%', right: '12%', class: '', rot: '6deg' },
    { letter: 'R', top: '95%', right: '20%', class: '', rot: '-4deg' },
  ];
  return `<div class="floating-tiles-bg">${tiles.map(t => `<div class="tile-letter ${t.class}" style="top:${t.top};${t.left ? `left:${t.left};` : ''}${t.right ? `right:${t.right};` : ''} transform:rotate(${t.rot});">${t.letter}</div>`).join('')}</div>`;
}

// ========================================================
// PRESENTATION NAVIGATION DOCK
// ========================================================
let isDockMinimized = false;

function renderDemoDock() {
  if (isDockMinimized) {
    return `
      <div class="demo-dock" style="padding: 6px 14px; border-radius: 9999px;">
        <button class="dock-flow-btn wiggle-hover" onclick="toggleDock()" title="Buka Menu Navigasi TTSIO" style="box-shadow: none;">
          ${icons.sparklesPlayful}
          <span>Navigasi Presentasi ▲</span>
        </button>
      </div>
    `;
  }

  // Determine active category: auto follows currentView unless manually picked
  let activeCat = state.dockCategory || 'auto';
  if (activeCat === 'auto') {
    if (['landing', 'dashboard', 'levels', 'play', 'leaderboard', 'settings'].includes(state.currentView)) {
      activeCat = 'siswa';
    } else if (['admin-overview', 'admin-create', 'admin-modules', 'admin-daily', 'admin-students', 'admin-reports', 'admin'].includes(state.currentView)) {
      activeCat = 'guru';
    } else {
      activeCat = 'auth';
    }
  }

  // Define screen lists for each category with playful icons
  const siswaScreens = [
    { id: 'landing', label: 'Landing Page', icon: icons.compassPlayful },
    { id: 'dashboard', label: 'Home Siswa', icon: icons.home },
    { id: 'levels', label: 'Stage Map', icon: icons.levels },
    { id: 'play', label: 'Gameplay TTS', icon: icons.gamepadPlayful, highlight: '#FBBF24' },
    { id: 'leaderboard', label: 'Leaderboard', icon: icons.trophyPlayful },
    { id: 'settings', label: 'Pengaturan', icon: icons.settings }
  ];

  const guruScreens = [
    { id: 'admin-overview', label: 'Overview Guru', icon: icons.chartPlayful },
    { id: 'admin-create', label: '+ Editor TTS (AI)', icon: icons.sparklesPlayful, isSpecialAI: true },
    { id: 'admin-modules', label: 'Bank Soal', icon: icons.bookPlayful },
    { id: 'admin-daily', label: 'Tantangan Harian', icon: icons.firePlayful },
    { id: 'admin-students', label: 'Data Siswa', icon: icons.usersPlayful },
    { id: 'admin-reports', label: 'Laporan Belajar', icon: icons.targetPlayful }
  ];

  const authScreens = [
    { id: 'login', label: 'Masuk Akun (Login)', icon: icons.keyPlayful },
    { id: 'register', label: 'Daftar Baru (Register)', icon: icons.plus }
  ];

  const screens = activeCat === 'siswa' ? siswaScreens : (activeCat === 'guru' ? guruScreens : authScreens);

  const screenNameMap = {
    'landing': 'Landing',
    'dashboard': 'Home Siswa',
    'levels': 'Stage Map',
    'play': 'Gameplay TTS',
    'leaderboard': 'Ranking',
    'settings': 'Settings',
    'admin-overview': 'Overview Guru',
    'admin-create': 'AI Creator',
    'admin-modules': 'Bank Soal',
    'admin-daily': 'Tantangan',
    'admin-students': 'Siswa',
    'admin-reports': 'Laporan',
    'login': 'Login',
    'register': 'Register'
  };

  return `
    <nav class="demo-dock" aria-label="Navigasi Playful TTSIO">
      <!-- Top Row: Flow Map + Segmented Role Tabs + Active Badge + Collapse -->
      <div class="dock-top-row">
        <button class="dock-flow-btn wiggle-hover" onclick="openFlowModal()" title="Buka Diagram Alur Interaktif">
          ${icons.mapPlayful}
          <span>Peta Alur</span>
        </button>

        <div class="dock-segmented-modes" role="tablist">
          <button class="dock-mode-tab ${activeCat === 'siswa' ? 'active' : ''}" onclick="setDockCategory('siswa')" title="Tampilkan Halaman Siswa">
            ${icons.studentPlayful}
            <span>Siswa</span>
          </button>
          <button class="dock-mode-tab ${activeCat === 'guru' ? 'active' : ''}" onclick="setDockCategory('guru')" title="Tampilkan Halaman Guru & AI">
            ${icons.teacherPlayful}
            <span>Guru (AI)</span>
          </button>
          <button class="dock-mode-tab ${activeCat === 'auth' ? 'active' : ''}" onclick="setDockCategory('auth')" title="Tampilkan Halaman Autentikasi">
            ${icons.keyPlayful}
            <span>Akses</span>
          </button>
        </div>

        <div class="dock-meta-controls">
          <span class="dock-current-badge">${screenNameMap[state.currentView] || state.currentView}</span>
          <button class="dock-ctrl-btn" onclick="toggleDock()" title="Sembunyikan Menu Navigasi">▼</button>
        </div>
      </div>

      <!-- Bottom Row: Clean, single-row screen pills for the active category -->
      <div class="dock-screens-row">
        ${screens.map(s => `
          <button 
            class="dock-screen-pill ${state.currentView === s.id ? 'active' : ''} ${s.isSpecialAI ? 'special-ai' : ''}" 
            onclick="navigateTo('${s.id}')"
            style="${s.highlight && state.currentView !== s.id ? `color: ${s.highlight};` : ''}"
          >
            <span class="icon-pop" style="display: flex; align-items: center;">${s.icon}</span>
            <span>${s.label}</span>
          </button>
        `).join('')}
      </div>
    </nav>
  `;
}

window.toggleDock = function() {
  isDockMinimized = !isDockMinimized;
  render();
};

// ========================================================
// INTERACTIVE FLOW MAP MODAL
// ========================================================
function renderFlowModal() {
  return `
    <div class="modal-backdrop" onclick="if(event.target === this) closeFlowModal()">
      <div class="modal-dialog" style="max-width: 820px;">
        <div class="modal-header">
          <div class="modal-title">
            <span class="playful-icon-badge badge-orange icon-pop" style="width: 42px; height: 42px;">${icons.mapPlayful}</span>
            <div>
              <div style="font-size: 18px; font-weight: 800;">Peta Alur Antar Halaman TTSIO</div>
              <div style="font-size: 12px; color: #78716C; font-weight: 500;">Klik pada node mana saja untuk langsung berpindah ke layar tersebut</div>
            </div>
          </div>
          <button class="modal-close-btn" onclick="closeFlowModal()">✕</button>
        </div>
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 20px;">
          <!-- Track 1: Siswa -->
          <div class="flow-track-box">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="playful-icon-badge badge-teal icon-pop">${icons.studentPlayful}</span>
                <strong style="font-size: 14px; color: #1C1917;">ALUR PENGALAMAN SISWA (STUDENT JOURNEY)</strong>
              </div>
              <span class="level-status-pill done" style="font-size: 11px;">Alur Utama Belajar</span>
            </div>
            <div class="flow-nodes-row">
              <button class="flow-node-btn ${state.currentView === 'landing' ? 'current' : ''}" onclick="navigateTo('landing'); closeFlowModal();">
                <span class="flow-node-badge">1. Eksternal</span>
                <span>Landing Page</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'login' || state.currentView === 'register' ? 'current' : ''}" onclick="navigateTo('login'); closeFlowModal();">
                <span class="flow-node-badge">2. Autentikasi</span>
                <span>Login / Register</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'dashboard' ? 'current' : ''}" onclick="navigateTo('dashboard'); closeFlowModal();">
                <span class="flow-node-badge">3. Beranda</span>
                <span>Dashboard Siswa</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'levels' ? 'current' : ''}" onclick="navigateTo('levels'); closeFlowModal();">
                <span class="flow-node-badge">4. Peta Modul</span>
                <span>Stage & Level Map</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'play' ? 'current' : ''}" onclick="navigateTo('play'); closeFlowModal();" style="border-color: #F59E0B; background: #FEF3D6;">
                <span class="flow-node-badge" style="color: #B45309;">5. Gameplay</span>
                <span style="color: #92400E; font-weight: 800;">Main TTS (Play)</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'leaderboard' ? 'current' : ''}" onclick="navigateTo('leaderboard'); closeFlowModal();">
                <span class="flow-node-badge">6. Prestasi</span>
                <span>Leaderboard</span>
              </button>
            </div>
          </div>

          <!-- Track 2: Guru & AI -->
          <div class="flow-track-box" style="background: #F8F5FE; border-color: #DDD6FE;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="playful-icon-badge badge-purple icon-pop">${icons.teacherPlayful}</span>
                <strong style="font-size: 14px; color: #5B21B6;">ALUR GURU & GEMINI AI (TEACHER & AI JOURNEY)</strong>
              </div>
              <span class="gemini-badge-ai" style="font-size: 10px;">Gemini 1.5 Flash</span>
            </div>
            <div class="flow-nodes-row">
              <button class="flow-node-btn ${state.currentView === 'admin-overview' ? 'current' : ''}" onclick="navigateTo('admin-overview'); closeFlowModal();">
                <span class="flow-node-badge">1. Pusat Kontrol</span>
                <span>Overview Guru</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'admin-create' ? 'current' : ''}" onclick="navigateTo('admin-create'); closeFlowModal();" style="border-color: #8B5CF6;">
                <span class="flow-node-badge" style="color: #7C3AED;">2. Generator</span>
                <span style="color: #6D28D9; font-weight: 800;">Editor TTS AI</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn" onclick="navigateTo('admin-create'); openGeminiModal(); closeFlowModal();" style="background: linear-gradient(135deg, #F05D38 0%, #7C3AED 100%); color: #FFF; border: none;">
                <span class="flow-node-badge" style="color: #FEF08A; display: inline-flex; align-items: center; gap: 3px;">${icons.sparklesPlayful} Fitur Kunci</span>
                <span>Gemini API Modal</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'admin-modules' ? 'current' : ''}" onclick="navigateTo('admin-modules'); closeFlowModal();">
                <span class="flow-node-badge">3. Kurikulum</span>
                <span>Bank Soal Modul</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'admin-daily' ? 'current' : ''}" onclick="navigateTo('admin-daily'); closeFlowModal();">
                <span class="flow-node-badge">4. Penugasan</span>
                <span>Tantangan Harian</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'admin-students' ? 'current' : ''}" onclick="navigateTo('admin-students'); closeFlowModal();">
                <span class="flow-node-badge">5. Kelas</span>
                <span>Siswa & Roster</span>
              </button>
              <span class="flow-step-arrow">➔</span>
              <button class="flow-node-btn ${state.currentView === 'admin-reports' ? 'current' : ''}" onclick="navigateTo('admin-reports'); closeFlowModal();">
                <span class="flow-node-badge">6. Analisis</span>
                <span>Laporan & Remedial</span>
              </button>
            </div>
          </div>
        </div>
        <div class="modal-footer" style="justify-content: space-between;">
          <div style="font-size: 12px; color: #78716C;">
            Layar Aktif: <strong style="color: #F05D38; text-transform: uppercase;">${state.currentView}</strong>
          </div>
          <button class="btn-orange-pill btn-tactile-3d" style="padding: 8px 20px; font-size: 13px;" onclick="closeFlowModal()">
            Tutup Peta
          </button>
        </div>
      </div>
    </div>
  `;
}

// ========================================================
// GEMINI AI GENERATOR MODAL
// ========================================================
function renderGeminiModal() {
  const isGenerating = state.isGeneratingAI;
  return `
    <div class="modal-backdrop" onclick="if(event.target === this && !${isGenerating}) closeGeminiModal()">
      <div class="modal-dialog">
        <div class="modal-header" style="background: linear-gradient(135deg, #FFF0EB 0%, #F5EEFE 100%);">
          <div class="modal-title">
            <span class="playful-icon-badge badge-purple icon-pop" style="width: 40px; height: 40px;">${icons.sparklesPlayful}</span>
            <div>
              <div style="font-size: 18px; font-weight: 800; color: #1C1917;">Gemini AI Crossword Generator</div>
              <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                <span class="gemini-api-badge"><span class="ai-pulse-dot"></span> Gemini 1.5 Flash Connected</span>
                <span style="font-size: 11px; color: #78716C;">API Key Verified</span>
              </div>
            </div>
          </div>
          ${!isGenerating ? `<button class="modal-close-btn" onclick="closeGeminiModal()">✕</button>` : ''}
        </div>

        <div class="modal-body">
          ${isGenerating ? `
            <div class="ai-loading-box">
              <div class="ai-spinner-ring"></div>
              <div style="font-weight: 800; font-size: 16px; color: #1C1917;">Gemini AI Sedang Merumuskan TTS...</div>
              <div style="font-size: 13px; color: #78716C; max-width: 400px; line-height: 1.5;">
                <div style="color: #0A7D75; font-weight: 700;">✓ Mengakses Silabus & Kurikulum Nasional</div>
                <div style="color: #0A7D75; font-weight: 700;">✓ Menemukan kata kunci saling berpotongan</div>
                <div style="color: #F05D38; font-weight: 700;">● Merumuskan petunjuk edukatif menantang...</div>
              </div>
            </div>
          ` : `
            <div style="margin-bottom: 18px;">
              <label class="form-label" style="font-size: 13px; font-weight: 800;">TOPIK PEMBELAJARAN ATAU BAB MATERI</label>
              <input type="text" id="gemini-topic-input" class="input-box" style="padding-left: 14px; font-weight: 600;" value="${state.currentTopic}" placeholder="Contoh: Sistem Peredaran Darah Manusia" />
              
              <div style="margin-top: 10px;">
                <span style="font-size: 11.5px; font-weight: 700; color: #78716C;">PILIH TEMPLATE TOPIK CEPAT:</span>
                <div class="ai-chips-list">
                  <span class="ai-prompt-chip" onclick="setGeminiPrompt('Sistem Peredaran Darah Manusia', 'Biologi / IPA', 'Kelas VIII')"><span class="icon-pop" style="display:inline-flex; align-items:center; margin-right:4px;">${icons.dnaPlayful}</span> Sistem Peredaran Darah</span>
                  <span class="ai-prompt-chip" onclick="setGeminiPrompt('Ibukota & Geografi Asia Tenggara', 'Geografi (IPS)', 'Kelas VII')"><span class="icon-pop" style="display:inline-flex; align-items:center; margin-right:4px;">${icons.compassPlayful}</span> Ibukota Asia Tenggara</span>
                  <span class="ai-prompt-chip" onclick="setGeminiPrompt('Tata Surya & Lapisan Atmosfer', 'Fisika / IPA', 'Kelas VII')"><span class="icon-pop" style="display:inline-flex; align-items:center; margin-right:4px;">${icons.planetPlayful}</span> Tata Surya & Atmosfer</span>
                  <span class="ai-prompt-chip" onclick="setGeminiPrompt('Tokoh & Peristiwa Proklamasi 1945', 'Sejarah', 'Kelas VIII')"><span class="icon-pop" style="display:inline-flex; align-items:center; margin-right:4px;">${icons.targetPlayful}</span> Tokoh Kemerdekaan</span>
                </div>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px;">
              <div class="form-group">
                <label class="form-label">Mata Pelajaran</label>
                <select id="gemini-subject-select" class="input-box" style="padding-left: 14px; height: 44px;">
                  <option value="Biologi / IPA" ${state.currentSubject.includes('Biologi') ? 'selected' : ''}>Biologi / IPA</option>
                  <option value="Geografi (IPS)" ${state.currentSubject.includes('Geografi') ? 'selected' : ''}>Geografi (IPS)</option>
                  <option value="Sejarah" ${state.currentSubject.includes('Sejarah') ? 'selected' : ''}>Sejarah</option>
                  <option value="Bahasa Indonesia" ${state.currentSubject.includes('Bahasa') ? 'selected' : ''}>Bahasa Indonesia</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Tingkat Kelas</label>
                <select id="gemini-grade-select" class="input-box" style="padding-left: 14px; height: 44px;">
                  <option value="Kelas VII">Kelas VII (SMP)</option>
                  <option value="Kelas VIII" selected>Kelas VIII (SMP)</option>
                  <option value="Kelas IX">Kelas IX (SMP)</option>
                </select>
              </div>
            </div>

            <div style="background: #FAF7EE; border: 1px solid #ECE7DA; border-radius: 12px; padding: 12px 16px; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between;">
              <div>
                <div style="font-weight: 800; font-size: 13px;">Kredensial API Gemini</div>
                <div style="font-size: 11.5px; color: #78716C;">Model: gemini-1.5-flash-latest • Suhu: 0.7</div>
              </div>
              <span class="level-status-pill done" style="font-size: 11px;">API KEY AKTIF</span>
            </div>
          `}
        </div>

        <div class="modal-footer">
          ${!isGenerating ? `
            <button class="btn-outline-pill" style="padding: 8px 18px; font-size: 13px;" onclick="closeGeminiModal()">
              Batal
            </button>
            <button class="btn-gemini-generate btn-tactile-3d" onclick="executeGeminiGeneration()">
              <span style="display:inline-flex; align-items:center; gap:6px;">${icons.rocketPlayful} Generate Soal & Kunci Jawaban</span>
            </button>
          ` : `
            <button class="chip-btn" style="opacity: 0.6; cursor: not-allowed;">Sedang Memproses AI...</button>
          `}
        </div>
      </div>
    </div>
  `;
}

// ========================================================
// VICTORY / REWARD CELEBRATION MODAL
// ========================================================
function renderVictoryModal() {
  return `
    <div class="modal-backdrop" onclick="if(event.target === this) closeVictoryModal()">
      <div class="victory-modal-card">
        <div class="victory-trophy-circle icon-pop" style="display: flex; align-items: center; justify-content: center; color: #D97706;">
          <span style="transform: scale(2.2); display: flex;">${icons.trophyPlayful}</span>
        </div>
        <span class="level-status-pill done" style="margin-bottom: 12px; display: inline-block;">PUZZLE COMPLETED 100%</span>
        <h2 style="font-size: 26px; font-weight: 900; color: #1C1917; margin-bottom: 6px;">Luar Biasa, Jawaban Benar!</h2>
        <p style="font-size: 14px; color: #78716C; margin-bottom: 20px;">Anda telah menyelesaikan semua kata silang pada topik <strong>${state.currentTopic}</strong>.</p>
        
        <div style="background: #FFF0EB; border: 1.5px solid #FCD3C1; border-radius: 16px; padding: 16px; display: flex; justify-content: space-around; margin-bottom: 24px;">
          <div>
            <div style="font-size: 11.5px; font-weight: 800; color: #F05D38;">REWARD XP</div>
            <div style="font-size: 24px; font-weight: 900; color: #F05D38;">+250 XP</div>
          </div>
          <div style="border-left: 1px solid #FCD3C1;"></div>
          <div>
            <div style="font-size: 11.5px; font-weight: 800; color: #D97706;">DAILY STREAK</div>
            <div style="font-size: 24px; font-weight: 900; color: #D97706; display: flex; align-items: center; gap: 4px; justify-content: center;">${icons.firePlayful} ${state.userStats.streak} Hari</div>
          </div>
          <div style="border-left: 1px solid #FCD3C1;"></div>
          <div>
            <div style="font-size: 11.5px; font-weight: 800; color: #0A7D75;">AKURASI</div>
            <div style="font-size: 24px; font-weight: 900; color: #0A7D75;">100%</div>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px;">
          <button class="btn-orange-pill btn-tactile-3d" style="padding: 12px; font-size: 15px; font-weight: 800;" onclick="navigateTo('levels'); closeVictoryModal();">
            Lanjut ke Level Berikutnya &gt;
          </button>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <button class="btn-outline-pill" style="padding: 10px; font-size: 13px; display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="navigateTo('leaderboard'); closeVictoryModal();">
              ${icons.trophyPlayful} <span>Lihat Ranking</span>
            </button>
            <button class="btn-outline-pill" style="padding: 10px; font-size: 13px; display: flex; align-items: center; justify-content: center; gap: 6px;" onclick="navigateTo('dashboard'); closeVictoryModal();">
              ${icons.home} <span>Beranda Siswa</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ========================================================
// DYNAMIC 8x8 GRID PREVIEW HELPER
// ========================================================
function renderDynamicGridPreview(words) {
  const isCirculation = state.currentTopic.toLowerCase().includes('darah') || state.currentTopic.toLowerCase().includes('jantung');
  const isSolar = state.currentTopic.toLowerCase().includes('surya') || state.currentTopic.toLowerCase().includes('planet') || state.currentTopic.toLowerCase().includes('atmosfer');
  const isHistory = state.currentTopic.toLowerCase().includes('proklamasi') || state.currentTopic.toLowerCase().includes('tokoh') || state.currentTopic.toLowerCase().includes('sejarah');

  if (isCirculation) {
    return `
      <div class="grid-10x10">
        <!-- Row 0: J A N T U N G -->
        <div class="gen-cell tile">J</div><div class="gen-cell tile">A</div><div class="gen-cell tile">N</div><div class="gen-cell tile">T</div><div class="gen-cell tile">U</div><div class="gen-cell tile">N</div><div class="gen-cell tile">G</div><div class="gen-cell"></div>
        <!-- Row 1: Intersect on A -->
        <div class="gen-cell"></div><div class="gen-cell tile intersection">R</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 2: ARTERI -->
        <div class="gen-cell"></div><div class="gen-cell tile">T</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 3: V E N A -->
        <div class="gen-cell tile">V</div><div class="gen-cell tile intersection">E</div><div class="gen-cell tile">N</div><div class="gen-cell tile">A</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 4 -->
        <div class="gen-cell"></div><div class="gen-cell tile">R</div><div class="gen-cell"></div><div class="gen-cell tile">O</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 5: D A R A H -->
        <div class="gen-cell tile">D</div><div class="gen-cell tile intersection">A</div><div class="gen-cell tile">R</div><div class="gen-cell tile intersection">A</div><div class="gen-cell tile">H</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 6 -->
        <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">R</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 7 -->
        <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">T</div><div class="gen-cell tile">A</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
      </div>
    `;
  }

  if (isSolar) {
    return `
      <div class="grid-10x10">
        <!-- Row 0: P L A N E T -->
        <div class="gen-cell tile">P</div><div class="gen-cell tile">L</div><div class="gen-cell tile">A</div><div class="gen-cell tile">N</div><div class="gen-cell tile">E</div><div class="gen-cell tile">T</div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 1 -->
        <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">R</div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 2: M E T E O R -->
        <div class="gen-cell tile">M</div><div class="gen-cell tile">E</div><div class="gen-cell tile">T</div><div class="gen-cell tile">E</div><div class="gen-cell tile">O</div><div class="gen-cell tile intersection">R</div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 3 -->
        <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">B</div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 4: G R A V I T A S I -->
        <div class="gen-cell tile">G</div><div class="gen-cell tile">R</div><div class="gen-cell tile">A</div><div class="gen-cell tile">V</div><div class="gen-cell tile">I</div><div class="gen-cell tile intersection">I</div><div class="gen-cell tile">T</div><div class="gen-cell"></div>
        <!-- Row 5 -->
        <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">T</div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 6: O R B I T -->
        <div class="gen-cell"></div><div class="gen-cell tile">O</div><div class="gen-cell tile">R</div><div class="gen-cell tile">B</div><div class="gen-cell tile">I</div><div class="gen-cell tile intersection">T</div><div class="gen-cell"></div><div class="gen-cell"></div>
        <!-- Row 7 -->
        <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
      </div>
    `;
  }

  // Default: Geography / Asia Tenggara
  return `
    <div class="grid-10x10">
      <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">J</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
      <div class="gen-cell tile">B</div><div class="gen-cell tile">A</div><div class="gen-cell tile intersection">K</div><div class="gen-cell tile">G</div><div class="gen-cell tile">K</div><div class="gen-cell tile">O</div><div class="gen-cell tile">K</div><div class="gen-cell"></div>
      <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">A</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div>
      <div class="gen-cell tile">M</div><div class="gen-cell tile">A</div><div class="gen-cell tile intersection">R</div><div class="gen-cell tile">I</div><div class="gen-cell tile">L</div><div class="gen-cell tile">A</div><div class="gen-cell"></div><div class="gen-cell"></div>
      <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">T</div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">H</div><div class="gen-cell"></div><div class="gen-cell"></div>
      <div class="gen-cell tile">H</div><div class="gen-cell tile">A</div><div class="gen-cell tile intersection">A</div><div class="gen-cell tile">O</div><div class="gen-cell tile">I</div><div class="gen-cell tile">A</div><div class="gen-cell"></div><div class="gen-cell"></div>
      <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">N</div><div class="gen-cell"></div><div class="gen-cell"></div>
      <div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell"></div><div class="gen-cell tile">O</div><div class="gen-cell tile">I</div><div class="gen-cell"></div>
    </div>
  `;
}

// ========================================================
// WINDOW EVENT DISPATCHERS & STATE MUTATORS
// ========================================================
window.openFlowModal = function() { state.isFlowModalOpen = true; render(); };
window.closeFlowModal = function() { state.isFlowModalOpen = false; render(); };
window.openGeminiModal = function() { state.isGeminiModalOpen = true; render(); };
window.closeGeminiModal = function() { state.isGeminiModalOpen = false; render(); };
window.closeVictoryModal = function() { state.isVictoryModalOpen = false; render(); };

window.selectClue = function(clueId) {
  state.activeClue = clueId;
  showToast(`Petunjuk ${clueId} dipilih`);
  render();
};

window.setGeminiPrompt = function(topic, subject, grade) {
  state.currentTopic = topic;
  state.currentSubject = subject;
  state.currentGrade = grade;
  render();
};

window.triggerRemedialGemini = function(topic, subject) {
  state.currentTopic = topic;
  state.currentSubject = subject;
  state.currentView = 'admin-create';
  state.isGeminiModalOpen = true;
  render();
};

window.publishCurrentModule = function() {
  showToast('✓ Modul Berhasil Dipublikasikan ke Siswa!');
  setTimeout(() => navigateTo('admin-modules'), 800);
};

window.executeGeminiGeneration = function() {
  const topicInput = document.getElementById('gemini-topic-input');
  if (topicInput && topicInput.value.trim()) {
    state.currentTopic = topicInput.value.trim();
  }
  const subjectInput = document.getElementById('gemini-subject-select');
  if (subjectInput) {
    state.currentSubject = subjectInput.value;
  }

  state.isGeneratingAI = true;
  render();

  setTimeout(() => {
    state.isGeneratingAI = false;
    state.isGeminiModalOpen = false;

    // Adapt words to topic
    const lower = state.currentTopic.toLowerCase();
    if (lower.includes('darah') || lower.includes('jantung')) {
      state.currentWords = [
        { word: 'JANTUNG', clue: 'Organ pemompa darah berongga dan berotot di rongga dada', num: 1, dir: 'across' },
        { word: 'ARTERI', clue: 'Pembuluh nadi yang membawa darah kaya oksigen dari jantung', num: 2, dir: 'down' },
        { word: 'VENA', clue: 'Pembuluh balik yang mengalirkan darah kembali ke serambi kanan', num: 3, dir: 'across' },
        { word: 'DARAH', clue: 'Cairan tubuh pembawa nutrisi dan oksigen bagi seluruh sel', num: 4, dir: 'across' },
        { word: 'AORTA', clue: 'Arteri terbesar yang mengalirkan darah dari bilik kiri ke tubuh', num: 5, dir: 'down' }
      ];
    } else if (lower.includes('surya') || lower.includes('planet') || lower.includes('atmosfer')) {
      state.currentWords = [
        { word: 'PLANET', clue: 'Benda langit yang mengorbit bintang dan berukuran masif', num: 1, dir: 'across' },
        { word: 'GRAVITASI', clue: 'Gaya tarik massa yang mempertahankan orbit dan atmosfer', num: 2, dir: 'down' },
        { word: 'TROPOSFER', clue: 'Lapisan atmosfer terendah tempat awan dan hujan terbentuk', num: 3, dir: 'across' },
        { word: 'METEOR', clue: 'Pijar batuan antariksa yang terbakar saat menembus mesosfer', num: 4, dir: 'across' },
        { word: 'ORBIT', clue: 'Jalur peredaran benda langit mengelilingi pusat massa', num: 5, dir: 'down' }
      ];
    } else if (lower.includes('proklamasi') || lower.includes('tokoh') || lower.includes('sejarah')) {
      state.currentWords = [
        { word: 'SOEKARNO', clue: 'Bung Karno, proklamator dan presiden pertama RI', num: 1, dir: 'across' },
        { word: 'HATTA', clue: 'Bung Hatta, wakil presiden pertama dan bapak koperasi', num: 2, dir: 'down' },
        { word: 'PEGANGSAAN', clue: 'Nama jalan nomor 56 lokasi pembacaan naskah proklamasi', num: 3, dir: 'across' },
        { word: 'MERDEKA', clue: 'Pekik persatuan kedaulatan bangsa Indonesia bebas penjajahan', num: 4, dir: 'across' },
        { word: 'SAYUTI', clue: 'Sayuti Melik, pemuda yang mengetik naskah proklamasi', num: 5, dir: 'down' }
      ];
    } else {
      state.currentWords = [
        { word: 'JAKARTA', clue: 'Ibukota Indonesia di pulau Jawa bagian barat', num: 1, dir: 'across' },
        { word: 'BANGKOK', clue: 'Ibukota Thailand dengan sebutan Krung Thep', num: 2, dir: 'down' },
        { word: 'MANILA', clue: 'Ibukota negara Filipina di kawasan teluk Luzon', num: 3, dir: 'across' },
        { word: 'HANOI', clue: 'Ibukota Vietnam di tepi Sungai Merah', num: 4, dir: 'across' },
        { word: 'KUALALUMPUR', clue: 'Ibukota Malaysia dengan Menara Kembar Petronas', num: 5, dir: 'down' }
      ];
    }

    showToast('✨ Gemini AI berhasil merumuskan 5 soal & kunci TTS!');
    render();
  }, 1200);
};

window.setDifficulty = function(diff) { state.selectedDifficulty = diff; render(); };
window.setCategory = function(cat) { state.selectedCategory = cat; render(); };
window.useHint = function() {
  if (state.hintsRemaining > 0) {
    state.hintsRemaining--;
    showToast(`💡 Hint digunakan! Sisa: ${state.hintsRemaining}`);
    render();
  } else { showToast('⚠️ Hint habis!'); }
};

window.submitGameSolution = function() {
  state.userStats.xpCurrent = Math.min(state.userStats.xpMax, state.userStats.xpCurrent + 250);
  state.userStats.topicProgress = 100;
  state.userStats.ttsCompleted += 1;
  state.userStats.streak += 1;
  state.isVictoryModalOpen = true;
  render();
};

window.saveSettings = function() { showToast('✓ Pengaturan disimpan'); setTimeout(() => navigateTo('dashboard'), 600); };
window.handleLoginSubmit = function(e) { e.preventDefault(); showToast('Logging in...'); setTimeout(() => navigateTo('dashboard'), 600); };
window.handleRegisterSubmit = function(e) { e.preventDefault(); showToast('Akun berhasil dibuat!'); setTimeout(() => navigateTo('dashboard'), 600); };

function showToast(message) {
  const existing = document.querySelector('.toast-msg');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'toast-msg';
  toast.innerHTML = `<span style="color: #F05D38;">●</span><span>${message}</span>`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}
window.showToast = showToast;

function attachEventListeners() {}

// Initial Render
render();

