import * as THREE from 'three';

const RUST = new THREE.Color('#6b3a1e');

/** The paint of one car. years is its age. */
export function paintFor(color, years) {
  const paint = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true });
  setAge(paint, color, years);
  return paint;
}

export function setAge(paint, color, years) {
  paint.color.set(color).lerp(RUST, Math.min(1, years / 40));
}
