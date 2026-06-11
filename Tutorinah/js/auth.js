const GOOGLE_CLIENT_ID = '364101208120-vrbaa9hl9eb5raqriqeni1cl4rog2fg5.apps.googleusercontent.com';
const BACKEND_URL = window.location.origin;
const AUTH_TOKEN_STORAGE_KEY = 'tutorinah_auth_token';
const AUTH_USER_STORAGE_KEY = 'tutorinah_user_profile';

function saveAuthToken(token) {
  localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
}

function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

function saveUserProfile(profile) {
  localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(profile));
  currentUser = profile;
}

function loadUserProfile() {
  const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function decodeJwtPayload(token) {
  if (!token) return null;
  const base64Payload = token.split('.')[1];
  if (!base64Payload) return null;
  const padded = base64Payload.padEnd(base64Payload.length + ((4 - base64Payload.length % 4) % 4), '=');
  const json = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(json);
}

function buildGoogleProfile(payload) {
  return {
    name: payload.name || 'Pengguna',
    email: payload.email || '',
    avatar: payload.picture || '?',
  };
}

function updateProfileFromGoogle(profile) {
  saveUserProfile(profile);
  PROFILE.name = profile.name;
  PROFILE.handle = profile.email ? `@${profile.email.split('@')[0]}` : PROFILE.handle;
  PROFILE.avatar = profile.avatar;
  PROFILE.bio = '';
  PROFILE.status = '✨ Belum diatur';
  PROFILE.company = '';
  PROFILE.location = '';
  PROFILE.skills = [];
  PROFILE.banner = null;
}

function startGoogleLogin() {
  if (!window.google?.accounts?.id) {
    toast('Google auth belum siap. Tunggu beberapa detik lalu coba lagi.');
    return;
  }
  window.google.accounts.id.prompt();
}

function handleGoogleCredentialResponse(response) {
  if (!response?.credential) {
    toast('Login Google gagal. Silakan coba lagi.');
    return;
  }

  const payload = decodeJwtPayload(response.credential);
  if (!payload) {
    toast('Tidak dapat membaca data login Google.');
    return;
  }

  const profile = buildGoogleProfile(payload);
  updateProfileFromGoogle(profile);
  loginWithGoogleToken(response.credential);
}

async function loginWithGoogleToken(idToken) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: idToken }),
    });

    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.detail || 'Login backend gagal');
    }

    const data = await res.json();
    saveAuthToken(data.access_token);
    showPage('page-onboarding');
    toast('Berhasil masuk dengan Google. Lengkapi profilmu dulu.');
  } catch (err) {
    console.error(err);
    toast(err.message || 'Login backend gagal');
  }
}

function initGoogleLogin() {
  const tryInit = () => {
    if (window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse,
        ux_mode: 'popup',
      });
      return;
    }
    setTimeout(tryInit, 100);
  };
  tryInit();
}
