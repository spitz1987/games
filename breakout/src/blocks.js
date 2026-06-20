import * as THREE from "three";
import { CONFIG } from "./config.js";

// ブロックをグリッド状に生成してシーンに追加。
// 返り値は { mesh, alive, hw, hh } の配列（hw/hh は半寸法、衝突判定で使う）。
export function createBlocks(scene) {
  const cfg = CONFIG.blocks;
  const blocks = [];
  const stepX = cfg.width + cfg.gap;
  const stepY = cfg.height + cfg.gap;
  const totalWidth = cfg.cols * cfg.width + (cfg.cols - 1) * cfg.gap;
  const startX = -totalWidth / 2 + cfg.width / 2;

  for (let row = 0; row < cfg.rows; row++) {
    const color = cfg.rowColors[row % cfg.rowColors.length];
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.25,
      emissive: new THREE.Color(color).multiplyScalar(0.12),
    });
    for (let col = 0; col < cfg.cols; col++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.width, cfg.height, cfg.depth),
        material
      );
      mesh.position.set(startX + col * stepX, cfg.topY - row * stepY, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      blocks.push({ mesh, alive: true, hw: cfg.width / 2, hh: cfg.height / 2 });
    }
  }
  return blocks;
}

// 全ブロックをシーンから取り除き、ジオメトリ/マテリアルを破棄する。
export function clearBlocks(scene, blocks) {
  for (const b of blocks) {
    scene.remove(b.mesh);
    b.mesh.geometry.dispose();
  }
}
