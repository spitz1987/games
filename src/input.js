import * as THREE from "three";

// タッチ/クリックでブロックを拾う。
// ドラッグ（視点回転 by OrbitControls）と区別し、小さな動きの「タップ」だけ拾う。
export function initInput(domElement, camera, getPickables, onTap) {
  const raycaster = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let sx = 0,
    sy = 0,
    st = 0,
    active = false,
    moved = false;

  domElement.addEventListener("pointerdown", (e) => {
    sx = e.clientX;
    sy = e.clientY;
    st = performance.now();
    active = true;
    moved = false;
  });

  domElement.addEventListener("pointermove", (e) => {
    if (active && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) moved = true;
  });

  domElement.addEventListener("pointercancel", () => {
    active = false;
  });

  domElement.addEventListener("pointerup", (e) => {
    if (!active) return;
    active = false;
    const elapsed = performance.now() - st;
    if (moved || elapsed > 500) return; // ドラッグ/長押し＝回転とみなし、ピックしない

    const rect = domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, camera);
    const hits = raycaster.intersectObjects(getPickables(), false);
    onTap(hits.length ? hits[0].object : null);
  });
}
