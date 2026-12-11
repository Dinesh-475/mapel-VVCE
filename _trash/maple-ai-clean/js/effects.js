(function () {
  "use strict";

  const MODE_CONFIG = [
    {
      id: "focus",
      name: "Mode A · Focus",
      description: "Dim distractions and give your workspace more room.",
      icon: "ph ph-target",
      className: "fx-mode-focus",
    },
    {
      id: "contrast",
      name: "Mode B · High contrast",
      description: "Strengthen text contrast, borders, and reading size.",
      icon: "ph ph-circle-half",
      className: "fx-mode-contrast",
    },
    {
      id: "calm",
      name: "Mode C · Calm",
      description: "Soften color and pause decorative movement.",
      icon: "ph ph-waves",
      className: "fx-mode-calm",
    },
  ];
  const STORAGE_KEY = "maple_visual_modes";
  const MOTION_KEY = "maple_pause_animations";
  const root = document.documentElement;
  const body = document.body;
  const safeRead = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch (_) {
      return fallback;
    }
  };
  const safeWrite = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  };
  const storedModes = safeRead(STORAGE_KEY, []);
  const modes = new Set(
    Array.isArray(storedModes)
      ? storedModes.filter((id) => MODE_CONFIG.some((mode) => mode.id === id))
      : [],
  );
  const trigger = document.getElementById("moreModesTrigger");
  const popover = document.getElementById("moreModesPopover");
  const optionList = document.getElementById("moreModesOptions");
  const badgeList = document.getElementById("activeModeBadges");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let motionPaused = safeRead(MOTION_KEY, false) || reducedMotion.matches;

  function renderModes() {
    MODE_CONFIG.forEach((mode) =>
      body.classList.toggle(mode.className, modes.has(mode.id)),
    );
    body.classList.toggle(
      "fx-mode-dyslexia",
      safeRead("dyslexiaMode", false) === true,
    );
    optionList.innerHTML = MODE_CONFIG.map(
      (mode) => `
      <button class="mode-option" type="button" data-mode-id="${mode.id}" aria-pressed="${modes.has(mode.id)}">
        <span class="mode-option-icon"><i class="${mode.icon}" aria-hidden="true"></i></span>
        <span class="mode-option-copy"><strong>${mode.name}</strong><small>${mode.description}</small></span>
        <i class="ph-fill ph-check-circle mode-option-check" aria-hidden="true"></i>
      </button>`,
    ).join("");
    const active = MODE_CONFIG.filter((mode) => modes.has(mode.id));
    const activeIds = new Set(active.map((mode) => mode.id));
    const badges = new Map(
      [...badgeList.querySelectorAll(".active-mode-badge")].map((badge) => [
        badge.dataset.modeId,
        badge,
      ]),
    );
    badges.forEach((badge, id) => {
      if (activeIds.has(id)) return;
      badge.classList.remove("badge-in");
      badge.classList.add("badge-out");
      window.setTimeout(() => {
        if (!modes.has(id)) badge.remove();
      }, 180);
    });
    active.forEach((mode) => {
      let badge = badges.get(mode.id);
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "active-mode-badge badge-in";
        badge.dataset.modeId = mode.id;
        badge.textContent = mode.name.replace(/^Mode [A-C] · /, "");
        badgeList.appendChild(badge);
        window.setTimeout(() => badge.classList.remove("badge-in"), 220);
      } else if (badge.classList.contains("badge-out")) {
        badge.classList.remove("badge-out");
        badge.classList.add("badge-in");
        window.setTimeout(() => badge.classList.remove("badge-in"), 220);
      }
    });
    document.getElementById("activeModesLabel").textContent = active.length
      ? `${active.length} mode${active.length > 1 ? "s" : ""} active`
      : "No extra modes active";
    if (window.gsap)
      modes.has("calm") || motionPaused || reducedMotion.matches
        ? gsap.globalTimeline.pause()
        : gsap.globalTimeline.resume();
  }

  function setPopover(open, returnFocus) {
    popover.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    document.getElementById("moreModes").classList.toggle("is-open", open);
    if (open) optionList.querySelector("button")?.focus();
    else if (returnFocus) trigger.focus();
  }

  function renderMotionButton() {
    const existing = document.getElementById("effectsMotionToggle");
    if (existing) existing.remove();
    return;
  }

  function addScrollTop() {
    const button = document.createElement("button");
    button.className = "scroll-top";
    button.type = "button";
    button.setAttribute("aria-label", "Scroll to top");
    button.innerHTML = '<i class="ph ph-arrow-up" aria-hidden="true"></i>';
    button.addEventListener("click", () =>
      document
        .querySelector(".main-content")
        .scrollTo({ top: 0, behavior: "smooth" }),
    );
    body.appendChild(button);
    return button;
  }

  function splitHeroWords() {
    const heading = document.querySelector(".portal-copy h1");
    if (!heading || heading.dataset.wordsSplit === "true") return;
    const fullText = heading.textContent.replace(/\s+/g, " ").trim();
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const parts = node.textContent.split(/(\s+)/);
      const fragment = document.createDocumentFragment();
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part))
          fragment.appendChild(document.createTextNode(part));
        else {
          const word = document.createElement("span");
          word.className = "fx-word";
          word.textContent = part;
          fragment.appendChild(word);
        }
      });
      node.replaceWith(fragment);
    });
    heading.setAttribute("aria-label", fullText);
    heading.dataset.wordsSplit = "true";
  }

  function addFallbackReveals(scroller) {
    body.classList.add("fx-fallback");
    if (!("IntersectionObserver" in window)) {
      body.classList.remove("fx-fallback");
      return;
    }
    const sidebarItems = [
      ...document.querySelectorAll(".sidebar-nav .nav-item"),
    ];
    sidebarItems.forEach((element, index) =>
      window.setTimeout(() => element.classList.add("fx-visible"), 55 * index),
    );
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("fx-visible");
          observer.unobserve(entry.target);
        }),
      { root: scroller, threshold: 0.12 },
    );
    document
      .querySelectorAll(
        ".header,.dyslexia-portal,.portal-tool-grid a,.dashboard-intro,.suggestion-card,.chat-input-area",
      )
      .forEach((element) => observer.observe(element));
  }

  function animatePage() {
    const reduced = motionPaused || reducedMotion.matches || modes.has("calm");
    const gsapAvailable = Boolean(window.gsap);
    const scrollTriggerAvailable =
      gsapAvailable && Boolean(window.ScrollTrigger);
    const scroller = document.querySelector(".main-content");

    if (reduced) {
      body.classList.remove("effects-ready");
      document
        .querySelectorAll(".effect-reveal")
        .forEach((element) => element.classList.remove("effect-reveal"));
      return;
    }

    splitHeroWords();

    if (gsapAvailable) {
      body.classList.add("effects-ready");
      if (scrollTriggerAvailable) gsap.registerPlugin(ScrollTrigger);
      const intro = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => body.classList.remove("effects-ready"),
      });
      intro
        .to(
          ".sidebar-nav .nav-item",
          { opacity: 1, x: 0, duration: 0.42, stagger: 0.045 },
          0,
        )
        .to(".header", { opacity: 1, y: 0, duration: 0.38 }, 0.08)
        .to(
          ".dyslexia-portal",
          { opacity: 1, y: 0, rotateX: 0, duration: 0.7 },
          0.12,
        )
        .fromTo(
          ".portal-copy h1 .fx-word",
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.34, stagger: 0.045 },
          0.22,
        )
        .to(
          ".portal-tool-grid a",
          { opacity: 1, y: 0, duration: 0.35, stagger: 0.055 },
          0.43,
        );

      if (scrollTriggerAvailable) {
        gsap.fromTo(
          ".dashboard-intro",
          { opacity: 0, y: 24, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ".dashboard-intro",
              scroller,
              start: "top 82%",
              once: true,
            },
          },
        );
        gsap.fromTo(
          ".suggestion-card",
          { opacity: 0, y: 34, z: -20, rotateX: 5 },
          {
            opacity: 1,
            y: 0,
            z: 0,
            rotateX: 0,
            duration: 0.55,
            stagger: 0.09,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "#chatSuggestions",
              scroller,
              start: "top 86%",
              once: true,
            },
          },
        );
        gsap.fromTo(
          ".chat-input-wrapper",
          { scaleX: 0.86, opacity: 0.5 },
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.55,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ".chat-input-area",
              scroller,
              start: "top 94%",
              once: true,
            },
          },
        );
        const navTargets = [
          [".dyslexia-portal", ".nav-item.dyslexia-link"],
          [".dashboard-intro", ".nav-item.active"],
        ];
        navTargets.forEach(([target, link]) =>
          ScrollTrigger.create({
            trigger: target,
            scroller,
            start: "top 38%",
            end: "bottom 38%",
            onToggle: (state) =>
              document
                .querySelector(link)
                ?.classList.toggle("fx-current-section", state.isActive),
          }),
        );
      } else {
        addFallbackReveals(scroller);
      }
      addMagneticButtons();
      return;
    }
    addFallbackReveals(scroller);
  }

  function addMagneticButtons() {
    if (!window.gsap || window.matchMedia("(pointer: coarse)").matches) return;
    document
      .querySelectorAll(".portal-primary,.btn-gradient")
      .forEach((button) => {
        button.addEventListener("pointermove", (event) => {
          const rect = button.getBoundingClientRect();
          gsap.to(button, {
            x: (event.clientX - rect.left - rect.width / 2) * 0.08,
            y: (event.clientY - rect.top - rect.height / 2) * 0.08,
            duration: 0.25,
            overwrite: true,
          });
        });
        button.addEventListener("pointerleave", () =>
          gsap.to(button, {
            x: 0,
            y: 0,
            duration: 0.45,
            ease: "elastic.out(1,.5)",
            overwrite: true,
          }),
        );
      });
  }

  function addChipInteractions() {
    document
      .querySelectorAll(".portal-tool-grid a,.suggestion-card")
      .forEach((element) => {
        element.addEventListener("pointermove", (event) => {
          const rect = element.getBoundingClientRect();
          element.style.setProperty(
            "--spot-x",
            `${event.clientX - rect.left}px`,
          );
          element.style.setProperty(
            "--spot-y",
            `${event.clientY - rect.top}px`,
          );
          element.classList.add("fx-spotlight");
        });
        element.addEventListener("pointerdown", (event) => {
          if (
            reducedMotion.matches ||
            modes.has("calm") ||
            body.classList.contains("fx-motion-paused")
          )
            return;
          const rect = element.getBoundingClientRect();
          const ripple = document.createElement("span");
          ripple.className = "fx-ripple";
          ripple.style.left = `${event.clientX - rect.left}px`;
          ripple.style.top = `${event.clientY - rect.top}px`;
          element.appendChild(ripple);
          window.setTimeout(() => ripple.remove(), 520);
        });
      });
  }

  function init() {
    if (trigger && popover && optionList) {
      renderModes();
      trigger.addEventListener("click", () => setPopover(popover.hidden));
      optionList.addEventListener("click", (event) => {
        const button = event.target.closest("[data-mode-id]");
        if (!button) return;
        const id = button.dataset.modeId;
        modes.has(id) ? modes.delete(id) : modes.add(id);
        safeWrite(STORAGE_KEY, [...modes]);
        renderModes();
        optionList.querySelector(`[data-mode-id="${id}"]`)?.focus();
      });
      document
        .querySelector(".modes-close")
        .addEventListener("click", () => setPopover(false, true));
      document.getElementById("resetModes").addEventListener("click", () => {
        modes.clear();
        safeWrite(STORAGE_KEY, []);
        renderModes();
      });
      document.addEventListener("pointerdown", (event) => {
        if (
          !document.getElementById("moreModes").contains(event.target) &&
          !popover.contains(event.target)
        )
          setPopover(false);
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !popover.hidden) setPopover(false, true);
        if (popover.hidden || !["ArrowDown", "ArrowUp"].includes(event.key))
          return;
        const options = [...optionList.querySelectorAll("button")];
        const current = options.indexOf(document.activeElement);
        const direction = event.key === "ArrowDown" ? 1 : -1;
        options[
          (current + direction + options.length) % options.length
        ].focus();
        event.preventDefault();
      });
    }

    const input = document.getElementById("chatInput");
    if (input) {
      const basePlaceholder = input.getAttribute("placeholder") || "";
      const prompts = [
        "Ask Maple anything... (Ctrl+V to paste images)",
        "Try: Explain a tricky idea simply",
        "Try: Help me plan a focused study session",
      ];
      let promptIndex = 0;
      let placeholderTimer;
      const stopPlaceholder = () => {
        window.clearInterval(placeholderTimer);
        input.setAttribute("placeholder", basePlaceholder);
      };
      if (!reducedMotion.matches) {
        placeholderTimer = window.setInterval(() => {
          if (document.activeElement === input || input.value)
            return stopPlaceholder();
          promptIndex = (promptIndex + 1) % prompts.length;
          input.setAttribute("placeholder", prompts[promptIndex]);
        }, 3800);
        input.addEventListener("focus", stopPlaceholder, { once: true });
        input.addEventListener("input", stopPlaceholder, { once: true });
      }
    }

    renderMotionButton();
    addChipInteractions();
    const scrollTop = addScrollTop();
    const scroller = document.querySelector(".main-content");
    const updateScroll = () => {
      const max = scroller.scrollHeight - scroller.clientHeight;
      root.style.setProperty(
        "--page-progress",
        max > 0 ? `${scroller.scrollTop / max}` : "0",
      );
      root.style.setProperty(
        "--header-progress",
        max > 0 ? `${scroller.scrollTop / max}` : "0",
      );
      document
        .querySelector(".header")
        ?.classList.toggle("is-scrolled", scroller.scrollTop > 40);
      scrollTop.classList.toggle("is-visible", scroller.scrollTop > 360);
    };
    scroller.addEventListener("scroll", updateScroll, { passive: true });
    updateScroll();
    animatePage();
    reducedMotion.addEventListener?.("change", (event) => {
      if (event.matches) {
        body.classList.add("fx-reduced-motion");
        window.gsap?.globalTimeline.pause();
      } else if (!motionPaused && !modes.has("calm")) {
        body.classList.remove("fx-reduced-motion");
        window.gsap?.globalTimeline.resume();
      }
      renderMotionButton();
    });
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
