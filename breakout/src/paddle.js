import * as THREE from "three";
import { CONFIG } from "./config.js";
import { getInputState, getPointerWorldX } from "./input.js";

// パドルのメッシュを生成
export function createPaddle() {
  const p = CONFIG.paddle;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(p.width, p.height, p.depth),
    new THREE.MeshStandardMaterial({
      color: p.color,
      roughness: 0.35,
      metalness: 0.4,
      emissive: 0x0a2438,
    })
  );
  mesh.position.set(0, p.y, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 入力に応じてパドルを左右に動かし、壁の内側にクランプする。
// キーボードが押されていればキー優先、なければマウス位置へ追従。
export function updatePaddle(paddle, dt, camera) {
  const input = getInputState();
  const limit = CONFIG.field.halfWidth - CONFIG.paddle.width / 2;

  if (input.left || input.right) {
    let x = paddle.position.x;
    if (input.left) x -= CONFIG.paddle.speed * dt;
    if (input.right) x += CONFIG.paddle.speed * dt;
    paddle.position.x = clamp(x, -limit, limit);
  } else if (input.hasPointer) {
    const worldX = getPointerWorldX(camera);
    if (worldX !== null) {
      // なめらかに追従させる
      const target = clamp(worldX, -limit, limit);
      paddle.position.x += (target - paddle.position.x) * Math.min(1, dt * 18);
    }
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
