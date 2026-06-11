const POSTS = [];
let USERS = [];
const NOTIFS = [];
const SKILLS_TRENDING = [];
const PORTFOLIOS = [];
const PROFILE = {
  name: 'Pengguna Baru',
  handle: '@pengguna',
  status: '✨ Belum diatur',
  bio: 'Hai! Jelajahi dunia belajar bersama saya.',
  company: '',
  location: '',
  joined: '',
  skills: ['Design', 'Tutorial'],
  avatar: '?',
  banner: null,
  followers: 0,
  following: 0
};
let currentType = 'Discussion';
let currentProfileEditSection = 'basic';
let profileEditDraft = { banner: null, avatar: null };
let currentProfileTab = 'posts';
let currentAppTab = 'home';
let lastAppTab = 'home';
let postFiles = [];
let currentUser = null;

async function loadTemplate(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Gagal memuat ${path}`);
    return await response.text();
  } catch (err) {
    console.error(err);
    return `<div style="padding:20px;color:var(--text2)">Tidak dapat memuat ${path}</div>`;
  }
}

async function loadPageFragments() {
  const fragments = [
    'partials/modals.html',
    'partials/page-landing.html',
    'partials/page-login.html',
    'partials/page-register.html',
    'partials/page-onboarding.html',
    'partials/page-app.html'
  ];

  const root = document.getElementById('root');
  for (const path of fragments) {
    const html = await loadTemplate(path);
    root.insertAdjacentHTML('beforeend', html);
  }
}

let currentPageId = 'page-landing';

function showLoadingScreen(text = 'tutorinah') {
  const loader = document.getElementById('loading-screen');
  if (!loader) return;
  loader.classList.remove('hidden');
  loader.classList.add('active');
  const textEl = loader.querySelector('.loading-text');
  if (textEl) textEl.textContent = text;
}

function hideLoadingScreen(delay = 900) {
  const loader = document.getElementById('loading-screen');
  if (!loader) return;
  setTimeout(() => {
    loader.classList.add('hidden');
    setTimeout(() => loader.classList.remove('active'), 300);
  }, delay);
}

function performShowPage(id) {
  document.querySelectorAll('.page').forEach((page) => page.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
  currentPageId = id;
  if (id === 'page-app') renderApp();
  if (id === 'page-onboarding') renderOnboardingForm();
}

function showPage(id) {
  const previousPage = currentPageId || document.querySelector('.page.active')?.id || 'page-landing';
  if (id === 'page-app' && previousPage === 'page-landing' && document.body.classList.contains('app-loaded')) {
    showLoadingScreen('tutorinah');
    setTimeout(() => {
      performShowPage(id);
      hideLoadingScreen(900);
    }, 900);
    return;
  }
  performShowPage(id);
}

function parseProfileHash() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#profile/')) return null;
  return hash.slice('#profile/'.length).replace(/^@/, '');
}

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getAvatarHTML(avatar) {
  if (typeof avatar === 'string') {
    const urlLike = avatar.startsWith('data:') || avatar.startsWith('//') || avatar.startsWith('http');
    if (urlLike) {
      const safeAvatar = escapeHTML(avatar);
      return `<img src="${safeAvatar}" alt="Avatar">`;
    }
  }
  return escapeHTML(avatar);
}

async function loadLandingStats() {
  const userCountEl = document.getElementById('stat-user-count');
  const postCountEl = document.getElementById('stat-post-count');
  const skillCountEl = document.getElementById('stat-skill-count');
  const heroStats = document.querySelector('.hero-stats');
  const heroBenefits = document.querySelector('.hero-benefits');
  if (!userCountEl) return;
  let userCount = 0;

  try {
    const response = await fetch(`${BACKEND_URL}/api/users/stats`);
    if (!response.ok) throw new Error('Gagal memuat statistik pengguna');
    const data = await response.json();
    userCount = Number(data.user_count ?? 0);
    userCountEl.textContent = String(userCount);
  } catch (err) {
    console.error(err);
  }

  if (postCountEl) postCountEl.textContent = String(POSTS.length);
  if (skillCountEl) skillCountEl.textContent = String(SKILLS_TRENDING.length);

  const hasMeaningfulStats = userCount > 12 || POSTS.length > 4 || SKILLS_TRENDING.length > 4;
  if (heroStats && heroBenefits) {
    heroStats.classList.toggle('hidden', !hasMeaningfulStats);
    heroBenefits.classList.toggle('hidden', hasMeaningfulStats);
  }
}

async function loadUsers() {
  try {
    const response = await fetch(`${BACKEND_URL}/api/users?limit=20`);
    if (!response.ok) throw new Error('Gagal memuat pengguna');
    const results = await response.json();
    if (Array.isArray(results)) {
      USERS = results.map((u) => ({
        ...u,
        handle: u.username ? `@${u.username}` : `@${u.email.split('@')[0]}`,
        bio: u.bio || (u.badges && u.badges.length ? u.badges.join(' • ') : 'Pengguna baru'),
        avatar: u.avatar_url || (u.name ? u.name.charAt(0).toUpperCase() : '?'),
        skills: u.skills || [],
        following: false,
      }));
    }
  } catch (err) {
    console.error(err);
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  applyTheme(savedTheme);
  const themeRadio = document.getElementById(`radio-${savedTheme}`);
  if (themeRadio) themeRadio.checked = true;
  updateThemeSelector(savedTheme);
}

function applyTheme(theme) {
  if (theme === 'light') {
    document.documentElement.classList.add('light-theme');
  } else {
    document.documentElement.classList.remove('light-theme');
  }
  localStorage.setItem('theme', theme);
}

function switchTheme(theme) {
  applyTheme(theme);
  updateThemeSelector(theme);
  toast(`Tema beralih ke Mode ${theme === 'light' ? 'Terang' : 'Gelap'} ✨`);
}

function updateThemeSelector(theme) {
  const darkBtn = document.getElementById('theme-dark');
  const lightBtn = document.getElementById('theme-light');
  if (darkBtn) darkBtn.classList.toggle('selected', theme === 'dark');
  if (lightBtn) lightBtn.classList.toggle('selected', theme === 'light');
}

function getActiveProfile() {
  return typeof VIEWED_PROFILE !== 'undefined' && VIEWED_PROFILE ? VIEWED_PROFILE : PROFILE;
}

function renderOnboardingForm() {
  const nameInput = document.getElementById('onboard-name-input');
  const handleInput = document.getElementById('onboard-handle-input');
  const statusSelect = document.getElementById('onboard-status-select');
  const companyInput = document.getElementById('onboard-company-input');
  const bioInput = document.getElementById('onboard-bio-input');
  const skillInput = document.getElementById('onboard-skill-input');
  const skillTags = document.getElementById('onboard-skill-tags');

  if (nameInput) nameInput.value = PROFILE.name || '';
  if (handleInput) handleInput.value = PROFILE.handle ? PROFILE.handle.replace(/^@/, '') : '';
  if (statusSelect) statusSelect.value = PROFILE.status && PROFILE.status !== '✨ Belum diatur' ? PROFILE.status : 'Pelajar';
  if (companyInput) companyInput.value = PROFILE.company || '';
  if (bioInput) bioInput.value = PROFILE.bio || '';
  if (skillInput) skillInput.value = '';
  if (skillTags) {
    skillTags.innerHTML = PROFILE.skills.length
      ? PROFILE.skills.map((skill) => `<div class="skill-tag">${skill} <button onclick="removeSkill(this)">×</button></div>`).join('')
      : '';
  }
}

function addOnboardSkill() {
  const input = document.getElementById('onboard-skill-input');
  const value = input ? input.value.trim() : '';
  if (!value) return;
  const container = document.getElementById('onboard-skill-tags');
  if (!container) return;
  const tag = document.createElement('div');
  tag.className = 'skill-tag';
  tag.innerHTML = `${value} <button onclick="removeSkill(this)">×</button>`;
  container.appendChild(tag);
  if (input) input.value = '';
}

function handleOnboardSkillInput(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    addOnboardSkill();
  }
}

function submitOnboarding() {
  const nameInput = document.getElementById('onboard-name-input');
  const handleInput = document.getElementById('onboard-handle-input');
  const statusSelect = document.getElementById('onboard-status-select');
  const companyInput = document.getElementById('onboard-company-input');
  const bioInput = document.getElementById('onboard-bio-input');
  const skillTags = document.querySelectorAll('#onboard-skill-tags .skill-tag');

  PROFILE.name = nameInput ? nameInput.value.trim() || PROFILE.name : PROFILE.name;
  PROFILE.handle = handleInput ? `@${handleInput.value.trim().replace(/^@/, '')}` : PROFILE.handle;
  PROFILE.status = statusSelect ? statusSelect.value : PROFILE.status;
  PROFILE.company = companyInput ? companyInput.value.trim() : PROFILE.company;
  PROFILE.bio = bioInput ? bioInput.value.trim() : PROFILE.bio;
  PROFILE.joined = PROFILE.joined || getCurrentRTPDate();
  PROFILE.skills = Array.from(skillTags).map((tag) => tag.textContent.replace('×', '').trim()).filter(Boolean);

  const profileUpdate = {
    name: PROFILE.name,
    username: PROFILE.handle ? PROFILE.handle.replace(/^@/, '') : undefined,
    status: PROFILE.status,
    company: PROFILE.company,
    bio: PROFILE.bio,
    skills: PROFILE.skills,
  };

  const token = getAuthToken ? getAuthToken() : null;
  if (token) {
    fetch(`${BACKEND_URL}/api/auth/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileUpdate),
    })
      .then((res) => res.ok ? res.json() : Promise.reject(res))
      .then((updated) => {
        if (updated.username) PROFILE.handle = `@${updated.username}`;
        saveUserProfile(PROFILE);
      })
      .catch((err) => {
        console.error('Update profil gagal', err);
        toast('Profil disimpan lokal, tetapi tidak tersinkronisasi ke server.');
      });
  } else {
    saveUserProfile(PROFILE);
  }

  renderProfile();
  renderProfilePosts();
  showPage('page-app');
  toast('Profil berhasil dibuat. Selamat datang!');
}

