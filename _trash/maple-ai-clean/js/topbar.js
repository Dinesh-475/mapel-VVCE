(function () {
  "use strict";

  const pages = [
    {
      name: "Dashboard",
      href: "index.html",
      icon: "ph-squares-four",
      group: "Workspace",
    },
    {
      name: "Test",
      href: "adaptive-assessment.html",
      icon: "ph-clipboard-text",
      group: "Workspace",
    },
    {
      name: "Mistakes",
      href: "mistakes.html",
      icon: "ph-warning-circle",
      group: "Workspace",
    },
    {
      name: "Speed",
      href: "speed.html",
      icon: "ph-lightning",
      group: "Behavioral AI",
    },
    {
      name: "Frequent Visits",
      href: "frequent-visits.html",
      icon: "ph-chart-line-up",
      group: "Behavioral AI",
    },
    {
      name: "Focus",
      href: "focus.html",
      icon: "ph-target",
      group: "Behavioral AI",
    },
    {
      name: "Performance DNA",
      href: "performance.html",
      icon: "ph-trend-up",
      group: "Behavioral AI",
    },
    {
      name: "AI Focus Camera",
      href: "ai-focus-camera.html",
      icon: "ph-webcam",
      group: "Behavioral AI",
    },
    {
      name: "Career Galaxy",
      href: "career-galaxy.html",
      icon: "ph-planet",
      group: "Career AI",
    },
    {
      name: "Settings",
      href: "settings.html",
      icon: "ph-gear",
      group: "Preferences",
    },
    {
      name: "Reading Assistant",
      href: "reading-assistant.html",
      icon: "ph-book-open-text",
      group: "DyslexiAide",
    },
    {
      name: "Visual Stories",
      href: "visual-story.html",
      icon: "ph-film-strip",
      group: "DyslexiAide",
    },
    {
      name: "Mind Mapping",
      href: "mind-mapping.html",
      icon: "ph-share-network",
      group: "DyslexiAide",
    },
    {
      name: "Phonics Learning",
      href: "phonics-learning.html",
      icon: "ph-text-aa",
      group: "DyslexiAide",
    },
    {
      name: "Audio Learning",
      href: "audiobooks.html",
      icon: "ph-headphones",
      group: "DyslexiAide",
    },
    {
      name: "Learning Games",
      href: "games.html",
      icon: "ph-game-controller",
      group: "DyslexiAide",
    },
    {
      name: "Dyslexia Mode",
      href: "dyslexia-dashboard.html",
      icon: "ph-text-aa",
      group: "DyslexiAide",
    },
  ];

  function init() {
    const backdrop = document.getElementById("commandPaletteBackdrop");
    const input = document.getElementById("commandPaletteInput");
    const results = document.getElementById("commandResults");
    const searchTrigger = document.getElementById("commandSearchTrigger");
    const modesTrigger = document.getElementById("moreModesTrigger");
    const modesContainer = document.getElementById("moreModes");
    const modesPopover = document.getElementById("moreModesPopover");
    const dyslexiaLink = document.getElementById("dyslexiaModeLink");
    const announcement = document.getElementById("dyslexiaAnnouncement");
    const drawerToggle = document.getElementById("sidebarMenuToggle");
    const sidebar = document.getElementById("mainSidebar");
    const scrim = document.getElementById("sidebarDrawerScrim");
    let activeIndex = 0;
    let filteredPages = pages;
    if (backdrop) document.body.appendChild(backdrop);
    const syncModesPlacement = () => {
      if (window.matchMedia("(max-width: 760px)").matches) {
        if (modesPopover.parentElement !== document.body)
          document.body.appendChild(modesPopover);
      } else if (modesPopover.parentElement !== modesContainer) {
        modesContainer.appendChild(modesPopover);
      }
    };
    syncModesPlacement();

    const readDyslexiaMode = () => {
      try {
        return localStorage.getItem("dyslexiaMode") === "true";
      } catch (_) {
        return false;
      }
    };
    const writeDyslexiaMode = (active) => {
      try {
        localStorage.setItem("dyslexiaMode", String(active));
      } catch (_) {}
    };

    const syncDyslexiaState = () => {
      const active = readDyslexiaMode();
      dyslexiaLink.classList.toggle("dyslexia-on", active);
      dyslexiaLink.setAttribute("aria-pressed", String(active));
    };
    syncDyslexiaState();
    const alignModesArrow = () => {
      if (window.matchMedia("(max-width: 760px)").matches) return;
      const arrowLeft =
        modesPopover.getBoundingClientRect().width -
        modesTrigger.getBoundingClientRect().width / 2 -
        5.5;
      modesPopover.style.setProperty(
        "--modes-arrow-x",
        `${Math.max(12, arrowLeft)}px`,
      );
    };
    modesTrigger.addEventListener("click", () =>
      requestAnimationFrame(alignModesArrow),
    );
    window.addEventListener("resize", () => {
      syncModesPlacement();
      if (!modesPopover.hidden) alignModesArrow();
    });
    dyslexiaLink.addEventListener("click", (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const active = !readDyslexiaMode();
      writeDyslexiaMode(active);
      dyslexiaLink.classList.toggle("dyslexia-on", active);
      dyslexiaLink.setAttribute("aria-pressed", String(active));
      announcement.textContent = `Dyslexia Mode ${active ? "on" : "off"}`;
      event.preventDefault();
      dyslexiaLink.classList.remove("dyslexia-pulse");
      requestAnimationFrame(() => dyslexiaLink.classList.add("dyslexia-pulse"));
      window.setTimeout(() => {
        dyslexiaLink.classList.remove("dyslexia-pulse");
        window.location.href = dyslexiaLink.href;
      }, 360);
    });
    dyslexiaLink.addEventListener("keydown", (event) => {
      if (event.key !== " ") return;
      event.preventDefault();
      dyslexiaLink.click();
    });

    if (!window.gsap) {
      const canMagnet = () =>
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        !window.matchMedia("(pointer: coarse)").matches &&
        !document.body.classList.contains("fx-motion-paused") &&
        !document.body.classList.contains("fx-mode-calm");
      dyslexiaLink.addEventListener("pointermove", (event) => {
        if (!canMagnet()) return;
        const rect = dyslexiaLink.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * 0.055;
        const y = (event.clientY - rect.top - rect.height / 2) * 0.055;
        dyslexiaLink.style.setProperty("--mag-x", `${x.toFixed(1)}px`);
        dyslexiaLink.style.setProperty("--mag-y", `${y.toFixed(1)}px`);
      });
      dyslexiaLink.addEventListener("pointerleave", () => {
        dyslexiaLink.style.setProperty("--mag-x", "0px");
        dyslexiaLink.style.setProperty("--mag-y", "0px");
      });
    }

    const renderResults = () => {
      if (!input || !results) return;
      const query = input.value.trim().toLowerCase();
      filteredPages = pages.filter((page) =>
        `${page.name} ${page.group}`.toLowerCase().includes(query),
      );
      activeIndex = Math.min(
        activeIndex,
        Math.max(filteredPages.length - 1, 0),
      );
      if (!filteredPages.length) {
        results.innerHTML =
          '<div class="command-empty">No matching pages. Try another search.</div>';
        return;
      }
      results.innerHTML = filteredPages
        .map(
          (page, index) => `
        <button class="command-result" type="button" role="option" aria-selected="${index === activeIndex}" data-page-index="${index}">
          <i class="ph ${page.icon}" aria-hidden="true"></i><span>${page.name}</span><small>${page.group}</small>
        </button>`,
        )
        .join("");
    };
    const openPalette = () => {
      if (!backdrop || !input) return;
      backdrop.hidden = false;
      input.value = "";
      activeIndex = 0;
      renderResults();
      input.focus();
    };
    const closePalette = (restoreFocus = true) => {
      if (!backdrop) return;
      backdrop.hidden = true;
      if (restoreFocus && searchTrigger) searchTrigger.focus();
    };
    const navigateToActive = () => {
      const page = filteredPages[activeIndex];
      if (page) window.location.href = page.href;
    };

    if (searchTrigger) searchTrigger.addEventListener("click", openPalette);
    if (input) {
      input.addEventListener("input", () => {
        activeIndex = 0;
        renderResults();
      });
    }
    if (results) {
      results.addEventListener("click", (event) => {
        const option = event.target.closest("[data-page-index]");
        if (!option) return;
        activeIndex = Number(option.dataset.pageIndex);
        navigateToActive();
      });
    }
    if (backdrop) {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) closePalette();
      });
      document.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          backdrop.hidden ? openPalette() : closePalette();
          return;
        }
        if (backdrop.hidden) return;
        if (event.key === "Escape") closePalette();
        else if (event.key === "ArrowDown" && filteredPages.length) {
          event.preventDefault();
          activeIndex = (activeIndex + 1) % filteredPages.length;
          renderResults();
        } else if (event.key === "ArrowUp" && filteredPages.length) {
          event.preventDefault();
          activeIndex =
            (activeIndex - 1 + filteredPages.length) % filteredPages.length;
          renderResults();
        } else if (event.key === "Enter") {
          event.preventDefault();
          navigateToActive();
        }
      });
    }

    const setDrawer = (open) => {
      sidebar.classList.toggle("drawer-open", open);
      scrim.hidden = !open;
      drawerToggle.setAttribute("aria-expanded", String(open));
      drawerToggle.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation",
      );
      drawerToggle.querySelector("i").className =
        `ph ${open ? "ph-x" : "ph-list"}`;
      if (open) sidebar.querySelector("a")?.focus();
      else drawerToggle.focus();
    };
    drawerToggle.addEventListener("click", () =>
      setDrawer(!sidebar.classList.contains("drawer-open")),
    );
    scrim.addEventListener("click", () => setDrawer(false));
    sidebar.addEventListener("click", (event) => {
      if (
        event.target.closest("a") &&
        window.matchMedia("(max-width: 680px)").matches
      )
        setDrawer(false);
    });
    window.addEventListener("resize", () => {
      if (
        !window.matchMedia("(max-width: 680px)").matches &&
        sidebar.classList.contains("drawer-open")
      )
        setDrawer(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("drawer-open"))
        setDrawer(false);
    });

    if (
      window.gsap &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !document.body.classList.contains("fx-motion-paused")
    ) {
      gsap.fromTo(
        ".topbar-identity,.command-search,.topbar-actions > *",
        { opacity: 0, y: -5 },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          stagger: 0.06,
          delay: 0.18,
          ease: "power2.out",
        },
      );
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
