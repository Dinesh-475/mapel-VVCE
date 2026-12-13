'use strict';

const root = document.body;
const header = document.getElementById('siteHeader');
const showcase = document.getElementById('showcase');
const stage = document.getElementById('appStage');
const dyslexiaToggle = document.getElementById('dyslexiaToggle');
const themeToggle = document.getElementById('themeToggle');
const demoDyslexia = document.getElementById('demoDyslexia');
const demoDashboard = document.getElementById('demoDashboard');
const pauseMotion = document.getElementById('pauseMotion');
const range = document.getElementById('compareRange');
const compareAfter = document.getElementById('compareAfter');
const compareHandle = document.querySelector('.compare-handle');
const progressDots = [...document.querySelectorAll('.showcase-progress span')];

function setDyslexia(active) {
  root.classList.toggle('dyslexia', active);
  if (dyslexiaToggle) {
    dyslexiaToggle.setAttribute('aria-pressed', String(active));
    dyslexiaToggle.innerHTML = active ? 'Aa <span>Standard reading</span>' : 'Aa <span>Dyslexia Mode</span>';
  }
}

function updateComparison() {
  if (!range || !compareAfter || !compareHandle) return;
  const value = range.value;
  compareAfter.style.width = `${value}%`;
  compareHandle.style.left = `calc(${value}% - 18px)`;
}

function updateShowcase() {
  if (!showcase || !stage) return;
  const rect = showcase.getBoundingClientRect();
  const scrollable = Math.max(1, showcase.offsetHeight - window.innerHeight);
  const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
  stage.style.setProperty('--progress', progress.toFixed(3));
  stage.classList.toggle('complete', progress > 0.78);
  const activeStep = Math.min(5, Math.floor(progress * 6));
  progressDots.forEach((dot, index) => dot.classList.toggle('active', index <= activeStep));
}

dyslexiaToggle?.addEventListener('click', () => setDyslexia(!root.classList.contains('dyslexia')));

themeToggle?.addEventListener('click', () => {
  const isDark = root.classList.toggle('dark');
  themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  themeToggle.innerHTML = isDark ? '☀' : '☾';
});

demoDyslexia?.addEventListener('click', () => {
  if (!demoDashboard) return;
  const active = !demoDashboard.classList.contains('demo-dyslexic');
  demoDashboard.classList.toggle('demo-dyslexic', active);
  demoDyslexia.setAttribute('aria-pressed', String(active));
});

pauseMotion?.addEventListener('click', () => {
  const paused = root.classList.toggle('motion-paused');
  pauseMotion.textContent = paused ? 'Resume animations' : 'Pause animations';
  pauseMotion.setAttribute('aria-pressed', String(paused));
});

range?.addEventListener('input', updateComparison);

document.getElementById('compareToggle')?.addEventListener('click', () => {
  document.getElementById('comparison')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

const observer = new IntersectionObserver(
  (entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('in-view');
  }),
  { threshold: 0.14 }
);
document.querySelectorAll('.reveal, .steps').forEach((element) => observer.observe(element));

// Interactive Dyslexia Perspective toggle
const lensToggle = document.getElementById('dyslexiaLensToggle');
const lensCard = document.getElementById('lensSampleCard');
const lensStatus = document.getElementById('lensStatus');
if (lensToggle && lensCard) {
  lensToggle.addEventListener('click', () => {
    const simulated = lensCard.classList.toggle('is-simulating');
    lensToggle.setAttribute('aria-pressed', String(simulated));
    lensToggle.innerHTML = simulated
      ? '<i class="ph ph-sparkle" aria-hidden="true"></i><span>Restore Standard View</span>'
      : '<i class="ph ph-eye" aria-hidden="true"></i><span>Simulate Dyslexia View</span>';
    if (lensStatus) {
      lensStatus.innerHTML = simulated
        ? 'Showing: <b>Dyslexia Drift Simulation</b>'
        : 'Showing: <b>MAPLE Clarity Mode</b>';
    }
  });
}

// Interactive Communication Bridge phrase preview
const bridgeButtons = [...document.querySelectorAll('.bridge-phrase-btn')];
const bridgePatientText = document.getElementById('bridgePatientText');
const bridgeDoctorReply = document.getElementById('bridgeDoctorReply');
if (bridgeButtons.length && bridgePatientText && bridgeDoctorReply) {
  bridgeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      bridgeButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      bridgePatientText.classList.remove('bridge-swap');
      bridgeDoctorReply.classList.remove('bridge-swap');
      void bridgePatientText.offsetWidth;
      bridgePatientText.textContent = `“${btn.dataset.text || ''}”`;
      bridgeDoctorReply.textContent = btn.dataset.reply || '';
      bridgePatientText.classList.add('bridge-swap');
      bridgeDoctorReply.classList.add('bridge-swap');
    });
  });
}

let scrollRaf = 0;
window.addEventListener('scroll', () => {
  if (scrollRaf) return;
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0;
    header?.classList.toggle('scrolled', window.scrollY > 32);
    updateShowcase();
  });
}, { passive: true });

updateComparison();
updateShowcase();