function switchTab(name, el) {
  currentAppTab = name;
  if (name !== 'profile') {
    VIEWED_PROFILE = null;
  }
  document.querySelectorAll('#page-app [id^="tab-"]').forEach((t) => (t.style.display = 'none'));
  const target = document.getElementById('tab-' + name);
  if (target) target.style.display = 'block';
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
  const navItem = document.querySelector(`.nav-item[data-tab="${name}"]`);
  if (navItem) navItem.classList.add('active');
  if (el) el.classList.add('active');
  if (name === 'notifications') renderNotifications();
  if (name === 'profile') renderProfilePosts();
  if (name === 'search') renderSearch();
  if (name === 'explore') renderExplore('trending');
  if (window.innerWidth <= 768) closeSidebar();
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('open');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('page-app')?.classList.toggle('sidebar-open');
}

function closeSidebar() {
  document.getElementById('page-app')?.classList.remove('sidebar-open');
}

function toast(msg) {
  // Toast notifications are disabled.
  return;
}

function typeBadge(type) {
  if (!type) return '';
  const map = {
    Discussion: 'badge-discussion',
    Resource: 'badge-resource',
    Showcase: 'badge-showcase',
    'Open Commission': 'badge-commission',
    'Open Tutor': 'badge-tutor',
    Commission: 'badge-commission',
    Tutor: 'badge-tutor'
  };
  const emoji = {
    Discussion: '💬',
    Resource: '📚',
    Showcase: '✨',
    'Open Commission': '🎨',
    'Open Tutor': '🎓',
    Commission: '🎨',
    Tutor: '🎓'
  };
  return `<span class="badge ${map[type] || 'badge-discussion'}">${emoji[type] || '💬'} ${type}</span>`;
}

