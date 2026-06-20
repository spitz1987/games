import * as THREE from "three";

// キーボード・マウス入力を一元管理する。
const state = {
  left: false,
  right: false,
  ndcX: 0,
  ndcY: 0,
  hasPointer: false,
};

const raycaster = new THREE.Raycaster();
const planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // z=0 平面
const hit = new THREE.Vector3();

// 入力リスナーを登録。onAction はクリック / スペース押下時に呼ばれる。
export function initInput(domElement, onAction) {
  window.addEventListener("keydown", (e) => {
    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        state.left = true;
        break;
      case "ArrowRight":
      case "KeyD":
        state.right = true;
        break;
      case "Space":
        e.preventDefault();
        onAction();
        break;
    }
  });

  window.addEventListener("keyup", (e) => {
    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        state.left = false;
        break;
      case "ArrowRight":
      case "KeyD":
        state.right = false;
        break;
    }
  });

  domElement.addEventListener("pointermove", (e) => {
    const rect = domElement.getBoundingClientRect();
    state.ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    state.ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    state.hasPointer = true;
  });

  domElement.addEventListener("pointerdown", () => onAction());
}

export function getInputState() {
  return state;
}

// 現在のポインタ位置を z=0 平面に投影したワールド X 座標を返す（取れなければ null）。
export function getPointerWorldX(camera) {
  raycaster.setFromCamera({ x: state.ndcX, y: state.ndcY }, camera);
  const ok = raycaster.ray.intersectPlane(planeZ0, hit);
  return ok ? hit.x : null;
}
