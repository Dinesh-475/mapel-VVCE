/* Synchronize shared profile labels with the server session, without trusting
 * editable localStorage profile values. When the API is unavailable, use a
 * harmless guest label so learning pages still render. */
document.addEventListener('DOMContentLoaded', hydrateGlobalProfile);

async function hydrateGlobalProfile() {
  let user = { name: 'Guest Learner', guest: true };
  try {
    const response = await fetch('/api/me', { credentials: 'same-origin' });
    if (response.ok) user = (await response.json()).user || user;
  } catch (_) { /* Leave the generic guest profile visible while offline. */ }

  const name = String(user.name || 'Guest Learner').slice(0, 80);
  const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}&backgroundColor=c0aede`;
  const signinCard = document.getElementById('sidebarSigninCard');
  if (signinCard) {
    signinCard.replaceChildren();
    const row = document.createElement('div');
    row.className = 'global-profile-row';
    const image = document.createElement('img');
    image.src = avatar; image.alt = ''; image.width = 40; image.height = 40;
    image.style.cssText = 'border-radius:50%;object-fit:cover;background:#e5e7eb';
    const details = document.createElement('div');
    const title = document.createElement('h4'); title.textContent = name;
    const subtitle = document.createElement('p'); subtitle.textContent = user.guest ? 'Guest learner' : (user.role || 'Learner');
    details.append(title, subtitle); row.append(image, details); signinCard.append(row);
    if (user.guest) {
      const login = document.createElement('a'); login.href = '/login'; login.textContent = 'Sign in'; login.className = 'global-profile-login';
      signinCard.append(login);
    }
  }

  const dyslexiaAvatar = document.querySelector('.user-profile .avatar');
  const dyslexiaName = document.querySelector('.user-info h4');
  const dyslexiaLevel = document.querySelector('.user-info p');
  const greeting = document.querySelector('.greeting-text h1');
  if (dyslexiaAvatar) { dyslexiaAvatar.src = avatar; dyslexiaAvatar.alt = `${name} profile`; dyslexiaAvatar.style.visibility = 'visible'; }
  if (dyslexiaName) dyslexiaName.textContent = name;
  if (dyslexiaLevel) dyslexiaLevel.textContent = user.guest ? 'Guest learner' : (user.role || 'Learner');
  if (greeting) { greeting.replaceChildren(document.createTextNode(`Hi ${name}! `)); const wave = document.createElement('span'); wave.className = 'wave'; wave.textContent = '👋'; greeting.append(wave); }
}