function renderApp() {
  renderProfile();
  renderFeed();
  if (typeof VIEWED_PROFILE !== 'undefined' && VIEWED_PROFILE) {
    switchTab('profile', document.querySelector('.nav-item[data-tab="profile"]'));
  } else {
    switchTab('home', document.querySelector('.nav-item[data-tab="home"]'));
  }
}

function renderFeed() {
  const el = document.getElementById('feed-posts');
  if (!el) return;

  if (POSTS.length === 0) {
    el.innerHTML = `<div class="empty-state">
      <div class="empty-icon">🏗️</div>
      <div class="empty-title">Belum ada postingan</div>
      <div class="empty-sub">Bangunan masih sepi. Jadilah yang pertama berbagi!</div>
    </div>`;
  } else {
    el.innerHTML = POSTS.map((p) => postHTML(p)).join('');
  }
}

function renderProfile(profile = getActiveProfile()) {
  const activeProfile = profile;
  const nameEl = document.querySelector('.profile-name');
  const handleEl = document.querySelector('.profile-handle');
  const statusEl = document.querySelector('.profile-status-badge');
  const bioEl = document.querySelector('.profile-bio');
  const stats = document.querySelectorAll('.profile-stats .profile-stat strong');
  const avatarEls = document.querySelectorAll('.profile-avatar');
  const sidebarName = document.querySelector('.sidebar-user-name');
  const sidebarHandle = document.querySelector('.sidebar-user-handle');
  const skillContainers = document.querySelectorAll('.profile-skills');
  const bannerEl = document.querySelector('.profile-banner');

  if (nameEl) nameEl.textContent = activeProfile.name;
  if (handleEl) handleEl.textContent = activeProfile.handle;
  if (statusEl) statusEl.textContent = activeProfile.status;
  if (bioEl) bioEl.textContent = activeProfile.bio;
  if (sidebarName) sidebarName.textContent = PROFILE.name;
  if (sidebarHandle) sidebarHandle.textContent = PROFILE.handle;
  if (stats && stats.length >= 3) {
    stats[0].textContent = activeProfile === PROFILE ? POSTS.length : '0';
    stats[1].textContent = activeProfile.followers;
    stats[2].textContent = activeProfile.following;
  }

  if (bannerEl) {
    if (activeProfile.banner) {
      bannerEl.style.backgroundImage = `url('${activeProfile.banner}')`;
      bannerEl.style.backgroundSize = 'cover';
      bannerEl.style.backgroundPosition = 'center';
    } else {
      bannerEl.style.backgroundImage = '';
    }
  }

  avatarEls.forEach((el) => {
    el.innerHTML = getAvatarHTML(activeProfile.avatar);
  });

  skillContainers.forEach((container) => {
    renderProfileSkills(container, activeProfile);
  });
}

