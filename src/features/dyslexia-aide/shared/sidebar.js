(() => {
  "use strict";

  if (!window.MapleI18n && !document.querySelector('script[src*="maple-i18n.js"]')) {
    const s = document.createElement("script");
    s.src = "/@shared/ui/maple-i18n.js";
    s.defer = true;
    document.head.appendChild(s);
  }

  const sidebar = document.querySelector("[data-dyslexia-sidebar]");
  if (!sidebar) return;

  const readStorage = (key, fallback = "") => {
    try { return localStorage.getItem(key) || fallback; }
    catch (_) { return fallback; }
  };
  const featureBase = "/features/dyslexia-aide";
  const routes = { home: "/home", "reading-assistant": "/read", "visual-story": "/story", "mind-mapping": "/mindmap", "phonics-learning": "/phonics", games: "/games", "audio-learning": "/audio", "text-to-speech": "/speak", "writing-helper": "/write", settings: "/settings", progress: "/progress", neurolens: "/neuro", screening: "/screen", comfort: "/screen/comfort", tasks: "/tasks" };
  const shortPages = { "/home": "home", "/read": "reading-assistant", "/story": "visual-story", "/mindmap": "mind-mapping", "/phonics": "phonics-learning", "/games": "games", "/audio": "audio-learning", "/speak": "text-to-speech", "/write": "writing-helper", "/settings": "settings", "/neuro": "neurolens", "/screen/comfort": "comfort", "/tasks": "tasks" };
  const page = shortPages[location.pathname.replace(/\/$/, "")] || location.pathname.match(/\/features\/dyslexia-aide\/([^/]+)/)?.[1] || "home";
  const isProgressDashboard = location.pathname === "/progress" || location.pathname.includes("/progress-dashboard/");
  const isScreening = location.pathname.startsWith("/screen");
  const isTasks = location.pathname.startsWith("/tasks");
  const activePage = isProgressDashboard ? "progress" :
    isScreening ? "screening" :
    isTasks ? "" :
    ["text-to-speech", "writing-helper"].includes(page) ? "reading-assistant" : page;

  const links = [
    ["home", "ph-fill ph-house", "Home"],
    ["reading-assistant", "ph ph-book-open-text", "Reading Assistant"],
    ["mind-mapping", "ph ph-share-network", "Mind Mapping"],
    ["phonics-learning", "ph ph-text-aa", "Phonics Learning"],
    ["games", "ph ph-game-controller", "Learning Games"],
    ["audio-learning", "ph ph-headphones", "Audio Learning"],
    ["comfort", "ph ph-sliders-horizontal", "Comfort & Personalisation"],
    ["tasks", "ph ph-check-square-offset", "My Practice Tasks"],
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
    <div class="user-profile" id="sidebarUserProfile" role="button" tabindex="0" aria-label="Edit your profile" style="cursor:pointer;">
      <img class="avatar" data-sidebar-avatar alt="User avatar" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav&backgroundColor=c0aede">
      <div class="user-info"><h4 data-sidebar-name>Aarav</h4><p>Level <span data-sidebar-level>4</span> <i class="ph-fill ph-star" aria-hidden="true"></i></p></div>
    </div>
  `;

  let currentUser = null;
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
    if (user.guest) {
      const target = encodeURIComponent(location.pathname + location.search);
      location.replace(`/login?next=${target}`);
      return;
    }
    currentUser = user;
    const name = String(user.name || "Guest Learner").slice(0, 80);
    sidebar.querySelector("[data-sidebar-name]").textContent = name;
    const roleLabel = user.guest ? "Guest" : (user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "Learner");
    sidebar.querySelector("[data-sidebar-level]").textContent = roleLabel;
    avatar.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}&backgroundColor=c0aede`;
  }).catch(() => {});

  function openProfileModal() {
    let modal = document.getElementById("mapleProfileModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "mapleProfileModal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.45);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;";
      modal.innerHTML = `
        <div style="background:#fff;color:#1e293b;border-radius:24px;padding:24px;width:400px;max-width:100%;box-shadow:0 24px 48px rgba(15,23,42,0.2);font-family:inherit;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h3 style="margin:0;font-size:1.2rem;">Your Profile</h3>
            <button type="button" id="closeProfileModalBtn" style="border:none;background:#f1f5f9;width:32px;height:32px;border-radius:50%;cursor:pointer;font-weight:700;">✕</button>
          </div>
          <form id="mapleProfileForm" style="display:grid;gap:12px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Display Name</label>
              <input id="pfName" type="text" required maxlength="80" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid #cbd5e1;font-size:14px;">
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Email</label>
              <input id="pfEmail" type="email" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid #cbd5e1;font-size:14px;">
            </div>
            <p id="pfStatus" style="margin:0;font-size:13px;font-weight:600;"></p>
            <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
              <button type="button" id="pfLogoutBtn" style="padding:10px 14px;border-radius:12px;background:#fee2e2;color:#b91c1c;border:none;font-weight:700;font-size:13px;cursor:pointer;">Sign Out</button>
              <a href="/login" style="padding:10px 14px;border-radius:12px;background:#f1f5f9;color:#1e293b;text-decoration:none;font-weight:700;font-size:13px;">Switch Account</a>
              <button type="submit" style="padding:10px 16px;border-radius:12px;background:#7c3aed;color:#fff;border:none;font-weight:700;font-size:13px;cursor:pointer;">Save Changes</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector("#closeProfileModalBtn").onclick = () => { modal.style.display = "none"; };
      modal.querySelector("#pfLogoutBtn").onclick = async () => {
        await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
        location.assign("/login");
      };
      modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
      modal.querySelector("#mapleProfileForm").onsubmit = async (e) => {
        e.preventDefault();
        const st = modal.querySelector("#pfStatus");
        st.textContent = "Saving…";
        try {
          const name = modal.querySelector("#pfName").value.trim();
          const email = modal.querySelector("#pfEmail").value.trim();
          const r = await fetch("/api/me", {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email: email || null }),
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error || "Could not update profile.");
          currentUser = d.user;
          sidebar.querySelector("[data-sidebar-name]").textContent = d.user.name;
          avatar.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(d.user.name)}&backgroundColor=c0aede`;
          st.style.color = "#15803d";
          st.textContent = "Profile updated ✓";
        } catch (err) {
          st.style.color = "#b91c1c";
          st.textContent = err.message;
        }
      };
    }
    modal.querySelector("#pfName").value = currentUser?.name || sidebar.querySelector("[data-sidebar-name]").textContent || "";
    modal.querySelector("#pfEmail").value = currentUser?.email || "";
    modal.querySelector("#pfStatus").textContent = "";
    modal.style.display = "flex";
  }

  const profileEl = sidebar.querySelector("#sidebarUserProfile");
  profileEl?.addEventListener("click", openProfileModal);
  profileEl?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProfileModal(); } });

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

  // Apply site-wide flaw-aware personalisation (including b/d visual distinction)
  try {
    const pers = JSON.parse(localStorage.getItem("maple_personalization_v1") || "null");
    if (pers && pers.enabled) {
      if (pers.dyslexiaFont) {
        document.body.classList.add("dyslexia-mode");
        syncDyslexiaMode();
      } else if (pers.fontFamily && pers.fontFamily !== "sans") {
        document.body.style.fontFamily = pers.fontFamily === "rounded" ? "Nunito, system-ui, sans-serif" : pers.fontFamily;
      }
      if (pers.letterSpacing != null) document.body.style.letterSpacing = `${pers.letterSpacing}em`;
      else if (pers.wideSpacing) document.body.style.letterSpacing = "0.05em";
      if (pers.lineHeight != null) document.body.style.lineHeight = String(pers.lineHeight);
      else if (pers.wideSpacing) document.body.style.lineHeight = "1.8";
      if (pers.textScale && Number(pers.textScale) !== 1) {
        document.body.style.fontSize = `${Math.round(Number(pers.textScale) * 100)}%`;
      }
      if (pers.overlayTint === "custom" && pers.customBgColor) {
        document.body.style.backgroundColor = pers.customBgColor;
      } else if (pers.warmTint) {
        document.body.style.backgroundColor = "#fdf6e3";
      }
      if (pers.bdDistinction) {
        const s = document.createElement("style");
        s.textContent = ".maple-bd-b{border-bottom:2.5px solid #3b82f6;background:rgba(59,130,246,0.08);border-radius:2px;}.maple-bd-d{border-bottom:2.5px solid #f59e0b;background:rgba(245,158,11,0.10);border-radius:2px;}";
        document.head.appendChild(s);
        const main = document.querySelector("main") || document.body;
        const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
          acceptNode(n) {
            if (!n.nodeValue || !/[bd]/i.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
            const tag = n.parentElement?.tagName;
            if (!tag || ["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "BUTTON", "A"].includes(tag)) return NodeFilter.FILTER_REJECT;
            if (n.parentElement.closest("header, nav, button, a, .scr-btn, .btn-dyslexia, .scr-brand, .scr-pill, [data-bd-processed]")) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          },
        });
        const list = [];
        let cur;
        while ((cur = w.nextNode())) list.push(cur);
        list.forEach((tn) => {
          const frag = document.createDocumentFragment();
          for (const ch of tn.nodeValue) {
            if (ch === "b" || ch === "B") {
              const sp = document.createElement("span"); sp.className = "maple-bd-b"; sp.textContent = ch; frag.append(sp);
            } else if (ch === "d" || ch === "D") {
              const sp = document.createElement("span"); sp.className = "maple-bd-d"; sp.textContent = ch; frag.append(sp);
            } else frag.append(document.createTextNode(ch));
          }
          tn.parentNode?.replaceChild(frag, tn);
        });
      }
    }
  } catch (_) {}
})();
