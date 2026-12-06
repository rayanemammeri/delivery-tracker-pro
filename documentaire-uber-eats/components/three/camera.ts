import * as THREE from 'three';
import { W, H } from '../theme';

/** État de caméra en repère carte : cible, distance, azimut (0 = regarde vers le nord), inclinaison (0 = vue zénithale). */
export type Cam = { tx: number; ty: number; dist: number; az: number; tilt: number; fov: number; tz?: number };
export const camArr = (c: Cam) => [c.tx, c.ty, c.dist, c.az, c.tilt, c.fov];
export const arrCam = (a: number[]): Cam => ({ tx: a[0], ty: a[1], dist: a[2], az: a[3], tilt: a[4], fov: a[5] });

export function applyCam(cam: THREE.PerspectiveCamera, c: Cam) {
  const az = (c.az * Math.PI) / 180;
  const tilt = (Math.max(0.01, c.tilt) * Math.PI) / 180;
  const hx = Math.sin(az);
  const hy = Math.cos(az);
  const horiz = c.dist * Math.sin(tilt);
  const px = c.tx - hx * horiz;
  const py = c.ty - hy * horiz;
  const tz = c.tz ?? 0;
  cam.position.set(px, tz + c.dist * Math.cos(tilt), -py);
  cam.up.set(hx, 0, -hy);
  if (c.tilt > 5) cam.up.set(0, 1, 0);
  cam.fov = c.fov;
  cam.aspect = W / H;
  cam.near = Math.max(1, c.dist / 200);
  cam.far = 30000;
  cam.lookAt(c.tx, tz, -c.ty);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

const tmpCam = new THREE.PerspectiveCamera();
const v = new THREE.Vector3();
/** Projette un point carte (x, y, hauteur) en pixels écran pour les étiquettes HTML. */
export function project(c: Cam, x: number, y: number, h = 0): { x: number; y: number; visible: boolean; depth: number } {
  applyCam(tmpCam, c);
  v.set(x, h, -y).project(tmpCam);
  return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, visible: v.z < 1 && v.z > -1, depth: v.z };
}
