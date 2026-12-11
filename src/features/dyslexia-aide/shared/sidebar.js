(() => {
  "use strict";

  const sidebar = document.querySelector("[data-dyslexia-sidebar]");
  if (!sidebar) return;

  const readStorage = (key, fallback = "") => {
    try { return localStorage.getItem(key) || fallback; }
    catch (_) { return fallback; }
  };
  const featureBase = "/features/dyslexia-aide";
  const routes = { home: "/home", "reading-assistant": "/read", "visual-story": "/story", "mind-mapping": "/mindmap", "phonics-learning": "/phonics", games: "/games", "audio-learning": "/audio", "text-to-speech": "/speak", "writing-helper": "/write", settings: "/settings", progress: "/progress", neurolens: "/neuro", screening: "/screen" };
  const shortPages = { "/home": "home", "/read": "reading-assistant", "/story": "visual-story", "/mindmap": "mind-mapping", "/phonics": "phonics-learning", "/games": "games", "/audio": "audio-learning", "/speak": "text-to-speech", "/write": "writing-helper", "/settings": "settings", "/neuro": "neurolens" };
  const page = shortPages[location.pathname.replace(/\/$/, "")] || location.pathname.match(/\/features\/dyslexia-aide\/([^/]+)/)?.[1] || "home";
  const isProgressDashboard = location.pathname === "/progress" || location.pathname.includes("/progress-dashboard/");
  const activePage = isProgressDashboard ? "progress" :
    ["text-to-speech", "writing-helper"].includes(page) ? "reading-assistant" : page;

  const links = [
    ["home", "ph-fill ph-house", "Home"],
    ["reading-assistant", "ph ph-book-open-text", "Reading Assistant"],
    ["screening", "ph ph-sparkle", "Reading Check-in"],
    ["visual-story", "ph ph-film-strip", "Visual Story Mode"],
    ["mind-mapping", "ph ph-share-network", "Mind Mapping"],
    ["phonics-learning", "ph ph-text-aa", "Phonics Learning"],
    ["games", "ph ph-game-controller", "Learning Games"],
    ["audio-learning", "ph ph-headphones", "Audio Learning"],
    ["progress", "ph ph-chart-bar", "Progress"],
    ["settings", "ph ph-gear", "Settings"],
  ];

  sidebar.classList.add("sidebar", "dyslexia-sidebar");
  sidebar.setAttribute("aria-label", "DyslexiAide navigation");
  sidebar.innerHTML = `
    <a href="${routes.home}" class="logo-container" aria-label="DyslexiAide Home">
      <span class="logo-icon" aria-hidden="true"><i class="ph-fill ph-heart"></i><i class="ph-fill ph-brain logo-brain"></i></span>
      <span class="logo-text"><h2>DyslexiAide</h2><p>Learn in your way</p></span>
    </a>
    <nav class="sidebar-nav" aria-label="Learning features">
      ${links.map(([slug, icon, label]) => {
        const href = routes[slug] || `${featureBase}/${slug}/`;
        return `<a href="${href}" class="nav-item${slug === activePage ? " active" : ""}"${slug === activePage ? ' aria-current="page"' : ""}><i class="${icon}" aria-hidden="true"></i><span>${label}</span></a>`;
      }).join("")}
    </nav>
    <section class="daily-goal" aria-label="Daily learning goal">
      <div class="goal-header"><span class="star-icon" aria-hidden="true">⭐</span><div><h4>Daily Goal</h4><p>Great start! 🎉</p></div></div>
      <div class="progress-circle" role="img" aria-label="Daily goal 70 percent complete">
        <svg viewBox="0 0 36 36" class="circular-chart" aria-hidden="true">
          <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          <path class="circle" stroke-dasharray="70, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          <text x="18" y="20.35" class="percentage">70%</text>
        </svg>
      </div>
      <p class="goal-text">21 / 30 min</p>
      <a class="btn-progress" href="${routes.progress}">View Progress</a>
    </section>
    <div class="user-profile">
      <img class="avatar" data-sidebar-avatar alt="User avatar" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav&backgroundColor=c0aede">
      <div class="user-info"><h4 data-sidebar-name>Aarav</h4><p>Level <span data-sidebar-level>4</span> <i class="ph-fill ph-star" aria-hidden="true"></i></p></div>
    </div>
    <blockquote class="motivation-quote"><p>Every small step you take today, brings you closer to something big tomorrow. ✨</p></blockquote>
  `;

  const savedName = "Guest Learner";
  const savedLevel = "Learner";
  const seed = encodeURIComponent(savedName);
  const avatar = sidebar.querySelector("[data-sidebar-avatar]");
  avatar.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=c0aede`;
  sidebar.querySelector("[data-sidebar-name]").textContent = savedName;
  sidebar.querySelector("[data-sidebar-level]").textContent = savedLevel;
  fetch("/api/me", { credentials: "same-origin" }).then((response) => response.ok ? response.json() : null).then((data) => {
    const user = data?.user;
    if (!user) return;
    const name = String(user.name || "Guest Learner").slice(0, 80);
    sidebar.querySelector("[data-sidebar-name]").textContent = name;
    sidebar.querySelector("[data-sidebar-level]").textContent = user.guest ? "Guest" : (user.role || "Learner");
    avatar.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}&backgroundColor=c0aede`;
  }).catch(() => {});

  const mobileNav = document.createElement("nav");
  mobileNav.className = "dyslexia-mobile-nav";
  mobileNav.id = "dyslexiaMobileNav";
  mobileNav.setAttribute("aria-label", "DyslexiAide mobile navigation");
  const mobileLinks = [
    ["home", "ph-house", "Home", "home"],
    ["reading-assistant", "ph-book-open-text", "Learn", "visual-story", "mind-mapping", "phonics-learning", "audio-learning", "text-to-speech", "writing-helper"],
    ["games", "ph-game-controller", "Games", "games"],
    ["settings", "ph-user", "Profile", "settings", "progress"],
  ];
  mobileNav.innerHTML = mobileLinks.map(([slug, icon, label, ...activePages]) => {
    const active = [slug, ...activePages].includes(activePage);
    const href = routes[slug] || `${featureBase}/${slug}/`;
    return `<a href="${href}"${active ? ' class="active" aria-current="page"' : ""}><i class="ph ${icon}" aria-hidden="true"></i><span>${label}</span></a>`;
  }).join("");
  document.querySelectorAll(".bottom-nav").forEach((nav) => nav.remove());
  document.body.appendChild(mobileNav);

  function syncDyslexiaMode() {
    const enabled = document.body.classList.contains("dyslexia-mode") || document.body.classList.contains("dyslexic-font");
    sidebar.classList.toggle("is-dyslexia-mode", enabled);
  }
  const persistedMode = readStorage("dyslexiaMode");
  if (persistedMode === "true") document.body.classList.add("dyslexia-mode");
  syncDyslexiaMode();
  new MutationObserver(syncDyslexiaMode).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("storage", (event) => {
    if (event.key !== "dyslexiaMode") return;
    document.body.classList.toggle("dyslexia-mode", event.newValue === "true");
    syncDyslexiaMode();
  });
})();
