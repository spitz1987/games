import { CONFIG } from "./config.js";
import { createScene, handleResize } from "./scene.js";
import { createPhysics, makeBlockBody } from "./physics.js";
import { makeBlockMesh, buildStage } from "./blocks.js";
import { initInput } from "./input.js";
import {
  createGame,
  setHUD,
  showMessage,
  hideMessage,
  showTutorial,
  hideTutorial,
} from "./game.js";

// ---- セットアップ ----
const { scene, camera, renderer, controls, setTable } = createScene();
const phys = createPhysics();
const game = createGame();

// ブロック記録: { mesh, body, color, alive, counted, removed }
let blocks = [];
const meshToBlock = new Map();
const dying = []; // 潰し演出中のメッシュ
const CRUSH_TIME = 0.18;

function pickables() {
  return blocks.filter((b) => b.alive).map((b) => b.mesh);
}

// ---- ブロック生成/破棄 ----
function clearBlocks() {
  for (const b of blocks) {
    if (b.removed) continue;
    scene.remove(b.mesh);
    b.mesh.geometry.dispose();
    phys.world.removeBody(b.body);
  }
  // 潰し演出中のメッシュも片付ける
  for (const d of dying) {
    scene.remove(d.mesh);
    d.mesh.geometry.dispose();
  }
  blocks = [];
  meshToBlock.clear();
  dying.length = 0;
}

function spawnStage(n) {
  clearBlocks();
  const specs = buildStage(n);
  let blueCount = 0;
  for (const spec of specs) {
    const mesh = makeBlockMesh(spec);
    scene.add(mesh);
    const body = makeBlockBody(phys.blockMat, spec);
    phys.world.addBody(body);
    const rec = {
      mesh,
      body,
      color: spec.color,
      alive: true,
      counted: false,
      removed: false,
    };
    blocks.push(rec);
    meshToBlock.set(mesh, rec);
    if (spec.color === "blue") blueCount++;
  }
  game.blueRemaining = blueCount;
}

function loadStage(n) {
  game.stage = n;
  // ステージごとにテーブルサイズを変更（物理＋見た目）
  const half = CONFIG.tableHalfByStage[n - 1];
  phys.setTableSize(half);
  setTable(half);
  spawnStage(n);
  game.graceTimer = CONFIG.physics.graceSeconds;
  game.state = "settling-in"; // しばらく安定させてから操作可能に
  hideMessage();
  hideTutorial();
  setHUD(game);
}

// 物理を切り離して縮小フェードで消す
function despawn(b) {
  if (b.removed) return;
  b.removed = true;
  b.alive = false;
  phys.world.removeBody(b.body);
  meshToBlock.delete(b.mesh);
  dying.push({ mesh: b.mesh, t: CRUSH_TIME });
  // 支えを失ったブロックが落ちるよう、残り全ブロックを起こす
  // （スリープ中の剛体は隣の除去では自動で起きないため）
  wakeAll();
}

// 眠っている剛体をすべて起こす
function wakeAll() {
  for (const b of blocks) {
    if (!b.removed && b.body) b.body.wakeUp();
  }
}

// 崩した位置の周囲へ衝撃を与える（上のブロックが跳ね、ガタガタ揺れる）。
function jolt(pos) {
  const radius = 3.6; // 影響範囲
  const kick = 1.6; // 横方向のはじき
  const up = 2.2; // 上方向の跳ね
  const spin = 3.2; // 回転のグラつき
  for (const b of blocks) {
    if (b.removed) continue;
    const p = b.body.position;
    const dx = p.x - pos.x;
    const dy = p.y - pos.y;
    const dz = p.z - pos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > radius) continue;
    const f = 1 - dist / radius; // 近いほど強い
    b.body.wakeUp();
    b.body.velocity.x += (Math.random() * 2 - 1) * kick * f;
    b.body.velocity.z += (Math.random() * 2 - 1) * kick * f;
    b.body.velocity.y += Math.random() * up * f; // 少し跳ね上がる
    b.body.angularVelocity.x += (Math.random() * 2 - 1) * spin * f;
    b.body.angularVelocity.y += (Math.random() * 2 - 1) * spin * f;
    b.body.angularVelocity.z += (Math.random() * 2 - 1) * spin * f;
  }
}

// プレイヤーがブロックを潰す（消す＋周囲に衝撃）。
function crush(rec) {
  const p = rec.body.position;
  const pos = { x: p.x, y: p.y, z: p.z };
  despawn(rec);
  jolt(pos);
}

