import * as THREE from 'three';

const SIZE = 512;
/** Pixels per metre: the texture spans 0.36 m, centred 3 cm under the skull centre. */
const SCALE = SIZE / 0.36;
const SKIN = '#f3b08c';
const INK = '#17113a';

const px = (x) => SIZE / 2 + x * SCALE;
const py = (y) => SIZE / 2 - (y + 0.03) * SCALE;

function eye(ctx, side) {
  const X = (v) => px(side * (0.06 + v)), Y = (v) => py(-0.022 + v);
  const almond = () => {
    ctx.beginPath();
    ctx.moveTo(X(-0.03), Y(-0.008));
    ctx.bezierCurveTo(X(-0.024), Y(0.026), X(0.014), Y(0.034), X(0.034), Y(0.012));
    ctx.bezierCurveTo(X(0.028), Y(-0.018), X(-0.012), Y(-0.03), X(-0.03), Y(-0.008));
    ctx.closePath();
  };
  // Lid colour, brushed out towards the temple.
  const lid = ctx.createRadialGradient(X(0.012), Y(0.016), 2, X(0.012), Y(0.016), 0.05 * SCALE);
  lid.addColorStop(0, 'rgba(120, 60, 255, 0.75)');
  lid.addColorStop(1, 'rgba(120, 60, 255, 0)');
  ctx.fillStyle = lid;
  ctx.fillRect(X(0) - 0.07 * SCALE, Y(0.055), 0.14 * SCALE, 0.06 * SCALE);

  ctx.save();
  almond();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  const iris = ctx.createLinearGradient(0, Y(0.024), 0, Y(-0.024));
  iris.addColorStop(0, '#0b4a6a');
  iris.addColorStop(0.55, '#12b7c9');
  iris.addColorStop(1, '#b8ff5a');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(X(0.002), Y(0.002), 0.0195 * SCALE, 0.0235 * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(X(0.002), Y(0.003), 0.0095 * SCALE, 0.0125 * SCALE, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(side * 0.06 + 0.008), Y(0.012), 0.0062 * SCALE, 0, Math.PI * 2);
  ctx.arc(px(side * 0.06 - 0.008), Y(-0.01), 0.003 * SCALE, 0, Math.PI * 2);
  ctx.fill();

  // Upper lash line, flicked out past the corner.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(X(-0.032), Y(-0.009));
  ctx.bezierCurveTo(X(-0.026), Y(0.034), X(0.016), Y(0.043), X(0.052), Y(0.027));
  ctx.bezierCurveTo(X(0.04), Y(0.02), X(0.036), Y(0.014), X(0.034), Y(0.01));
  ctx.bezierCurveTo(X(0.014), Y(0.031), X(-0.022), Y(0.024), X(-0.032), Y(-0.009));
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.0042 * SCALE;
  ctx.beginPath();
  ctx.moveTo(X(-0.028), Y(0.049));
  ctx.quadraticCurveTo(X(0.008), Y(0.068), X(0.044), Y(0.05));
  ctx.stroke();
}

/** @returns {THREE.CanvasTexture} her face, on a ground of plain skin. */
export function paintFace() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = SKIN;
  ctx.fillRect(0, 0, SIZE, SIZE);

  for (const side of [-1, 1]) {
    const blush = ctx.createRadialGradient(px(side * 0.088), py(-0.066), 1, px(side * 0.088), py(-0.066), 0.036 * SCALE);
    blush.addColorStop(0, 'rgba(255, 60, 110, 0.42)');
    blush.addColorStop(1, 'rgba(255, 60, 110, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(px(side * 0.088) - 60, py(-0.066) - 60, 120, 120);
    eye(ctx, side);
  }
  // Nose: one shadow under the tip.
  ctx.strokeStyle = 'rgba(180, 70, 60, 0.55)';
  ctx.lineWidth = 0.003 * SCALE;
  ctx.beginPath();
  ctx.moveTo(px(-0.006), py(-0.063));
  ctx.quadraticCurveTo(px(0), py(-0.067), px(0.006), py(-0.063));
  ctx.stroke();

  // Glossed mouth, one corner higher than the other.
  ctx.fillStyle = '#d3114f';
  ctx.beginPath();
  ctx.moveTo(px(-0.024), py(-0.098));
  ctx.quadraticCurveTo(px(-0.008), py(-0.092), px(0), py(-0.096));
  ctx.quadraticCurveTo(px(0.01), py(-0.091), px(0.029), py(-0.093));
  ctx.quadraticCurveTo(px(0.006), py(-0.122), px(-0.024), py(-0.098));
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(px(0.007), py(-0.1055), 0.0075 * SCALE, 0.0018 * SCALE, -0.1, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
