"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Draws a fragment shader over a canvas and averages `frames` noisy passes into a clean picture, then stops.
 * The shader gets `R` (canvas size) and `fr` (pass number), and must write its color through POST(c):
 * passes are summed as linear light and `tone` (GLSL body: vec3 c in, vec3 out) turns the average into screen color.
 */
export type Uniforms = Record<string, number | number[]>;
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

export function useShade(fragment: string, uniforms: Uniforms, tone: string, frames = 24) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<(() => void) | null>(null);
  const current = useRef(uniforms);
  current.current = uniforms;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const c = canvas.current!;
    const options = { antialias: false, preserveDrawingBuffer: true };
    const gl2 = c.getContext("webgl2", options) as WebGL2RenderingContext | null;
    const gl: WebGLRenderingContext | null = gl2 ?? (c.getContext("webgl", options) as WebGLRenderingContext | null);
    if (!gl) return setFailed(true);
    // Without float buffers the passes are blended on the canvas itself, after tone mapping.
    const float = !!gl2?.getExtension("EXT_color_buffer_float");

    const program = (source: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 R;uniform float fr;vec3 tone(vec3 c){${tone}}\n${source}`]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, "p");
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    };
    const main = program(`#define POST(c) ${float ? "(c)" : "tone(c)"}\n${fragment}`);
    const show = float ? program("uniform sampler2D T;void main(){gl_FragColor=vec4(tone(texture2D(T,gl_FragCoord.xy/R).rgb/fr),1.);}") : null;
    if (!main || (float && !show)) return setFailed(true);
    const sum = show && { texture: gl.createTexture(), buffer: gl.createFramebuffer() };

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    let frame = 0;
    const loc = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    draw.current = () => {
      cancelAnimationFrame(frame);
      gl.useProgram(main);
      gl.uniform2f(loc(main, "R"), c.width, c.height);
      for (const [name, v] of Object.entries(current.current)) {
        if (typeof v === "number") gl.uniform1f(loc(main, name), v);
        else gl.uniform3f(loc(main, name), v[0], v[1], v[2]);
      }
      if (sum) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, sum.buffer);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      let k = 0;
      const pass = () => {
        k++;
        gl.useProgram(main);
        gl.uniform1f(loc(main, "fr"), k);
        if (sum && show) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, sum.buffer);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.disable(gl.BLEND);
          gl.useProgram(show);
          gl.uniform2f(loc(show, "R"), c.width, c.height);
          gl.uniform1f(loc(show, "fr"), k);
        } else if (k === 1) gl.disable(gl.BLEND);
        else {
          gl.enable(gl.BLEND);
          gl.blendColor(0, 0, 0, 1 / k);
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (k < frames) frame = requestAnimationFrame(pass);
      };
      pass();
    };

    const resize = new ResizeObserver(() => {
      if (!c.clientWidth) return;
      const scale = Math.min(devicePixelRatio, 1.5);
      c.width = c.clientWidth * scale;
      c.height = c.clientHeight * scale;
      gl.viewport(0, 0, c.width, c.height);
      if (sum && gl2) {
        gl2.bindTexture(gl2.TEXTURE_2D, sum.texture);
        gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.RGBA16F, c.width, c.height, 0, gl2.RGBA, gl2.HALF_FLOAT, null);
        gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_MIN_FILTER, gl2.NEAREST);
        gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_MAG_FILTER, gl2.NEAREST);
        gl2.bindFramebuffer(gl2.FRAMEBUFFER, sum.buffer);
        gl2.framebufferTexture2D(gl2.FRAMEBUFFER, gl2.COLOR_ATTACHMENT0, gl2.TEXTURE_2D, sum.texture, 0);
        gl2.bindFramebuffer(gl2.FRAMEBUFFER, null);
      }
      draw.current?.();
    });
    resize.observe(c);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      draw.current = null;
    };
  }, [fragment, tone, frames]);

  const key = JSON.stringify(uniforms);
  useEffect(() => draw.current?.(), [key]);
  return { canvas, failed };
}

/** "#rrggbb" to linear light. */
export const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