function updateDying(dt) {
  for (let i = dying.length - 1; i >= 0; i--) {
    const d = dying[i];
    d.t -= dt;
    const k = Math.max(0, d.t / CRUSH_TIME);
    d.mesh.scale.setScalar(k);
    if (d.t <= 0) {
      scene.remove(d.mesh);
      d.mesh.geometry.dispose();
      dying.splice(i, 1);
    }
  }
}

// ---- ライフ/進行 ----
function loseLife(reason) {
  game.lives--;
  setHUD(game);
  if (game.lives <= 0) {
    game.lives = CONFIG.lives;
    game.state = "failed";
    showMessage("💥 失敗… ステージ1へ戻る<small>タップで再開</small>");
  } else {
    flash(`⚠ ${reason}（ライフ -1）`);
  }
}

function flash(text) {
  showMessage(text);
  game.flashTimer = 0.9;
}

function checkClear() {
  if (game.blueRemaining <= 0 && game.state === "playing") {
    game.state = "settling";
    game.settleTimer = CONFIG.physics.settleSeconds;
  }
}

function stageClear() {
  if (game.stage < 3) {
    game.state = "stagecleared";
    showMessage(
      `✨ STAGE ${game.stage} クリア！<small>タップで次のステージへ</small>`
    );
  } else {
    game.state = "complete";
    showMessage("🎉 全ステージ制覇！おめでとう<small>タップでもう一度</small>");
  }
}

// ---- タップ処理 ----
function onTap(mesh) {
  switch (game.state) {
    case "tutorial":
      hideTutorial();
      game.state = "playing";
      return;
    case "stagecleared":
      loadStage(game.stage + 1);
      return;
    case "complete":
      game.lives = CONFIG.lives;
      loadStage(1);
      return;
    case "failed":
      loadStage(1); // lives は loseLife で回復済み
      return;
    case "playing":
      break;
    default:
      return; // settling-in / settling 中などは無視
  }

  if (!mesh) return;
  const rec = meshToBlock.get(mesh);
  if (!rec || !rec.alive) return;

  if (rec.color === "blue") {
    crush(rec);
    game.blueRemaining--;
    setHUD(game);
    checkClear();
  } else {
    // 赤を潰した → 失敗扱い（ライフ-1）
    rec.counted = true;
    crush(rec);
    loseLife("赤を潰した！");
  }
}

initInput(renderer.domElement, camera, pickables, onTap);
window.addEventListener("resize", () => handleResize(camera, renderer));

// テーブルから落ちたブロックを検出
function checkFalls() {
  const failY = CONFIG.physics.failDropY;
  for (const b of blocks) {
    if (b.removed) continue;
    if (b.body.position.y < failY) {
      if (b.color === "red") {
        if (!b.counted) {
          b.counted = true;
          despawn(b);
          loseLife("赤が落ちた！");
        } else {
          despawn(b);
        }
      } else {
        // 青が落ちた＝消えたとみなす（ペナルティなし）
        despawn(b);
        game.blueRemaining--;
        setHUD(game);
        checkClear();
      }
    }
  }
}

function syncMeshes() {
  for (const b of blocks) {
    if (b.removed) continue;
    b.mesh.position.copy(b.body.position);
    b.mesh.quaternion.copy(b.body.quaternion);
  }
}

// ---- ループ ----
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (game.state === "settling-in") {
    phys.world.step(1 / 60, dt, 3);
    syncMeshes();
    game.graceTimer -= dt;
    if (game.graceTimer <= 0) {
      if (game.stage === 1) {
        game.state = "tutorial";
        showTutorial();
      } else {
        game.state = "playing";
      }
    }
  } else if (game.state === "playing" || game.state === "settling") {
    phys.world.step(1 / 60, dt, 3);
    syncMeshes();
    checkFalls();
    if (game.state === "settling") {
      game.settleTimer -= dt;
      if (game.settleTimer <= 0) stageClear();
    }
  }

  // フラッシュメッセージの自動消去（プレイ中のみ）
  if (game.flashTimer > 0) {
    game.flashTimer -= dt;
    if (
      game.flashTimer <= 0 &&
      (game.state === "playing" || game.state === "settling")
    ) {
      hideMessage();
    }
  }

  updateDying(dt);
  controls.update(); // 360°カメラ（damping用に毎フレーム）
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

// 開始
loadStage(1);
requestAnimationFrame(loop);
