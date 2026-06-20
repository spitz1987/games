import * as THREE from "three";
import { CONFIG } from "./config.js";

// ボールのメッシュを生成。速度は userData.vx / userData.vy に保持する。
export function createBall() {
  const b = CONFIG.ball;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(b.radius, 24, 24),
    new THREE.MeshStandardMaterial({
      color: b.color,
      roughness: 0.3,
      metalness: 0.5,
      emissive: 0x4a3a00,
    })
  );
  mesh.castShadow = true;
  mesh.userData.vx = 0;
  mesh.userData.vy = 0;
  mesh.userData.speed = b.speed;
  return mesh;
}

// ボールをパドルの上に戻し、停止状態にする（発射待ち）。
export function resetBall(ball, paddle) {
  ball.userData.vx = 0;
  ball.userData.vy = 0;
  ball.userData.speed = CONFIG.ball.speed;
  ball.position.set(paddle.position.x, ballRestY(), 0);
}

// 発射待ち中、ボールをパドルに追従させる y 座標
export function ballRestY() {
  return CONFIG.paddle.y + CONFIG.paddle.height / 2 + CONFIG.ball.radius + 0.05;
}

// ボールを上方向へ発射（左右にわずかなランダム角度）。
export function launchBall(ball) {
  const angle = (Math.random() - 0.5) * 0.7; // ±0.35rad 程度
  const speed = ball.userData.speed;
  ball.userData.vx = speed * Math.sin(angle);
  ball.userData.vy = speed * Math.cos(angle); // 常に上向き
}

// 速度ベクトル分だけ位置を進める（フレームレート非依存）。
export function moveBall(ball, dt) {
  ball.position.x += ball.userData.vx * dt;
  ball.position.y += ball.userData.vy * dt;
}
