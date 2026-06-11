let VIEWED_PROFILE = null;

async function fetchUserProfileByUsername(username) {
  if (!username) {
    throw new Error('Username tidak boleh kosong');
  }

  const response = await fetch(`${BACKEND_URL}/api/profiles/${encodeURIComponent(username)}`);
  if (!response.ok) {
    throw new Error('Profil pengguna tidak ditemukan');
  }
  return await response.json();
}

async function viewUserProfile(username) {
  try {
    const data = await fetchUserProfileByUsername(username);
    VIEWED_PROFILE = {
      name: data.name || 'Pengguna',
      handle: data.username ? `@${data.username}` : '@pengguna',
      status: data.status || '✨ Belum diatur',
      bio: data.bio || 'Tidak ada bio tersedia.',
      company: data.company || '',
      location: data.location || '',
      joined: data.created_at ? new Date(data.created_at).toLocaleDateString('id-ID') : '',
      skills: data.skills || [],
      avatar: data.avatar_url || (data.name ? data.name.charAt(0).toUpperCase() : '?'),
      banner: data.avatar_url || null,
      followers: data.followers || 0,
      following: data.following || 0,
    };
    showPage('page-app');
    renderViewedProfile(VIEWED_PROFILE);
    const profileNav = document.querySelector('.nav-item[data-tab="profile"]');
    switchTab('profile', profileNav);
    toast(`Menampilkan profil ${VIEWED_PROFILE.handle}`);
  } catch (err) {
    console.error(err);
    toast(err.message || 'Gagal memuat profil pengguna');
  }
}

async function openRegisteredProfile(username) {
  if (!username) {
    throw new Error('Username tidak boleh kosong');
  }
  const normalized = username.startsWith('@') ? username.slice(1) : username;
  const result = await viewUserProfile(normalized);
  if (window && window.location) {
    window.location.hash = `#profile/${normalized}`;
  }
  return result;
}

async function openUserProfile(username) {
  return openRegisteredProfile(username);
}

function renderViewedProfile(profile) {
  if (!profile) return;
  VIEWED_PROFILE = profile;
  if (typeof renderProfile === 'function') {
    renderProfile(profile);
  }
}