function renderProfileSkills(container, profile = getActiveProfile()) {
  if (!container) return;
  container.innerHTML = profile.skills.length
    ? profile.skills.map((skill) => `<span class="profile-skill" style="font-size:12px;padding:4px 10px;display:inline-flex;align-items:center;gap:6px">${escapeHTML(skill)}</span>`).join('')
    : '<div style="font-size:13px;color:var(--text3)">Belum ada skill</div>';
}

function openProfileEditor() {
  renderProfileEditModal();
  openModal('modal-edit-profile');
}

function renderProfileEditModal() {
  currentProfileEditSection = 'basic';
  const nameInput = document.getElementById('profile-name-input');
  const handleInput = document.getElementById('profile-handle-input');
  const statusInput = document.getElementById('profile-status-input');
  const bioInput = document.getElementById('profile-bio-input');
  const companyInput = document.getElementById('profile-company-input');
  const locationInput = document.getElementById('profile-location-input');
  const joinedDisplay = document.getElementById('profile-joined-display');
  const bannerInput = document.getElementById('profile-banner-input');
  const avatarInput = document.getElementById('profile-avatar-input');
  const tagContainer = document.getElementById('profile-skill-tags');

  if (nameInput) nameInput.value = PROFILE.name;
  if (handleInput) handleInput.value = PROFILE.handle;
  if (statusInput) statusInput.value = PROFILE.status || '';
  if (bioInput) bioInput.value = PROFILE.bio;
  if (companyInput) companyInput.value = PROFILE.company;
  if (locationInput) locationInput.value = PROFILE.location;
  if (joinedDisplay) joinedDisplay.textContent = PROFILE.joined || getCurrentRTPDate();
  if (bannerInput) bannerInput.value = '';
  if (avatarInput) avatarInput.value = '';
  const currentBioEl = document.getElementById('profile-current-bio');
  const bannerPreview = document.getElementById('profile-banner-preview');
  const avatarPreview = document.getElementById('profile-avatar-preview');

  profileEditDraft = { banner: PROFILE.banner, avatar: PROFILE.avatar };

  if (currentBioEl) currentBioEl.textContent = PROFILE.bio || 'Belum ada bio saat ini';
  if (bannerPreview) {
    if (PROFILE.banner) {
      bannerPreview.style.backgroundImage = `url('${PROFILE.banner}')`;
      bannerPreview.textContent = '';
    } else {
      bannerPreview.style.backgroundImage = '';
      bannerPreview.textContent = 'Upload banner 1500×500';
    }
  }
  if (avatarPreview) {
    if (profileEditDraft.avatar) {
      avatarPreview.innerHTML = `<img src="${profileEditDraft.avatar}" alt="Avatar">`;
    } else {
      avatarPreview.textContent = '?';
    }
  }
  if (tagContainer) {
    tagContainer.innerHTML = PROFILE.skills.map((skill) => `<div class="skill-tag">${skill} <button onclick="removeSkill(this)">×</button></div>`).join('');
  }
  switchProfileEditSection(currentProfileEditSection);
}

function setProfileStatusPreset(value) {
  const statusInput = document.getElementById('profile-status-input');
  if (statusInput) statusInput.value = value;
}

function getCurrentRTPDate() {
  const now = new Date();
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const day = String(now.getDate()).padStart(2, '0');
  const monthName = months[now.getMonth()];
  const year = now.getFullYear();
  return `${day} ${monthName} ${year}`;
}

function switchProfileEditSection(section, el) {
  currentProfileEditSection = section;
  document.querySelectorAll('.modal-window-nav-item').forEach((button) => button.classList.toggle('active', button.dataset.section === section));
  document.querySelectorAll('.profile-edit-section').forEach((sectionEl) => {
    sectionEl.classList.toggle('active', sectionEl.dataset.section === section);
  });
}

function saveProfileEdits() {
  const nameInput = document.getElementById('profile-name-input');
  const handleInput = document.getElementById('profile-handle-input');
  const statusInput = document.getElementById('profile-status-input');
  const bioInput = document.getElementById('profile-bio-input');
  const companyInput = document.getElementById('profile-company-input');
  const locationInput = document.getElementById('profile-location-input');
  const skillTags = document.querySelectorAll('#profile-skill-tags .skill-tag');

  PROFILE.name = nameInput ? nameInput.value.trim() || PROFILE.name : PROFILE.name;
  PROFILE.handle = handleInput ? handleInput.value.trim() || PROFILE.handle : PROFILE.handle;
  PROFILE.status = statusInput ? statusInput.value.trim() || PROFILE.status : PROFILE.status;
  PROFILE.bio = bioInput ? bioInput.value.trim() : PROFILE.bio;
  PROFILE.company = companyInput ? companyInput.value.trim() : PROFILE.company;
  PROFILE.location = locationInput ? locationInput.value.trim() : PROFILE.location;
  PROFILE.joined = PROFILE.joined || getCurrentRTPDate();
  PROFILE.banner = profileEditDraft.banner;
  PROFILE.avatar = profileEditDraft.avatar;
  PROFILE.skills = Array.from(skillTags).map((tag) => tag.textContent.replace('×', '').trim()).filter(Boolean);

  renderProfile();
  renderProfilePosts();
  closeModal('modal-edit-profile');
  toast('Profil berhasil diperbarui');
}

function handleProfileBannerUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      if (img.width > 1500 || img.height > 500) {
        toast('Ukuran banner maksimal 1500×500');
        return;
      }
      profileEditDraft.banner = e.target.result;
      const preview = document.getElementById('profile-banner-preview');
      if (preview) {
        preview.style.backgroundImage = `url('${profileEditDraft.banner}')`;
        preview.textContent = '';
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleProfileAvatarUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    profileEditDraft.avatar = e.target.result;
    const preview = document.getElementById('profile-avatar-preview');
    if (preview) {
      preview.innerHTML = `<img src="${profileEditDraft.avatar}" alt="Avatar">`;
    }
  };
  reader.readAsDataURL(file);
}

function addProfileSkill() {
  const input = document.getElementById('profile-skill-input');
  const value = input ? input.value.trim() : '';
  if (!value) return;
  const container = document.getElementById('profile-skill-tags');
  if (!container) return;
  const tag = document.createElement('div');
  tag.className = 'skill-tag';
  tag.innerHTML = `${value} <button onclick="removeSkill(this)">×</button>`;
  container.appendChild(tag);
  input.value = '';
}

function postHTML(p) {
  return `<div class="post-card" id="post-${p.id}" onclick="openPostDetail(event, ${p.id})">
    <div class="post-header">
      <div class="avatar" style="width:40px;height:40px;font-size:14px">${getAvatarHTML(p.avatar)}</div>
      <div class="post-meta">
        <span class="post-name">${p.name}</span>
        <span class="post-handle" style="margin-left:6px">${p.handle}</span>
        <span class="post-time" style="margin-left:6px">· ${p.time}</span>
        <div style="margin-top:4px">${typeBadge(p.type)}</div>
      </div>
    </div>
    ${p.title ? `<div class="post-title" style="font-weight:700;margin:14px 0 8px">${p.title}</div>` : ''}
    <div class="post-content" style="white-space:pre-line">${p.content}</div>
    <div class="post-actions">
      <button class="action-btn ${p.liked ? 'liked' : ''}" onclick="toggleLike(${p.id}, this)">
        ${p.liked ? '❤️' : '🤍'} <span>${p.likes}</span>
      </button>
      <button class="action-btn" onclick="toast('Komentar dibuka')">💬 ${p.comments}</button>
      <button class="action-btn" onclick="openShareMenu(event, ${p.id})">🔗 Bagikan</button>
      <button class="action-btn" onclick="toast('Post disimpan!')">🔖 Simpan</button>
    </div>
  </div>`;
}

let currentShareLink = '';

function toggleLike(id, btn) {
  const p = POSTS.find((x) => x.id === id);
  if (!p) return;
  p.liked = !p.liked;
  p.likes += p.liked ? 1 : -1;
  btn.className = `action-btn ${p.liked ? 'liked' : ''}`;
  btn.innerHTML = `${p.liked ? '❤️' : '🤍'} <span>${p.likes}</span>`;
  if (p.liked) toast('Post disukai! ❤️');
}

function openPostDetail(event, id) {
  if (event.target.closest('.action-btn')) return;
  lastAppTab = currentAppTab;
  switchTab('post-detail');
  renderPostDetail(id);
}

function renderPostDetail(id) {
  const p = POSTS.find((x) => x.id === id);
  const container = document.getElementById('post-detail-container');
  if (!container) return;
  if (!p) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-title">Post tidak ditemukan</div><div class="empty-sub">Coba kembali ke halaman utama.</div></div>`;
    return;
  }
  container.innerHTML = `
    <div class="post-detail-card">
      <div class="post-header">
        <div class="avatar" style="width:48px;height:48px;font-size:16px">${getAvatarHTML(p.avatar)}</div>
        <div class="post-meta">
          <span class="post-name">${p.name}</span>
          <span class="post-handle" style="margin-left:6px">${p.handle}</span>
          <span class="post-time" style="margin-left:6px">· ${p.time}</span>
          <div style="margin-top:6px">${typeBadge(p.type)}</div>
        </div>
      </div>
      ${p.title ? `<div class="post-title" style="font-weight:700;margin:16px 0 10px">${p.title}</div>` : ''}
      <div class="post-content" style="white-space:pre-line">${p.content}</div>
      <div class="post-actions" style="margin-top:18px">
        <button class="action-btn ${p.liked ? 'liked' : ''}" onclick="toggleLike(${p.id}, this)">
          ${p.liked ? '❤️' : '🤍'} <span>${p.likes}</span>
        </button>
        <button class="action-btn" onclick="toast('Komentar dibuka')">💬 ${p.comments}</button>
        <button class="action-btn" onclick="openShareMenu(event, ${p.id})">🔗 Bagikan</button>
        <button class="action-btn" onclick="toast('Post disimpan!')">🔖 Simpan</button>
      </div>
    </div>`;
}

