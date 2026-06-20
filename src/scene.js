import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CONFIG } from "./config.js";

// Three.js のシーン・カメラ・レンダラ・ライトを生成。テーブルは setTable で差し替える。
export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080d);
  scene.fog = new THREE.Fog(0x07080d, 28, 64);

  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    200
  );
  camera.position.set(0, 10, 23);
  camera.lookAt(0, 2.6, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // 360°回転・ズーム（ドラッグ=回転、ピンチ/ホイール=ズーム）
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.6, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 52;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = 1.45;
  controls.update();

  // --- ライティング ---
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dir = new THREE.DirectionalLight(0xffffff, 1.0);
  dir.position.set(10, 22, 10);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  const s = 14;
  dir.shadow.camera.left = -s;
  dir.shadow.camera.right = s;
  dir.shadow.camera.top = s;
  dir.shadow.camera.bottom = -s;
  dir.shadow.camera.near = 1;
  dir.shadow.camera.far = 72;
  scene.add(dir);
  scene.add(new THREE.HemisphereLight(0x88aaff, 0x202028, 0.35));

  // --- 差し替え可能なテーブル ---
  let tableGroup = null;
  function setTable(half) {
    if (tableGroup) {
      scene.remove(tableGroup);
      disposeGroup(tableGroup);
    }
    tableGroup = buildTable(half);
    scene.add(tableGroup);
  }

  return { scene, camera, renderer, controls, setTable };
}

function buildTable(half) {
  const t = CONFIG.table;
  const group = new THREE.Group();

  const topMat = new THREE.MeshStandardMaterial({
    color: CONFIG.colors.tableTop,
    roughness: 0.85,
    metalness: 0.05,
  });
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(half * 2, t.thickness, half * 2),
    topMat
  );
  top.position.set(0, t.topY - t.thickness / 2, 0);
  top.receiveShadow = true;
  top.castShadow = true;
  group.add(top);

  // 脚（見た目だけ）
  const legMat = new THREE.MeshStandardMaterial({
    color: CONFIG.colors.tableLeg,
    roughness: 0.9,
  });
  const legH = 6;
  const legGeo = new THREE.BoxGeometry(0.5, legH, 0.5);
  const inset = Math.min(0.7, half * 0.3);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(
        sx * (half - inset),
        t.topY - t.thickness - legH / 2,
        sz * (half - inset)
      );
      leg.castShadow = true;
      group.add(leg);
    }
  }
  return group;
}

function disposeGroup(group) {
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
  });
}

export function handleResize(camera, renderer) {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
