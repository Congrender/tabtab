"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Draws a fragment shader over a canvas and averages `frames` noisy passes into a clean picture, then stops.
 * The shader gets `R` (canvas size) and `fr` (pass number), and must write its color through POST(c):
 * passes are summed as linear light and `tone` (GLSL body: vec3 c in, vec3 out) turns the average into screen color.
 */
export type Uniforms = Record<string, number | number[]>;
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/** Film-like curve, for `tone`. */
export const FILM = "c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));";

/** GLSL helpers: sampling, and GGX reflections (`spec`) of whatever `env` returns. Define vec3 env(vec3 direction) after it. */
export const TOOLS = `
vec3 env(vec3 d);
const float PI=3.14159265;
float box(vec3 d,vec3 c,vec2 s,float soft){vec3 n=normalize(c);float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d*length(c)/t-c;vec3 u=normalize(cross(vec3(0.,1.,.01),n)),v=cross(n,u);vec2 a=abs(vec2(dot(q,u),dot(q,v)))-s;return (1.-smoothstep(-soft,soft,a.x))*(1.-smoothstep(-soft,soft,a.y));}
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 seq(float i,float r){return fract(vec2(i*.754877666+r,i*.569840291+fract(r*97.31)));}
mat3 basis(vec3 n){vec3 a=abs(n.y)<.99?vec3(0.,1.,0.):vec3(1.,0.,0.);vec3 t=normalize(cross(a,n));return mat3(t,cross(n,t),n);}
vec3 ggx(vec2 u,float a){float ph=2.*PI*u.x,c=sqrt((1.-u.y)/(1.+(a*a-1.)*u.y)),s=sqrt(max(0.,1.-c*c));return vec3(s*cos(ph),s*sin(ph),c);}
float gs(float x,float a){float k=a*.5;return x/(x*(1.-k)+k);}
vec3 spec(vec3 n,vec3 v,float r,vec3 f0,float rnd,out vec3 F){float a=max(.002,r*r);mat3 B=basis(n);vec3 s=vec3(0.);F=vec3(0.);const int N=40;
 for(int i=0;i<N;i++){vec3 h=B*ggx(seq(float(i)+.5,rnd),a);float vh=max(dot(v,h),1e-4);vec3 l=reflect(-v,h);float nl=dot(n,l),nh=max(dot(n,h),1e-4),nv=max(dot(n,v),1e-3);vec3 f=f0+(1.-f0)*pow(1.-vh,5.);F+=f;if(nl>0.)s+=env(l)*f*gs(nl,a)*gs(nv,a)*vh/(nh*nv);}F/=float(N);return s/float(N);}
`;

/** TOOLS with a ready `env`: a studio with three softboxes. */
export const STUDIO = `${TOOLS}
vec3 env(vec3 d){vec3 c=mix(vec3(.10,.11,.13),vec3(.26,.28,.32),smoothstep(-.2,.9,d.y));if(d.y<0.)c=mix(c,vec3(.17,.165,.16),smoothstep(0.,-.12,d.y));
 c+=vec3(1.,.97,.92)*7.*box(d,vec3(-2.6,2.6,1.8),vec2(1.1,.8),.06);c+=vec3(.75,.86,1.)*3.*box(d,vec3(3.4,.9,.8),vec2(.35,1.5),.05);c+=vec3(1.)*2.*box(d,vec3(.4,3.4,-1.8),vec2(1.6,.35),.08);return c;}
`;

/**
 * `resolve` (GLSL defining vec3 resolve(vec2 pixel), with the averaged picture in `T` and the pass count in `fr`)
 * can filter the picture before `tone`. It is skipped on devices without float buffers.
 */
export function useShade(fragment: string, uniforms: Uniforms, tone: string, frames = 24, resolve = "vec3 resolve(vec2 p){return texture2D(T,p/R).rgb/fr;}") {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<(() => void) | null>(null);
  const current = useRef(uniforms);
  current.current = uniforms;
  const passes = useRef(frames);
  passes.current = frames;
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
    const show = float ? program(`uniform sampler2D T;${resolve}\nvoid main(){gl_FragColor=vec4(tone(resolve(gl_FragCoord.xy)),1.);}`) : null;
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
      for (const p of show ? [show, main] : [main]) {
        gl.useProgram(p);
        gl.uniform2f(loc(p, "R"), c.width, c.height);
        for (const [name, v] of Object.entries(current.current)) {
          if (typeof v === "number") gl.uniform1f(loc(p, name), v);
          else gl.uniform3f(loc(p, name), v[0], v[1], v[2]);
        }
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
          gl.uniform1f(loc(show, "fr"), k);
        } else if (k === 1) gl.disable(gl.BLEND);
        else {
          gl.enable(gl.BLEND);
          gl.blendColor(0, 0, 0, 1 / k);
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (k < passes.current) frame = requestAnimationFrame(pass);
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
  }, [fragment, tone, resolve]);

  const key = JSON.stringify([uniforms, frames]);
  useEffect(() => draw.current?.(), [key]);
  return { canvas, failed };
}

/** "#rrggbb" to linear light. */
export const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
