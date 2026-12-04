import * as THREE from 'three';

export interface SafeRendererResult {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
}

export const WEBGL_UNAVAILABLE_ERROR = 'WEBGL_UNAVAILABLE';

/**
 * Safely creates a Three.js WebGLRenderer by checking WebGL2 context availability first.
 * Avoids calling WebGLRenderer constructor when WebGL is blocked/unavailable (preventing
 * noisy console errors and uncaught crashes) and never calls WEBGL_lose_context.loseContext().
 */
export function createSafeWebGLRenderer(options?: {
  alpha?: boolean;
  antialias?: boolean;
}): SafeRendererResult | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  const alpha = Boolean(options?.alpha);
  const wantAntialias = options?.antialias ?? true;

  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha,
      antialias: wantAntialias,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    }) as WebGL2RenderingContext | null;
  } catch {
    gl = null;
  }

  if (!gl) {
    try {
      gl = canvas.getContext('webgl2', {
        alpha,
        antialias: false,
        depth: true,
        stencil: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }) as WebGL2RenderingContext | null;
    } catch {
      gl = null;
    }
  }

  if (!gl) {
    return null;
  }

  let isSoftwareGl = false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    isSoftwareGl = false;
  }

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      alpha,
      antialias: wantAntialias && !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
    });
    return { renderer, isSoftwareGl };
  } catch {
    return null;
  }
}
