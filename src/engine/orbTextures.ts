import * as THREE from 'three';
import { ORB_COLORS } from './constants';
import type { OrbColorDefinition, OrbColorId, OrbThemeId } from '../types/game';

/** Draws a crisp geometric symbol centered at (cx, cy) with given radius. */
function drawSymbolPath(
  ctx: CanvasRenderingContext2D,
  symbol: OrbColorDefinition['symbol'],
  cx: number,
  cy: number,
  r: number
): void {
  ctx.beginPath();
  switch (symbol) {
    case 'heart': {
      const topY = cy - r * 0.25;
      ctx.moveTo(cx, cy + r * 0.85);
      ctx.bezierCurveTo(cx - r * 1.15, cy + r * 0.15, cx - r * 1.05, topY - r * 0.75, cx, topY);
      ctx.bezierCurveTo(cx + r * 1.05, topY - r * 0.75, cx + r * 1.15, cy + r * 0.15, cx, cy + r * 0.85);
      break;
    }
    case 'star': {
      const spikes = 5;
      const outer = r * 0.95;
      const inner = r * 0.44;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const x = cx + Math.cos(angle) * rad;
        const y = cy + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    }
    case 'triangle': {
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const x = cx + Math.cos(angle) * r * 0.92;
        const y = cy + Math.sin(angle) * r * 0.92 + r * 0.12;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    }
    case 'square': {
      const half = r * 0.72;
      const rad = r * 0.22;
      ctx.roundRect(cx - half, cy - half, half * 2, half * 2, rad);
      break;
    }
    case 'diamond': {
      ctx.moveTo(cx, cy - r * 0.95);
      ctx.lineTo(cx + r * 0.75, cy);
      ctx.lineTo(cx, cy + r * 0.95);
      ctx.lineTo(cx - r * 0.75, cy);
      ctx.closePath();
      break;
    }
    case 'hexagon': {
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 - Math.PI / 6;
        const x = cx + Math.cos(angle) * r * 0.88;
        const y = cy + Math.sin(angle) * r * 0.88;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    }
    case 'crescent': {
      ctx.arc(cx - r * 0.08, cy, r * 0.82, 0.45 * Math.PI, 1.55 * Math.PI, false);
      ctx.arc(cx + r * 0.34, cy, r * 0.64, 1.45 * Math.PI, 0.55 * Math.PI, true);
      ctx.closePath();
      break;
    }
    case 'flower': {
      const petals = 6;
      for (let i = 0; i < petals; i++) {
        const angle = (i * Math.PI * 2) / petals;
        const px = cx + Math.cos(angle) * r * 0.46;
        const py = cy + Math.sin(angle) * r * 0.46;
        ctx.moveTo(px + r * 0.34, py);
        ctx.arc(px, py, r * 0.34, 0, Math.PI * 2);
      }
      break;
    }
  }
}

function createSymbolBadgeTexture(colorDef: OrbColorDefinition): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Soft glowing halo behind icon
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, 114);
  grad.addColorStop(0, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Crisp inner symbol with dark contrast outline + pure white core
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  drawSymbolPath(ctx, colorDef.symbol, size / 2, size / 2, 76);
  ctx.stroke();
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createMysteryBadgeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '900 148px "Nunito", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(51, 65, 85, 0.35)';
  ctx.shadowBlur = 10;
  ctx.fillText('?', size / 2, size / 2 + 8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createThemeSphereTexture(theme: OrbThemeId, colorDef: OrbColorDefinition): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich base gradient fill for deeper jelly contrast
  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, colorDef.accentHex);
  baseGrad.addColorStop(0.18, colorDef.hex);
  baseGrad.addColorStop(0.82, colorDef.hex);
  baseGrad.addColorStop(1, colorDef.emissiveHex);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  if (theme === 'classic') {
    // Subtle translucent jelly sheen bands
    const sheen = ctx.createRadialGradient(width * 0.5, height * 0.32, 16, width * 0.5, height * 0.5, 220);
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
  } else if (theme === 'candy') {
    // Diagonal sugar stripes
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    for (let x = -height; x < width + height; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 28, 0);
      ctx.lineTo(x - height + 28, height);
      ctx.lineTo(x - height, height);
      ctx.closePath();
      ctx.fill();
    }
    // Sugar sprinkles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 89) % (width - 40)) + 20;
      const sy = ((i * 53) % (height - 50)) + 25;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (theme === 'planet') {
    // Cosmic planetary cloud bands & craters
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(0, height * 0.22, width, 18);
    ctx.fillRect(0, height * 0.62, width, 24);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    ctx.fillRect(0, height * 0.44, width, 14);

    // Subtle starry speckles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 97 + 19) % (width - 20)) + 10;
      const sy = ((i * 61 + 13) % (height - 20)) + 10;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft crater circles
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width * 0.35, height * 0.52, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width * 0.7, height * 0.38, 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme === 'critter') {
    // Cute kawaii critter face centered at UV (0.5, 0.5) which faces the camera!
    const cx = width * 0.5;
    const cy = height * 0.52;

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 135, 165, 0.62)';
    ctx.beginPath();
    ctx.ellipse(cx - 52, cy + 16, 16, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 16, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big glossy eyes
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx - 32, cy - 8, 13, 0, Math.PI * 2);
    ctx.arc(cx + 32, cy - 8, 13, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 36, cy - 12, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 12, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Cute smile (varies slightly by color for fun personality)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (colorDef.id % 2 === 0) {
      // Cat ":3" smile
      ctx.arc(cx - 8, cy + 10, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 8, cy + 10, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      // Cheerful U smile
      ctx.arc(cx, cy + 6, 14, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Tiny accessible shape mark on forehead so colorblind clarity remains intact
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    drawSymbolPath(ctx, colorDef.symbol, cx, cy - 42, 13);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export class OrbTextureRegistry {
  private sphereCache = new Map<string, THREE.CanvasTexture>();
  private badgeCache = new Map<OrbColorId, THREE.CanvasTexture>();
  private mysteryTexture: THREE.CanvasTexture | null = null;

  getSphereTexture(theme: OrbThemeId, colorId: OrbColorId): THREE.CanvasTexture {
    const key = `${theme}:${colorId}`;
    let tex = this.sphereCache.get(key);
    if (!tex) {
      tex = createThemeSphereTexture(theme, ORB_COLORS[colorId]);
      this.sphereCache.set(key, tex);
    }
    return tex;
  }

  getBadgeTexture(colorId: OrbColorId): THREE.CanvasTexture {
    let tex = this.badgeCache.get(colorId);
    if (!tex) {
      tex = createSymbolBadgeTexture(ORB_COLORS[colorId]);
      this.badgeCache.set(colorId, tex);
    }
    return tex;
  }

  getMysteryTexture(): THREE.CanvasTexture {
    if (!this.mysteryTexture) {
      this.mysteryTexture = createMysteryBadgeTexture();
    }
    return this.mysteryTexture;
  }

  dispose(): void {
    for (const tex of this.sphereCache.values()) tex.dispose();
    for (const tex of this.badgeCache.values()) tex.dispose();
    this.mysteryTexture?.dispose();
    this.sphereCache.clear();
    this.badgeCache.clear();
    this.mysteryTexture = null;
  }
}
