(function (global) {
  "use strict";

  const POSES = new Set(["study", "cheer", "support", "celebration"]);

  class AddiMascot {
    constructor(root) {
      this.root = root;
      this.message = root?.querySelector("[data-addi-message]") || null;
    }

    setPose(pose, message) {
      if (!this.root) return;
      const nextPose = POSES.has(pose) ? pose : "study";
      this.root.dataset.pose = nextPose;
      if (this.message && message) this.message.textContent = message;
      this.root.classList.remove("addi-pose-change");
      if (
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        document.documentElement.dataset.themeMode !== "calm"
      ) {
        requestAnimationFrame(() => this.root.classList.add("addi-pose-change"));
      }
    }
  }

  class AddiCompanion {
    static mount(options = {}) {
      const root = document.getElementById(options.rootId || "addiCompanion");
      const mascot = new AddiMascot(root);
      mascot.setPose("study", options.message || "One little step is enough.");
      return mascot;
    }
  }

  global.AddiMascot = AddiMascot;
  global.AddiCompanion = AddiCompanion;
})(window);
