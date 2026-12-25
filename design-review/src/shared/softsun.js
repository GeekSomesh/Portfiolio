// Percentage-closer soft shadows for the sun: crisp where things touch, softer with distance.
// Only affects renderers that use BasicShadowMap. light.shadow.radius carries the sun's
// apparent size, expressed as shadow-map UV per unit of normalised depth (see sunRadius).
import { ShaderChunk } from 'three';

let done = false;

export function installSoftSun({ search = 12, taps = 24 } = {}) {
  if (done) return;
  const src = ShaderChunk.shadowmap_pars_fragment;
  // The basic version is the last getShadow in the chunk. Comments are stripped from three's build, so match code only.
  const a = src.lastIndexOf('float getShadow('), tail = 'return mix( 1.0, shadow, shadowIntensity );', e = src.indexOf(tail, a), b = src.indexOf('}', e) + 1;
  if (a < 0 || e < 0) { console.warn('soft sun: shader chunk changed, using hard shadows'); return; }
  const body = /* glsl */`

    float ssNoise( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
    vec2 ssDisk( int i, int n, float phi ) {
      float r = sqrt( ( float( i ) + 0.5 ) / float( n ) );
      float t = float( i ) * 2.399963229728653 + phi;
      return vec2( cos( t ), sin( t ) ) * r;
    }

    float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      shadowCoord.xyz /= shadowCoord.w;
      shadowCoord.z += shadowBias;
      bool inside = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0 && shadowCoord.z <= 1.0;
      if ( ! inside ) return 1.0;

      float phi = ssNoise( gl_FragCoord.xy ) * 6.28318530718;
      float texel = 1.0 / shadowMapSize.x;
      float reach = max( shadowRadius * shadowCoord.z * 0.6, texel * 2.0 );
      float sum = 0.0, hits = 0.0;
      for ( int i = 0; i < ${search}; i ++ ) {
        // Squeezed towards the middle, so small things sitting on a surface are found as reliably as distant ones
        float d = textureLod( shadowMap, shadowCoord.xy + ssDisk( i, ${search}, phi ) * sqrt( ( float( i ) + 0.5 ) / ${search}.0 ) * reach, 0.0 ).r;
        if ( d < shadowCoord.z ) { sum += d; hits += 1.0; }
      }
      if ( hits < 0.5 ) return 1.0;
      float soft = clamp( ( shadowCoord.z - sum / hits ) * shadowRadius, texel * 1.2, reach * 1.6 );
      float lit = 0.0;
      for ( int i = 0; i < ${taps}; i ++ ) {
        lit += step( shadowCoord.z, textureLod( shadowMap, shadowCoord.xy + ssDisk( i, ${taps}, phi + 1.7 ) * soft, 0.0 ).r );
      }
      // One or two stray hits are the edge of a shadow too small to resolve. Fade those out instead of drawing them as dots.
      return mix( 1.0, lit / float( ${taps} ), shadowIntensity * smoothstep( 0.0, ${(search * 0.16).toFixed(2)}, hits ) );
    }
  `;
  ShaderChunk.shadowmap_pars_fragment = src.slice(0, a) + body + src.slice(b);
  done = true;
}

// angle: apparent radius of the sun in degrees. The real sun is about 0.27; 1 to 2 reads as a soft morning.
export const sunRadius = (light, angle) => {
  const c = light.shadow.camera;
  return ((c.far - c.near) * Math.tan(angle * Math.PI / 180)) / (c.right - c.left);
};
