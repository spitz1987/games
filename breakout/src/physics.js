import { CONFIG } from "./config.js";

// 1フレーム分の衝突判定と反射を処理する。
// ball の位置・速度(userData)を直接更新し、結果イベントを返す。
//   return { missed, blockDestroyed, destroyedBlock }
//
// 設計（調査結果に準拠）:
//  - 壁/ブロック/パドルへの衝突は「当たった面の法線方向の速度成分を反転」する。
//  - パドルは当たった位置のオフセット比でバウンド角を制御し、速度を再正規化して球速を一定に保つ。
//  - ブロックは球対AABBを最小貫入軸で解決し、誤反射（角での挙動）を防ぐ。
export function stepCollisions(ball, paddle) {
  const r = CONFIG.ball.radius;
  const f = CONFIG.field;
  const result = { missed: false, blockDestroyed: false, destroyedBlock: null };

  let x = ball.position.x;
  let y = ball.position.y;
  let vx = ball.userData.vx;
  let vy = ball.userData.vy;
  let bounced = false;

  // --- 壁（左・右・上）---
  if (x - r < -f.halfWidth) {
    x = -f.halfWidth + r;
    vx = Math.abs(vx);
    bounced = true;
  } else if (x + r > f.halfWidth) {
    x = f.halfWidth - r;
    vx = -Math.abs(vx);
    bounced = true;
  }
  if (y + r > f.top) {
    y = f.top - r;
    vy = -Math.abs(vy);
    bounced = true;
  }

  // --- 下端（ミス判定）---
  if (y - r < f.bottom) {
    result.missed = true;
  }

  ball.position.x = x;
  ball.position.y = y;
  ball.userData.vx = vx;
  ball.userData.vy = vy;

  if (bounced) clampMinVertical(ball);
  return result;
}

// パドル衝突を個別に処理（下降中のみ）。当たれば true。
export function handlePaddle(ball, paddle) {
  if (ball.userData.vy >= 0) return false; // 上昇中は無視

  const r = CONFIG.ball.radius;
  const phw = CONFIG.paddle.width / 2;
  const phh = CONFIG.paddle.height / 2;
  const px = paddle.position.x;
  const py = CONFIG.paddle.y;

  // 球対AABB（クランプ最近接点）で重なりを確認
  if (Math.abs(ball.position.x - px) > phw + r) return false;
  if (Math.abs(ball.position.y - py) > phh + r) return false;

  // 当たった位置のオフセット比(-1..1)でバウンド角を決める
  const offset = clamp((ball.position.x - px) / phw, -1, 1);
  const angle = offset * CONFIG.paddle.maxBounceAngle;

  // 速度を少し上げつつ、ベクトルを再構成（球速を一定方向に保つ）
  let speed = Math.hypot(ball.userData.vx, ball.userData.vy);
  speed = Math.min(speed + CONFIG.ball.speedup, CONFIG.ball.maxSpeed);
  ball.userData.vx = speed * Math.sin(angle);
  ball.userData.vy = speed * Math.cos(angle); // 常に上向き
  ball.position.y = py + phh + r + 0.01; // めり込み補正
  return true;
}

// ブロック衝突を処理。最初に当たったブロックを1つ返す（なければ null）。
export function handleBlocks(ball, blocks) {
  const r = CONFIG.ball.radius;
  const x = ball.position.x;
  const y = ball.position.y;

  for (const b of blocks) {
    if (!b.alive) continue;
    const bx = b.mesh.position.x;
    const by = b.mesh.position.y;
    const overlapX = r + b.hw - Math.abs(x - bx);
    const overlapY = r + b.hh - Math.abs(y - by);

    if (overlapX > 0 && overlapY > 0) {
      // 貫入の浅い軸＝衝突面とみなし、その軸の速度を反転
      if (overlapX < overlapY) {
        ball.userData.vx = x < bx ? -Math.abs(ball.userData.vx) : Math.abs(ball.userData.vx);
        ball.position.x += x < bx ? -overlapX : overlapX;
      } else {
        ball.userData.vy = y < by ? -Math.abs(ball.userData.vy) : Math.abs(ball.userData.vy);
        ball.position.y += y < by ? -overlapY : overlapY;
      }
      b.alive = false;
      clampMinVertical(ball);
      return b;
    }
  }
  return null;
}

// ほぼ水平になって往復し続ける「詰まり」を防ぐため、垂直速度に最小値を保証。
function clampMinVertical(ball) {
  const vx = ball.userData.vx;
  const vy = ball.userData.vy;
  const speed = Math.hypot(vx, vy);
  if (speed === 0) return;
  const minVy = 0.25 * speed;
  if (Math.abs(vy) < minVy) {
    const sy = vy >= 0 ? 1 : -1;
    const newVy = sy * minVy;
    const sx = vx >= 0 ? 1 : -1;
    const newVx = sx * Math.sqrt(Math.max(0, speed * speed - newVy * newVy));
    ball.userData.vx = newVx;
    ball.userData.vy = newVy;
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
