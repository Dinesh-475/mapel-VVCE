(function (global) {
  'use strict';

  async function syncRegistryNav() {
    const navEl = document.querySelector('.sidebar-nav, nav.nav-links');
    if (!navEl) return;

    try {
      const res = await fetch('/api/registry');
      if (!res.ok) return;
      const { features } = await res.json();
      global.__MAPLE_REGISTRY__ = features;

      // Hide any static nav items whose feature is disabled/missing
      const enabledPaths = new Set();
      features.forEach((f) => {
        if (f.navItem?.path) enabledPaths.add(f.navItem.path);
        (f.routes || []).forEach((r) => {
          enabledPaths.add(r.path);
          (r.legacyPaths || []).forEach((lp) => enabledPaths.add(lp));
        });
      });

      navEl.querySelectorAll('a.nav-item[href]').forEach((link) => {
        const href = link.getAttribute('href');
        if (!href || href === '#' || href.startsWith('http')) return;
        const normalized = href.startsWith('/') ? href : `/${href}`;
        if (!enabledPaths.has(normalized) && !enabledPaths.has(href)) {
          link.style.display = 'none';
          link.setAttribute('aria-hidden', 'true');
        }
      });

      // Sync top-bar toggles
      const enabledIds = new Set(features.map((f) => f.id));
      document.querySelectorAll('[data-feature-id]').forEach((el) => {
        const fid = el.getAttribute('data-feature-id');
        if (fid && !enabledIds.has(fid)) {
          el.style.display = 'none';
          el.setAttribute('aria-hidden', 'true');
        }
      });
    } catch (_err) {
      // Offline or static fallback: keep existing DOM
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncRegistryNav);
  } else {
    syncRegistryNav();
  }

  global.MapleNavShell = { syncRegistryNav };
})(window);
