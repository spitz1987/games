import * as THREE from "three";
import { CONFIG } from "./config.js";

// シーン・カメラ・レンダラ・ライト・壁・背景を生成して返す。
export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060a);
  scene.fog = new THREE.Fog(0x05060a, 45, 90);

  // --- カメラ：やや下方・手前から盤面を見上げる角度で立体感を出す ---
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, -20, 30);
  camera.lookAt(0, 0, 2);

  // --- レンダラ（影有効）---
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // --- ライティング ---
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dir = new THREE.DirectionalLight(0xffffff, 1.0);
  dir.position.set(12, 8, 22);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  const s = 26;
  dir.shadow.camera.left = -s;
  dir.shadow.camera.right = s;
  dir.shadow.camera.top = s;
  dir.shadow.camera.bottom = -s;
  dir.shadow.camera.near = 1;
  dir.shadow.camera.far = 80;
  scene.add(dir);

  // --- 背景ボード（影を受ける）---
  const f = CONFIG.field;
  const boardW = f.halfWidth * 2 + 2;
  const boardH = f.top - f.bottom + 4;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, boardH),
    new THREE.MeshStandardMaterial({ color: 0x121726, roughness: 0.95, metalness: 0.05 })
  );
  board.position.set(0, (f.top + f.bottom) / 2, -CONFIG.field.depth);
  board.receiveShadow = true;
  scene.add(board);

  // --- 壁（左・右・上）---
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x2b3756,
    roughness: 0.6,
    metalness: 0.2,
    emissive: 0x0a1020,
  });
  const wallThickness = 0.6;
  const wallHeight = f.top - f.bottom;
  const wallDepth = CONFIG.field.depth + 1;

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickness, wallHeight, wallDepth),
    wallMat
  );
  leftWall.position.set(-f.halfWidth - wallThickness / 2, (f.top + f.bottom) / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = f.halfWidth + wallThickness / 2;
  scene.add(rightWall);

  const topWall = new THREE.Mesh(
    new THREE.BoxGeometry(f.halfWidth * 2 + wallThickness * 2, wallThickness, wallDepth),
    wallMat
  );
  topWall.position.set(0, f.top + wallThickness / 2, 0);
  topWall.castShadow = true;
  topWall.receiveShadow = true;
  scene.add(topWall);

  return { scene, camera, renderer };
}

// ウィンドウリサイズ対応
export function handleResize(camera, renderer) {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
