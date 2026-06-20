import { CONFIG } from "./config.js";

// ゲームの状態をまとめて保持する。
// state: init / settling-in / tutorial / playing / settling / stagecleared / complete / failed
export function createGame() {
  return {
    state: "init",
    lives: CONFIG.lives,
    stage: 1,
    blueRemaining: 0,
    graceTimer: 0,
    settleTimer: 0,
    flashTimer: 0,
  };
}

const el = (id) => document.getElementById(id);

export function setHUD(game) {
  el("stage").textContent = `STAGE ${game.stage}/3`;
  el("blue").textContent = `BLUE ${game.blueRemaining}`;
  const max = CONFIG.lives;
  el("lives").textContent =
    "❤".repeat(Math.max(0, game.lives)) +
    "🖤".repeat(Math.max(0, max - game.lives));
}

export function showMessage(html) {
  el("message").innerHTML = html;
}

export function hideMessage() {
  el("message").innerHTML = "";
}

export function showTutorial() {
  el("tutorial").classList.remove("hidden");
}

export function hideTutorial() {
  el("tutorial").classList.add("hidden");
}
