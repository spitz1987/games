import { CONFIG } from "./config.js";

// ゲームの状態・スコア・残機を保持し、HUD(DOM)を更新する。
// state: "ready"（発射待ち） / "playing" / "gameover" / "win"
export function createGame() {
  return {
    state: "ready",
    score: 0,
    lives: CONFIG.lives,
    blocksRemaining: 0,
  };
}

const scoreEl = () => document.getElementById("score");
const livesEl = () => document.getElementById("lives");
const messageEl = () => document.getElementById("message");

export function updateHUD(game) {
  scoreEl().textContent = `SCORE: ${game.score}`;
  livesEl().textContent = `LIVES: ${game.lives}`;
}

export function setMessage(text) {
  messageEl().textContent = text;
}
