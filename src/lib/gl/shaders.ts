/* The built-in looks: flat color or picture (paper, lines, glows), and lit (stone, metal, plastic). */

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
#define texture2D texture
`;
export const VERT = `${HEAD}#define attribute in
#define varying out
uniform mat4 modelMatrix, viewMatrix, modelViewMatrix, projectionMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition;
in vec3 position; in vec3 normal; in vec2 uv;
`;
export const FRAG = `${HEAD}#define varying in
#define gl_FragColor outColor
uniform vec3 cameraPosition;
out vec4 outColor;
`;

const PLACE = `
#ifdef INSTANCED
  in mat4 instanceMatrix;
  #define MODEL (modelMatrix * instanceMatrix)
#else
  #define MODEL modelMatrix
#endif
`;
const SRGB = `vec3 srgb(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }`;

export const flatVert = `${PLACE}
#ifdef TINTED
  in vec3 instanceColor;
#endif
uniform vec4 uMapT; out vec2 vUv; out vec3 vTint; out float vFar;
void main() {
  vUv = uv * uMapT.xy + uMapT.zw;
#ifdef TINTED
  vTint = instanceColor;
#else
  vTint = vec3(1.0);
#endif
  vec4 mv = viewMatrix * MODEL * vec4(position, 1.0);
  vFar = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
export const flatFrag = `
uniform vec3 uColor, uFog; uniform float uOpacity; uniform vec2 uFogAt; in vec2 vUv; in vec3 vTint; in float vFar;
#ifdef MAP
  uniform sampler2D uMap;
#endif
${SRGB}
void main() {
  vec4 c = vec4(uColor * vTint, uOpacity);
#ifdef MAP
  c *= texture(uMap, vUv);
#endif
  if (c.a < 0.002) discard;
  if (uFogAt.y > 0.0) c.rgb = mix(c.rgb, uFog, smoothstep(uFogAt.x, uFogAt.y, vFar));
  outColor = vec4(srgb(c.rgb), c.a);
}`;

export const litVert = `${PLACE}
uniform mat3 uTurn; uniform vec4 uMapT; uniform mat4 uShadowM; out vec3 vW, vN; out vec2 vUv; out vec4 vS;
void main() {
  vec4 w = MODEL * vec4(position, 1.0);
  vW = w.xyz; vN = uTurn * normal; vUv = uv * uMapT.xy + uMapT.zw;
  vS = uShadowM * vec4(w.xyz + normalize(vN) * 0.012, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const litFrag = `
uniform vec3 uColor, uEmissive; uniform float uRough, uMetal, uCoat, uOpacity, uEnv, uShadowOn;
uniform vec3 uSpotAt, uSpotTo, uSpotColor; uniform vec3 uSpotK; uniform vec3 uPointAt[2], uPointColor[2]; uniform float uPointFar[2];
uniform sampler2DShadow uShadow; in vec3 vW, vN; in vec2 vUv; in vec4 vS;
#ifdef MAP
  uniform sampler2D uMap;
#endif
${SRGB}
float glow(vec3 d, vec3 at, float size, float soft) { return smoothstep(cos(min(size + soft, 3.1)), cos(max(size - soft, 0.0)), dot(d, at)); }
// A photo studio at night: a large soft light above, a cool strip on the right, a low one behind.
vec3 studio(vec3 d, float rough) {
  float s = 0.05 + rough * 0.95;
  vec3 c = mix(vec3(0.035, 0.04, 0.04), vec3(0.24, 0.28, 0.28), smoothstep(-0.5 - s, 1.0 + s, d.y));
  float calm = 1.0 / (1.0 + s * 1.7);
  c += vec3(2.3, 2.3, 2.15) * glow(d, normalize(vec3(-0.45, 0.82, 0.4)), 0.42, s) * calm;
  c += vec3(0.75, 0.95, 1.0) * glow(vec3(d.x, d.y * 0.35, d.z), normalize(vec3(0.95, 0.05, 0.2)), 0.2, s) * calm;
  c += vec3(0.5, 0.6, 0.6) * glow(d, normalize(vec3(-0.6, 0.2, -0.8)), 0.45, s) * calm;
  return c;
}
float D(float nh, float a) { float a2 = a * a; float k = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * k * k); }
float V(float nv, float nl, float a) { return 0.5 / mix(2.0 * nl * nv, nl + nv, a); }
vec3 lit(vec3 n, vec3 v, vec3 l, vec3 power, vec3 base, vec3 f0, float a) {
  float nl = max(dot(n, l), 0.0); vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.0);
  vec3 f = f0 + (1.0 - f0) * pow(1.0 - max(dot(v, h), 0.0), 5.0);
  vec3 c = base / 3.14159 + f * D(nh, a) * V(max(dot(n, v), 0.01), nl, a);
  if (uCoat > 0.0) c += uCoat * 0.05 * D(nh, 0.06) * V(max(dot(n, v), 0.01), nl, 0.06);
  return c * power * nl;
}
float shade() {
  if (uShadowOn < 0.5) return 1.0;
  vec3 p = vS.xyz / vS.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 1.0;
  float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + 0.5) / 12.0) * 0.0042; float t = float(i) * 2.39996 + spin;
    sum += texture(uShadow, vec3(p.xy + vec2(cos(t), sin(t)) * r, p.z - 0.0009));
  }
  return sum / 12.0;
}
vec3 neutral(vec3 c) {
  float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o;
  float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c;
  float d = 0.24; float np = 1.0 - d * d / (p + d - 0.76); c *= np / p;
  return mix(c, vec3(np), 1.0 - 1.0 / (0.15 * (p - np) + 1.0));
}
void main() {
  vec4 tex = vec4(uColor, uOpacity);
#ifdef MAP
  tex *= texture(uMap, vUv);
#endif
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(cameraPosition - vW);
#ifdef MIRROR
  n = -n;
#endif
  float a = max(uRough * uRough, 0.02), nv = max(dot(n, v), 0.0);
  vec3 base = tex.rgb * (1.0 - uMetal), f0 = mix(vec3(0.04), tex.rgb, uMetal);
  vec3 c = uEmissive;
  vec3 far = uSpotAt - vW; float len = length(far); vec3 l = far / len;
  float cone = smoothstep(uSpotK.x, uSpotK.y, dot(l, normalize(uSpotAt - uSpotTo)));
  float cut = clamp(1.0 - pow(len / uSpotK.z, 4.0), 0.0, 1.0);
  if (cone > 0.0) c += lit(n, v, l, uSpotColor * cone * cut * cut / (len * len) * shade(), base, f0, a);
  for (int i = 0; i < 2; i++) {
    if (uPointFar[i] <= 0.0) continue;
    far = uPointAt[i] - vW; len = length(far); cut = clamp(1.0 - pow(len / uPointFar[i], 4.0), 0.0, 1.0);
    c += lit(n, v, far / len, uPointColor[i] * cut * cut / (len * len), base, f0, a);
  }
  vec3 back = reflect(-v, n);
  c += base * mix(vec3(0.13, 0.15, 0.15), vec3(0.46, 0.5, 0.49), n.y * 0.5 + 0.5) * uEnv;
  vec3 edge = f0 + (max(vec3(1.0 - uRough), f0) - f0) * pow(1.0 - nv, 5.0);
  c += edge * studio(back, uRough) * uEnv;
  if (uCoat > 0.0) c += uCoat * (0.04 + 0.96 * pow(1.0 - nv, 5.0)) * studio(back, 0.12) * uEnv;
  outColor = vec4(srgb(neutral(c)), tex.a);
}`;
export const depthVert = `${PLACE} void main() { gl_Position = projectionMatrix * viewMatrix * MODEL * vec4(position, 1.0); }`;
export const depthFrag = `void main() { outColor = vec4(1.0); }`;
