import type { WebGLRenderer } from 'three'

/** Without a graphics card the scene would stutter, so visitors get still pictures. */
export function drawsOnProcessor(renderer: WebGLRenderer) {
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return !!info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
}
