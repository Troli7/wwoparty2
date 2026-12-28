import * as T from "three";
import { renderer, scene, camera, resize, sun } from "./world";
const panel = document.querySelector<HTMLElement>("#stats")!,
  quality = document.querySelector<HTMLSelectElement>("#quality")!,
  toggle = document.querySelector<HTMLInputElement>("#showStats")!;
quality.value = localStorage.getItem("quality") || "medium";
toggle.checked = localStorage.getItem("showStats") === "1";
panel.hidden = !toggle.checked;
toggle.onchange = () => {
  localStorage.setItem("showStats", toggle.checked ? "1" : "0");
  panel.hidden = !toggle.checked;
};
const size = new T.Vector2();
const target = new T.WebGLRenderTarget(1, 1, {
  depthTexture: new T.DepthTexture(1, 1),
  samples: 0,
});
const quad = new T.Scene(),
  lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const material = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    picture: { value: target.texture },
    depthMap: { value: target.depthTexture },
    texel: { value: new T.Vector2() },
  },
  vertexShader: `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 coord;
uniform sampler2D picture,depthMap;
uniform vec2 texel;
float linearZ(vec2 uv){return 15./(150.-texture2D(depthMap,uv).r*149.9);}
void main(){
 vec3 c=texture2D(picture,coord).rgb,light=vec3(0.);
 float z=linearZ(coord),occ=0.;
 for(int i=0;i<8;i++){
 float a=float(i)*.785398;
 vec2 dir=vec2(cos(a),sin(a))*texel;
 float diff=z-linearZ(coord+dir*4.);
 occ+=smoothstep(.025,.19,diff)*(1.-smoothstep(.22,1.35,diff));
 light+=max(vec3(0.),texture2D(picture,coord+dir*(5.+mod(float(i),2.)*5.)).rgb-.68);
 }
 c=c*(1.-occ*.024)+light*.047;
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.065);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <colorspace_fragment>
}`,
});
quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
function apply() {
  const value = quality.value;
  localStorage.setItem("quality", value);
  renderer.shadowMap.enabled = value !== "low";
  const resolution = value === "high" ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== resolution) {
    sun.shadow.mapSize.setScalar(resolution);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  if (value !== "high") target.dispose();
  resize();
  quality.blur();
}
quality.onchange = apply;
apply();
let start = performance.now(),
  frames = 0,
  peak = 0,
  ping = 0,
  previous = start;
export function latency(ms: number) {
  ping = ms;
}
export function render(now: number) {
  const high = quality.value === "high";
  if (high) {
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x, size.y);
    material.uniforms.texel.value.set(1 / size.x, 1 / size.y);
    renderer.setRenderTarget(target);
  }
  renderer.render(scene, camera);
  const calls = renderer.info.render.calls;
  if (high) {
    renderer.setRenderTarget(null);
    renderer.render(quad, lens);
  }
  if (!toggle.checked) {
    previous = now;
    start = now;
    frames = peak = 0;
    return;
  }
  peak = Math.max(peak, now - previous);
  previous = now;
  frames++;
  if (now - start >= 1000) {
    panel.textContent =
      Math.round((1000 * frames) / (now - start)) +
      " FPS  ·  " +
      Math.round(peak) +
      " ms maks.  ·  " +
      ping +
      " ms ping  ·  " +
      calls +
      " wywołań";
    frames = peak = 0;
    start = now;
  }
}
