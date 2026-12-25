// Sandstone: coursed blocks, carved pages, painted cornices, doorways with light behind them, and a tide line.
import { SHEET } from './carve.js';

export const stone = (make, carve) => make({
  attrs: 'attribute vec2 aWall; attribute vec4 aFace; varying vec2 vWall; varying vec4 vFace;', move: 'home = aFace.w; vWall = aWall; vFace = aFace;', uniforms: { tCarve: { value: carve } },
  head: /* glsl */`
    varying vec2 vWall; varying vec4 vFace; uniform sampler2D tCarve;
    vec3 paint(float h){ vec3 a = vec3(.035,.115,.34), b = vec3(.40,.075,.030), g = vec3(.045,.21,.135), y = vec3(.60,.36,.075); return h < .28 ? a : h < .54 ? b : h < .79 ? g : y; }`,
  surface: /* glsl */`
    vec2 wx = dFdx(vWall), wy = dFdy(vWall); float home = floor(vFace.w + .5), kind = floor(vFace.z + .5), dist = length(vW - cameraPosition), px = max(abs(wx.x) + abs(wy.x) + abs(wx.y) + abs(wy.y), 1e-4), up = step(.6, abs(N.y));
    vec3 T = normalize(cross(vec3(0., 1., .0001), N)), B = cross(N, T); vec2 slope = vec2(0.);
    vec4 cv = texture2D(tCarve, vFace.xy / vec2(${SHEET[0].toFixed(2)}, ${SHEET[1].toFixed(2)})); float on = kind == 1. ? 1. : 0.; cv.rg = (cv.rg - .5) * 4. * on; cv.ba *= on;
    vec2 q = vWall + vec2(home * 3.7, 0.); vec4 n0 = texture2D(uNoise, q * .035 + home * .17), n1 = texture2D(uNoise, q * .19), n2 = texture2D(uNoise, q * .83);
    // courses
    float CH = kind == 5. ? 1.1 : .56, CW = kind == 5. ? 1.7 : 1.28, row = floor(q.y / CH), sx = q.x + h1(row + home) * CW, col = floor(sx / CW); vec2 cell = vec2(fract(sx / CW) * CW, fract(q.y / CH) * CH);
    float jx = min(cell.x, CW - cell.x), jy = min(cell.y, CH - cell.y), jj = min(jx, jy) + (n1.a - .5) * .012, wj = .011 + px * .6, joint = (1. - smoothstep(wj * .4, wj * 1.7, jj)) * min(1., .03 / wj) * (kind > 1.5 && kind < 4.5 ? 0. : 1.), tone = h2(vec2(row, col + home * 7.));
    float chip = smoothstep(.10, .0, jj) * smoothstep(.55, .8, n1.g);
    vec3 alb = mix(vec3(.43,.335,.225), vec3(.69,.585,.43), n0.r * .55 + n1.g * .45); alb = mix(alb, alb * vec3(1.05,.93,.80), tone); alb *= .84 + .22 * tone; alb *= .80 + .40 * n2.b;
    alb = mix(alb, vec3(.34,.25,.17), .38 * smoothstep(.55, .80, n0.a) * (1. - up)); alb *= 1. - .55 * joint; alb = mix(alb, alb * 1.22, chip * .6);
    float worn = smoothstep(.30, .62, n0.g * .6 + n1.r * .5);
    if (kind == 1.) { float pig = smoothstep(.55, .95, cv.b) * step(.05, cv.a); alb = mix(alb, paint(cv.a) * (.7 + .6 * n2.b), pig * (.22 + .50 * worn)); alb *= 1. - .46 * smoothstep(.05, .60, cv.b) * (1. - .45 * pig); slope += cv.rg * 1.15 * (.6 + .4 * smoothstep(.1, .45, n1.b + .2)); }
    if (kind == 2.) { float p = vFace.x / .3, r = fract(p), id = mod(floor(p), 4.); slope.x += cos(r * 6.2832) * -.55 * smoothstep(.12, .02, px); vec3 tint = id < .5 ? vec3(.05,.15,.40) : id < 1.5 ? vec3(.50,.36,.20) : id < 2.5 ? vec3(.44,.09,.04) : vec3(.06,.25,.17); alb = mix(alb, tint * (.7 + .6 * n2.b), (.20 + .45 * worn) * smoothstep(.02, .10, vFace.y) * smoothstep(.0, .1, min(r, 1. - r) + .02)); alb *= 1. - .4 * smoothstep(.07, .0, min(r, 1. - r)); }
    if (kind == 3.) { float p = fract((vFace.x * 3.2 + vFace.y * .9)); slope.x += cos(p * 6.2832) * .5 * smoothstep(.10, .02, px); alb *= .82 + .22 * smoothstep(0., .2, min(p, 1. - p)); }
    float grain = smoothstep(26., 5., dist / vK); slope += (n1.rg - .5) * .22; if (grain > 0.) slope += (vec2(textureGrad(uNoise, q * .83 + vec2(.004, 0.), wx * .83, wy * .83).b, textureGrad(uNoise, q * .83 + vec2(0., .004), wx * .83, wy * .83).b) - n2.b) * 1.7 * grain;
    slope.y += (cell.y < CH * .5 ? 1. : -1.) * joint * (jy < jx ? .35 : 0.); slope.x += (cell.x < CW * .5 ? 1. : -1.) * joint * (jx <= jy ? .35 : 0.);
    vec3 G = N; N = normalize(N - T * slope.x - B * slope.y);
    // damp at the foot, and a line of silt where the flood has stood
    float tide = vW.y + (n1.g - .5) * .5, wet = smoothstep(1.1, .1, tide) * (1. - up * .4); alb *= mix(vec3(1.), vec3(.42,.42,.40), wet * .8); alb = mix(alb, vec3(.20,.16,.10), .5 * smoothstep(.10, .0, abs(tide - 1.05)) * (1. - up));
    float lit = max(dot(N, uMoon), 0.) * step(0., dot(G, uMoon) + .05); if (lit > .001) lit *= moonlit(vW, G);
    float s0 = faces(vF0, vW, G), s1 = faces(vF1, vW, G); vec3 E = dome(N) + uMoonCol * lit * .50 + fire(vF0, vK, vW, N) * s0 + fire(vF1, vK, vW, N) * s1 + lantern(vW, N) * faces(uBoat, vW, G) + lamp(vW, N) * faces(uKey, vW, G) * .34 + disc(vW, N) * faces(uDisc, vW, G);
    // light thrown up off the ripples
    vec2 rw = vec2(vWall.x * .23, vW.y * .30), rx = dFdx(rw), ry = dFdy(rw); if (vW.y < 3.6 * vK && up < .5) { float a = textureGrad(uNoise, rw + vec2(uTime * .013, uTime * .021), rx, ry).g, b = textureGrad(uNoise, rw * 1.3 - vec2(uTime * .017, uTime * .012), rx * 1.3, ry * 1.3).r; float ca = pow(clamp(1. - abs(a - b) * 3.2, 0., 1.), 2.4) * smoothstep(3.6 * vK, 0., vW.y) * (1. - up) * (kind > 4.5 ? .25 : 1.); E += ca * (uFireCol * (vF0.w * s0 + vF1.w * s1) * .024 + uMoonCol * .008); }
    c = alb * E;
    if (kind == 4.) {                                                       // a doorway, and the doorways beyond it, down to the lamp in the last room
      vec3 v = normalize(cameraPosition - vW); vec2 s = vec2(vFace.x, vFace.y), run = vec2(dot(v, T), dot(v, B)) / max(dot(v, G), .10) * vec2(1., .52); float open = 1., deep = .10; vec3 hit = vec3(0.); float done = 0.;
      for (int i = 0; i < 4; i++) { deep += .62; vec2 b = s - run * deep; float w = .5 * pow(.70, float(i) + 1.), h = pow(.80, float(i) + 1.); float e = max(abs(b.x) - w, b.y - h), seen = 1. - done, in01 = smoothstep(-.012, .012, e); float inside = step(abs(b.x), .56) * step(b.y, 1.06) * step(-.02, b.y);
        vec3 wall = uFireCol * vec3(1., .78, .52) * (.030 + .030 * float(i)) * (.55 + .9 * smoothstep(.0, .5, b.y)) * (.35 + .65 * inside) * (.7 + .5 * n1.g); wall *= mix(.45, 1., smoothstep(.0, .10, e)); if (b.y < 0.) wall *= 1.35; hit += wall * in01 * seen; done += in01 * seen; }
      vec2 b = s - run * deep; hit += uFireCol * vec3(1., .92, .72) * (1. - done) * (.55 + 1.5 * exp(-dot(b - vec2(0., .22), b - vec2(0., .22)) * 26.)); c = hit * (.5 + .5 * vF0.w);
    }`
});
