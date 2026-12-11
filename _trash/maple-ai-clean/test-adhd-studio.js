"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const studio = require("./js/adhd-focus-studio.js");

const root = __dirname;
const html = fs.readFileSync(path.join(root, "adhd-focus-studio.html"), "utf8");
const studioCss = fs.readFileSync(path.join(root, "css/adhd-focus-studio.css"), "utf8");
const clayCss = fs.readFileSync(path.join(root, "css/clay-design-system.css"), "utf8");
const appJs = fs.readFileSync(path.join(root, "js/adhd-focus-studio.js"), "utf8");

function luminance(hex) {
  const channels = hex.match(/[a-f\d]{2}/gi).map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("the studio exposes named header, navigation, main, skip link, and live status landmarks", () => {
  assert.match(html, /<header[^>]+role="banner"/);
  assert.match(html, /<nav[^>]+aria-label="Studio controls"/);
  assert.match(html, /<main[^>]+id="studioMain"/);
  assert.match(html, /href="#studioMain"[^>]*>Skip to Focus Studio</);
  assert.match(html, /id="studioAnnouncement"[^>]+role="status"[^>]+aria-live="polite"/);
});

test("the task form offers 3–5 steps and the focus view exposes one current step", () => {
  assert.match(html, /<label for="taskTitleInput">/);
  assert.match(html, /<select id="stepCount"[^>]*aria-label="Number of small steps"/);
  for (const count of [3, 4, 5]) assert.match(html, new RegExp(`<option value="${count}"`));
  assert.match(html, /id="activeStepTitle"/);
  assert.match(html, /id="stepChecklist"/);
  assert.match(appJs, /checkbox\.disabled = index !== currentIndex/);
  assert.deepEqual([3, 4, 5], [3, 4, 5].map(studio.clampStepCount));
  assert.equal(studio.clampStepCount(2), 3);
  assert.equal(studio.clampStepCount(8), 5);
});

test("micro-task generation creates 3–5 useful, task-specific steps", () => {
  for (const count of [3, 4, 5]) {
    const steps = studio.generateMicroSteps("Write an essay", count);
    assert.equal(steps.length, count);
    assert.ok(steps.every((step) => step.length > 12));
  }
  assert.match(studio.generateMicroSteps("Read a chapter", 3)[0], /Read/);
  assert.match(studio.generateMicroSteps("Solve a math problem", 3)[1], /question/);
});

test("completing a micro-step advances once and never mutates the saved task", () => {
  const task = {
    title: "Study biology",
    completed: false,
    steps: [
      { label: "Open notes", completed: false },
      { label: "Read one page", completed: false },
      { label: "Write one idea", completed: false },
    ],
  };
  const first = studio.completeMicroStep(task);
  assert.equal(first.completedStep, true);
  assert.equal(first.taskComplete, false);
  assert.equal(studio.getCurrentStepIndex(first.task), 1);
  assert.equal(task.steps[0].completed, false);
  assert.equal(studio.getTaskProgress(first.task), 33);

  const second = studio.completeMicroStep(first.task);
  const third = studio.completeMicroStep(second.task);
  assert.equal(third.taskComplete, true);
  assert.equal(studio.getCurrentStepIndex(third.task), -1);
  assert.equal(studio.getTaskProgress(third.task), 100);
  assert.equal(studio.completeMicroStep(third.task).completedStep, false);
});

test("gentle timer math supports countdown, invested time, pause, and freeflow", () => {
  const running = {
    durationSeconds: 600,
    elapsedSeconds: 30,
    running: true,
    startedAt: 1_000_000,
  };
  const snapshot = studio.calculateTimer(running, 1_005_000);
  assert.equal(snapshot.elapsed, 35);
  assert.equal(snapshot.remaining, 565);
  assert.equal(snapshot.progress, 6);
  assert.equal(studio.formatTime(snapshot.remaining), "09:25");

  const paused = studio.calculateTimer({ ...running, running: false }, 1_030_000);
  assert.equal(paused.elapsed, 30);
  assert.equal(paused.remaining, 570);

  const complete = studio.calculateTimer({ durationSeconds: 600, elapsedSeconds: 601 });
  assert.equal(complete.remaining, 0);
  assert.equal(complete.completed, true);

  const freeflow = studio.calculateTimer({ durationSeconds: 0, elapsedSeconds: 125 });
  assert.equal(freeflow.remaining, null);
  assert.equal(studio.formatTime(freeflow.elapsed), "02:05");
});

test("taking a day away never resets momentum and repeated wins on one day stay gentle", () => {
  const dayOne = studio.recordMomentum({ xp: 20, focusDays: 4, lastFocusDay: "2026-10-28" }, 5, "2026-10-29");
  assert.deepEqual(dayOne, { xp: 25, focusDays: 5, lastFocusDay: "2026-10-29" });
  const sameDay = studio.recordMomentum(dayOne, 5, "2026-10-29");
  assert.deepEqual(sameDay, { xp: 30, focusDays: 5, lastFocusDay: "2026-10-29" });
  const afterPause = studio.recordMomentum(sameDay, 5, "2026-11-04");
  assert.deepEqual(afterPause, { xp: 35, focusDays: 6, lastFocusDay: "2026-11-04" });
});

test("focus timer, breath break, sounds, and Addi controls have accessible names and targets", () => {
  assert.match(html, /id="timerRing" role="progressbar" aria-label="Focus interval progress"/);
  assert.match(html, /id="focusShield" aria-modal="true" aria-labelledby="focusShieldTitle"/);
  assert.match(html, /id="breathingDialog" aria-modal="true" aria-labelledby="breathingTitle"/);
  assert.match(html, /aria-label="Choose an ambient sound"/);
  assert.match(html, /aria-label="Interactive sensory bubbles"/);
  assert.match(html, /aria-label="Choose a gentle stretch"/);
  assert.match(html, /aria-live="polite"[^>]*>One little step is enough\./);
  assert.match(studioCss, /\.clay-btn\s*\{[^}]*min-height:\s*48px/s);
  assert.match(studioCss, /\.clay-bubble\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px/s);
  assert.match(studioCss, /\.soundscape-choice\s*\{[^}]*min-height:\s*52px/s);
  assert.match(studioCss, /\.stretch-choice\s*\{[^}]*min-height:\s*44px/s);
});

test("light and dark clay text tokens exceed WCAG AA contrast on their canvases", () => {
  assert.ok(contrastRatio("#25324A", "#FFFDF7") >= 7, "light primary text should meet AAA");
  assert.ok(contrastRatio("#58657B", "#FFFDF7") >= 4.5, "light secondary text should meet AA");
  assert.ok(contrastRatio("#F3F4F8", "#161922") >= 7, "dark primary text should meet AAA");
  assert.ok(contrastRatio("#C4CCDC", "#161922") >= 4.5, "dark secondary text should meet AA");
  assert.match(clayCss, /\.adhd-studio :focus-visible\s*\{[^}]*outline:\s*3px/s);
  assert.match(clayCss, /@media \(prefers-reduced-motion: reduce\)/);
});

test("both Maple dashboards link to the standalone FocusHub page without external UI frameworks", () => {
  for (const filename of ["index.html", "dyslexia-dashboard.html"]) {
    const page = fs.readFileSync(path.join(root, filename), "utf8");
    assert.match(page, /href="adhd-focus-studio\.html"/);
    assert.match(page, /focus-studio-launch\.css/);
  }
  assert.doesNotMatch(html, /(?:bootstrap|tailwind(?:css)?|react-dom|from\s+["']react)/i);
});
