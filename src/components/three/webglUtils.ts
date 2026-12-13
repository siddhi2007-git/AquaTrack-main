import * as THREE from 'three';

let cachedSupport: { webgl: boolean; isSoftwareGl: boolean } | null = null;

export function detectWebGLCapabilities(): { webgl: boolean; isSoftwareGl: boolean } {
  if (cachedSupport) return cachedSupport;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { webgl: false, isSoftwareGl: true };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSupport = { webgl: false, isSoftwareGl: true };
      return cachedSupport;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    cachedSupport = { webgl: true, isSoftwareGl };
    return cachedSupport;
  } catch {
    cachedSupport = { webgl: false, isSoftwareGl: true };
    return cachedSupport;
  }
}

export function createSandCausticTexture(category: 'freshwater' | 'saltwater' | 'reef'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base substrate color
    ctx.fillStyle = category === 'freshwater' ? '#2c251d' : '#c9c2b2';
    ctx.fillRect(0, 0, 512, 512);

    // Fine granular sand / aquasoil speckles
    for (let i = 0; i < 4200; i++) {
      const x = (i * 73) % 512;
      const y = ((i * 197) + Math.floor(i / 512) * 31) % 512;
      const shade = i % 3 === 0 ? 18 : i % 3 === 1 ? -14 : 6;
      if (category === 'freshwater') {
        ctx.fillStyle = `rgb(${48 + shade}, ${40 + shade}, ${32 + shade})`;
      } else {
        ctx.fillStyle = `rgb(${204 + shade}, ${196 + shade}, ${178 + shade})`;
      }
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle organic underwater caustic net
    ctx.strokeStyle =
      category === 'freshwater'
        ? 'rgba(117, 230, 218, 0.14)'
        : 'rgba(117, 230, 218, 0.34)';
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 8; row++) {
      ctx.beginPath();
      for (let col = 0; col <= 16; col++) {
        const px = (col / 16) * 512;
        const py = row * 64 + Math.sin(col * 0.9 + row * 1.4) * 18;
        if (col === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 4;
  return tex;
}

export function createFishPatternTexture(
  primary: string,
  stripe: string,
  accent: string,
  pattern: 'clown' | 'tang' | 'tetra' | 'angel'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.75, primary);
    grad.addColorStop(1, accent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    if (pattern === 'clown') {
      ctx.fillStyle = '#0a1620';
      [68, 134, 198].forEach((x) => {
        ctx.fillRect(x - 12, 0, 24, 128);
      });
      ctx.fillStyle = stripe;
      [68, 134, 198].forEach((x) => {
        ctx.fillRect(x - 8, 0, 16, 128);
      });
    } else if (pattern === 'tang') {
      ctx.fillStyle = stripe;
      ctx.beginPath();
      ctx.ellipse(125, 58, 72, 26, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 42, 128);
    } else if (pattern === 'tetra') {
      ctx.fillStyle = stripe;
      ctx.fillRect(0, 32, 256, 26);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 58, 170, 32);
    } else if (pattern === 'angel') {
      ctx.fillStyle = stripe;
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(72 + i * 24, 10, 9, 108);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRockTexture(category: 'freshwater' | 'saltwater' | 'reef'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = category === 'freshwater' ? '#3b4244' : category === 'reef' ? '#5c4b69' : '#6c6872';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 900; i++) {
      const x = (i * 53) % 256;
      const y = (i * 113) % 256;
      const r = 2 + (i % 7);
      if (category === 'reef' && i % 5 === 0) {
        ctx.fillStyle = 'rgba(138, 79, 148, 0.45)';
      } else if (category === 'freshwater' && i % 6 === 0) {
        ctx.fillStyle = 'rgba(54, 99, 72, 0.35)';
      } else {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