function closePostDetail() {
  switchTab(lastAppTab && lastAppTab !== 'post-detail' ? lastAppTab : 'home');
}

function openShareMenu(event, id) {
  event.stopPropagation();
  const popup = document.getElementById('share-popup');
  if (!popup) return;
  currentShareLink = `${window.location.href.split('#')[0]}#post-${id}`;
  popup.style.display = 'flex';
}

function closeSharePopup() {
  const popup = document.getElementById('share-popup');
  if (popup) popup.style.display = 'none';
  currentShareLink = '';
}

function copyShareLink() {
  if (!currentShareLink) return;
  navigator.clipboard.writeText(currentShareLink).then(() => {
    toast('Link post disalin ke clipboard');
    closeSharePopup();
  }).catch(() => {
    toast('Gagal menyalin link');
  });
}

function renderExplore(filter) {
  const map = {
    resource: 'Resource',
    showcase: 'Showcase',
    commission: 'Open Commission'
  };
  const filtered = filter === 'trending' ? POSTS : POSTS.filter((p) => p.type === map[filter]);
  const container = document.getElementById('explore-content');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><div class="empty-title">Belum ada konten</div><div class="empty-sub">Jelajahi nanti setelah ada yang berbagi</div></div>`;
  } else {
    container.innerHTML = filtered.map((p) => postHTML(p)).join('');
  }
}

function switchExplore(name, el) {
  document.querySelectorAll('#tab-explore .tab').forEach((t) => t.classList.remove('active'));
  if (el) el.classList.add('active');
  renderExplore(name);
}

function renderSearch() {
  const skillsEl = document.getElementById('trending-skills');
  if (skillsEl) {
    skillsEl.innerHTML = SKILLS_TRENDING.length
      ? SKILLS_TRENDING.map((s) => `
        <div class="trending-tag" onclick="toast('Mencari skill: ${s}')">
          <div><div class="trending-tag-name">#${s.replace(/\s/g, '')}</div><div style="font-size:12px;color:var(--text3)">${s}</div></div>
          <div class="trending-tag-count">0 post</div>
        </div>`).join('')
      : `<div class="empty-state" style="padding:20px"><div class="empty-icon">🏷️</div><div class="empty-sub">Belum ada skill populer</div></div>`;
  }

  const usersEl = document.getElementById('suggested-users');
  if (usersEl) {
    usersEl.innerHTML = USERS.length
      ? USERS.slice(0, 3).map((u) => userResultHTML(u)).join('')
      : `<div class="empty-state" style="padding:20px"><div class="empty-icon">👥</div><div class="empty-sub">Belum ada pengguna lain</div></div>`;
  }
}

async function handleSearch(q) {
  const res = document.getElementById('search-results');
  if (!res) return;
  if (!q) {
    renderSearch();
    return;
  }

  try {
    const response = await fetch(`${BACKEND_URL}/api/users?search=${encodeURIComponent(q)}&limit=20`);
    if (!response.ok) throw new Error('Gagal mencari pengguna');
    const results = await response.json();

    if (!Array.isArray(results) || results.length === 0) {
      res.innerHTML = `<div style="padding:12px 20px;font-size:12px;color:var(--text3)">Hasil untuk "<strong style="color:var(--text1)">${q}</strong>"</div>
        <div class="empty-state"><div class="empty-icon">🔍</div><div class="empty-title">Tidak ada hasil</div><div class="empty-sub">Coba kata kunci lain</div></div>`;
      return;
    }

    const mapped = results.map((u) => ({
      ...u,
      handle: u.username ? `@${u.username}` : u.email ? `@${u.email.split('@')[0]}` : '@pengguna',
      bio: u.bio || (u.badges && u.badges.length ? u.badges.join(' • ') : ''),
      skills: u.skills || [],
      avatar: u.avatar_url || (u.name ? u.name.charAt(0).toUpperCase() : '?'),
      following: false,
    }));

    res.innerHTML = `<div style="padding:12px 20px;font-size:12px;color:var(--text3)">Hasil untuk "<strong style="color:var(--text1)">${q}</strong>"</div>` + mapped.map((u) => userResultHTML(u)).join('');
  } catch (err) {
    console.error(err);
    res.innerHTML = `<div style="padding:12px 20px;font-size:12px;color:var(--text3)">Terjadi kesalahan saat mencari pengguna</div>`;
  }
}

function userResultHTML(u) {
  const username = u.username || (u.handle ? u.handle.replace(/^@/, '') : 'pengguna');
  return `<div class="user-result" onclick="openUserProfile('${username}')">
    <div class="avatar" style="width:44px;height:44px;font-size:16px">${getAvatarHTML(u.avatar)}</div>
    <div class="user-result-info">
      <div class="user-result-name">${u.name}</div>
      <div class="user-result-handle">${u.handle}</div>
    </div>
    <button class="btn btn-sm ${u.following ? 'btn-following' : 'btn-follow'}" onclick="event.stopPropagation(); toggleFollow(this,'${u.handle}')">${u.following ? 'Following' : 'Follow'}</button>
  </div>`;
}

function toggleFollow(btn, handle) {
  const u = USERS.find((x) => x.handle === handle);
  if (!u) {
    toast('Pengguna tidak ditemukan');
    return;
  }
  u.following = !u.following;
  btn.className = `btn btn-sm ${u.following ? 'btn-following' : 'btn-follow'}`;
  btn.textContent = u.following ? 'Following' : 'Follow';
  toast(u.following ? `Mengikuti ${handle}` : `Berhenti mengikuti ${handle}`);
}

function renderNotifications() {
  const el = document.getElementById('notif-list');
  if (!el) return;
  if (NOTIFS.length === 0) {
    el.innerHTML = `<div class="empty-state">
      <div class="empty-icon">🔔</div>
      <div class="empty-title">Belum ada notifikasi</div>
      <div class="empty-sub">Saat ada aktivitas, akan muncul di sini</div>
    </div>`;
  } else {
    el.innerHTML = NOTIFS.map((n) => `
      <div class="notif-item ${n.read ? '' : 'unread'}" onclick="markRead(${n.id}, this)">
        <div class="notif-icon ${n.type}">${n.icon}</div>
        <div style="flex:1">
          <div class="notif-text">${n.text}</div>
          <div class="notif-time">${n.time}</div>
        </div>
        ${n.read ? '' : `<div class="notif-unread-dot"></div>`}
      </div>`).join('');
  }
}

function markRead(id, el) {
  const n = NOTIFS.find((x) => x.id === id);
  if (n) n.read = true;
  el.classList.remove('unread');
  const unreadDot = el.querySelector('.notif-unread-dot');
  if (unreadDot) unreadDot.remove();
}

function markAllRead() {
  NOTIFS.forEach((n) => (n.read = true));
  renderNotifications();
  toast('Semua notifikasi ditandai dibaca');
}

function switchProfileTab(tab, el) {
  currentProfileTab = tab;
  document.querySelectorAll('#tab-profile .tab').forEach((t) => t.classList.remove('active'));
  if (el) el.classList.add('active');
  renderProfileTab(tab);
}

function renderProfilePosts() {
  renderProfileTab(currentProfileTab);
}

function renderProfileTab(tab) {
  const el = document.getElementById('profile-tab-content');
  if (!el) return;
  const activeProfile = getActiveProfile();

  if (tab === 'posts') {
    el.innerHTML = POSTS.length === 0
      ? `<div class="empty-state"><div class="empty-icon">📝</div><div class="empty-title">Belum ada postingan</div><div class="empty-sub">Posting karya atau ilmu pertamamu</div></div>`
      : POSTS.slice(0, 3).map((p) => postHTML(p)).join('');
  } else if (tab === 'portfolio') {
    el.innerHTML = PORTFOLIOS.length === 0
      ? `<div style="padding:16px 20px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:13px;color:var(--text2)">0 project</span><button class="btn btn-primary btn-sm" onclick="openModal('modal-portfolio')">+ Tambah Project</button></div><div class="empty-state" style="padding:30px"><div class="empty-icon">🖼️</div><div class="empty-title">Belum ada portfolio</div><div class="empty-sub">Tambah project pertamamu</div></div>`
      : `<div style="padding:16px 20px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:13px;color:var(--text2)">${PORTFOLIOS.length} project</span><button class="btn btn-primary btn-sm" onclick="openModal('modal-portfolio')">+ Tambah Project</button></div><div class="portfolio-grid">${PORTFOLIOS.map((p) => `
        <div class="portfolio-card" onclick="toast('Membuka project: ${p.title}')"><div class="portfolio-thumb">${p.emoji}</div><div class="portfolio-info"><div class="portfolio-title">${p.title}</div><div class="portfolio-desc">${p.desc}</div></div></div>`).join('')}</div>`;
  } else {
    const sections = [];
    if (activeProfile.status) {
      sections.push(`<div style="margin-bottom:20px"><div style="font-size:12px;color:var(--text3);margin-bottom:4px">STATUS</div><div style="font-size:14px">${activeProfile.status}</div></div>`);
    }
    if (activeProfile.company) {
      sections.push(`<div style="margin-bottom:20px"><div style="font-size:12px;color:var(--text3);margin-bottom:4px">INSTANSI</div><div style="font-size:14px">${activeProfile.company}</div></div>`);
    }
    if (activeProfile.location) {
      sections.push(`<div style="margin-bottom:20px"><div style="font-size:12px;color:var(--text3);margin-bottom:4px">LOKASI</div><div style="font-size:14px">📍 ${activeProfile.location}</div></div>`);
    }
    if (activeProfile.joined) {
      sections.push(`<div style="margin-bottom:20px"><div style="font-size:12px;color:var(--text3);margin-bottom:4px">BERGABUNG</div><div style="font-size:14px">${activeProfile.joined}</div></div>`);
    }
    if (activeProfile.skills.length) {
      sections.push(`<div><div style="font-size:12px;color:var(--text3);margin-bottom:8px">KATEGORI</div><div class="profile-skills"></div></div>`);
    }
    el.innerHTML = `<div style="padding:20px">${sections.join('')}</div>`;
  }
  renderProfile(activeProfile);
}

function selectType(el, type) {
  if (currentType === type) {
    currentType = '';
    document.querySelectorAll('.post-type-btn').forEach((b) => b.classList.remove('selected'));
    return;
  }
  currentType = type;
  document.querySelectorAll('.post-type-btn').forEach((b) => b.classList.remove('selected'));
  el.classList.add('selected');
}

function handleMediaBrowse(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  postFiles = files;
  renderDropzoneFiles();
}

function handleDragOver(event) {
  event.preventDefault();
  const dropzone = document.getElementById('post-dropzone');
  if (dropzone) dropzone.classList.add('drag-over');
}

function handleDragLeave(event) {
  event.preventDefault();
  const dropzone = document.getElementById('post-dropzone');
  if (dropzone) dropzone.classList.remove('drag-over');
}

function handleDrop(event) {
  event.preventDefault();
  const dropzone = document.getElementById('post-dropzone');
  if (dropzone) dropzone.classList.remove('drag-over');
  const files = Array.from(event.dataTransfer.files || []);
  if (!files.length) return;
  postFiles = files;
  renderDropzoneFiles();
}

function renderDropzoneFiles() {
  const filesEl = document.getElementById('dropzone-files');
  if (!filesEl) return;
  if (!postFiles.length) {
    filesEl.innerHTML = '';
    return;
  }
  filesEl.innerHTML = postFiles.map((file) => `
    <div class="dropzone-file-item">
      <span>${file.name}</span>
      <span>${Math.round(file.size / 1024)} KB</span>
    </div>
  `).join('');
}

function submitPost() {
  const titleEl = document.getElementById('post-title-input');
  const captionEl = document.getElementById('post-caption');
  const typeSelect = document.getElementById('post-type-select');
  const title = titleEl ? titleEl.value.trim() : '';
  const caption = captionEl ? captionEl.value.trim() : '';
  const type = typeSelect ? typeSelect.value : '';

  if (!caption && !title) {
    toast('Tambahkan judul atau caption untuk postmu.');
    return;
  }

  const tags = caption.match(/#[A-Za-z0-9_]+/g) || ['#Tutorinah'];
  const newPost = {
    id: POSTS.length + 1,
    name: PROFILE.name,
    handle: PROFILE.handle,
    avatar: PROFILE.avatar,
    type,
    title,
    content: caption,
    hashtags: tags.slice(0, 4),
    media: postFiles.slice(),
    likes: 0,
    comments: 0,
    time: 'Baru saja',
    liked: false
  };
  POSTS.unshift(newPost);
  renderFeed();
  if (titleEl) titleEl.value = '';
  if (captionEl) captionEl.value = '';
  if (typeSelect) typeSelect.value = 'Discussion';
  postFiles = [];
  renderDropzoneFiles();
  closeModal('modal-create');
  toast('Post berhasil diterbitkan! 🎉');
}

function submitPortfolio() {
  PORTFOLIOS.push({ emoji: '🆕', title: 'Project Baru', desc: 'Deskripsi project' });
  closeModal('modal-portfolio');
  renderProfileTab('portfolio');
  toast('Project berhasil ditambahkan! ✨');
}

function handleSkillInput(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    addSkillFromBtn();
  }
}

function addSkillFromBtn() {
  const inp = document.getElementById('skill-inp');
  const v = inp ? inp.value.trim() : '';
  if (!v) return;
  const tag = document.createElement('div');
  tag.className = 'skill-tag';
  tag.innerHTML = `${v} <button onclick="removeSkill(this)">×</button>`;
  const tagsContainer = document.getElementById('skill-tags');
  if (tagsContainer) tagsContainer.appendChild(tag);
  if (inp) inp.value = '';
}

function removeSkill(btn) {
  btn.parentElement.remove();
}

window.addEventListener('DOMContentLoaded', async () => {
  await loadPageFragments();
  initTheme();
  initGoogleLogin();
  await loadLandingStats();

  document.querySelectorAll('.modal-overlay').forEach((o) => {
    o.addEventListener('click', (e) => {
      if (e.target === o) o.classList.remove('open');
    });
  });

  const savedProfile = loadUserProfile();
  await loadUsers();
  const profileHash = parseProfileHash();

  if (profileHash) {
    await openUserProfile(profileHash).catch(() => {
      showPage(savedProfile ? 'page-app' : 'page-landing');
    });
  } else if (savedProfile) {
    PROFILE.name = savedProfile.name;
    PROFILE.handle = savedProfile.email ? `@${savedProfile.email.split('@')[0]}` : PROFILE.handle;
    PROFILE.avatar = savedProfile.avatar;
    showPage('page-app');
  } else {
    showPage('page-landing');
  }

  document.body.classList.add('app-loaded');
  hideLoadingScreen();
});
