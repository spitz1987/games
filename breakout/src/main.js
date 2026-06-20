import { CONFIG } from "./config.js";
import { createScene, handleResize } from "./scene.js";
import { createPaddle, updatePaddle } from "./paddle.js";
import { createBall, resetBall, launchBall, moveBall, ballRestY } from "./ball.js";
import { createBlocks, clearBlocks } from "./blocks.js";
import { stepCollisions, handlePaddle, handleBlocks } from "./physics.js";
import { initInput } from "./input.js";
import { createGame, updateHUD, setMessage } from "./game.js";

// --- セットアップ ---
const { scene, camera, renderer } = createScene();
const paddle = createPaddle();
scene.add(paddle);
const ball = createBall();
scene.add(ball);

let blocks = createBlocks(scene);
const game = createGame();
game.blocksRemaining = blocks.length;

resetBall(ball, paddle);
updateHUD(game);
setMessage("クリックでスタート");

// --- クリック / スペースのアクション（状態で意味が変わる）---
function onAction() {
  if (game.state === "ready") {
    game.state = "playing";
    launchBall(ball);
    setMessage("");
  } else if (game.state === "gameover" || game.state === "win") {
    restart();
  }
}

function restart() {
  clearBlocks(scene, blocks);
  blocks = createBlocks(scene);
  game.state = "ready";
  game.score = 0;
  game.lives = CONFIG.lives;
  game.blocksRemaining = blocks.length;
  resetBall(ball, paddle);
  updateHUD(game);
  setMessage("クリックでスタート");
}

initInput(renderer.domElement, onAction);
window.addEventListener("resize", () => handleResize(camera, renderer));

// --- ゲームループ ---
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.033); // 大きすぎる dt を抑制
  last = now;

  updatePaddle(paddle, dt, camera);

  if (game.state === "ready") {
    // 発射待ち：ボールはパドルに追従
    ball.position.x = paddle.position.x;
    ball.position.y = ballRestY();
  } else if (game.state === "playing") {
    moveBall(ball, dt);

    // 衝突：壁 → パドル → ブロック の順で処理
    const res = stepCollisions(ball, paddle);
    handlePaddle(ball, paddle);
    const destroyed = handleBlocks(ball, blocks);

    if (destroyed) {
      scene.remove(destroyed.mesh);
      destroyed.mesh.geometry.dispose();
      game.score += CONFIG.blocks.score;
      game.blocksRemaining--;
      updateHUD(game);
      if (game.blocksRemaining <= 0) {
        game.state = "win";
        setMessage("🎉 You Win!　クリックで再開");
      }
    }

    if (res.missed) {
      game.lives--;
      updateHUD(game);
      if (game.lives <= 0) {
        game.state = "gameover";
        setMessage("💀 Game Over　クリックで再開");
      } else {
        game.state = "ready";
        resetBall(ball, paddle);
        setMessage("クリックでスタート");
      }
    }
  }

  // 見た目の回転
  ball.rotation.x += dt * 1.5;
  ball.rotation.y += dt * 1.0;

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
