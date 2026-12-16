precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uApproach;
uniform float uIntensity;
uniform float uQuality;
uniform float uPageScroll;
uniform vec2 uResolution;
uniform vec2 uAxis;
uniform vec3 uCursorLens;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Fast Keplerian differential rotation without winding distortion or contrast dips.
// Only evaluated when radial bounds confirm visible plasma energy (> 0.003).
float samplePlasma(float r, float phi) {
  // Exact Keplerian orbital frequency Omega ~ r^(-3/2) using fast hardware rsqrt
  float omega = 1.95 * inversesqrt(r * r * r);
  vec2 cycle = fract(uTime * 0.036 + vec2(0.0, 0.5)) - 0.5;
  vec2 angle = phi - cycle * 11.0 * omega;
  float blend = smoothstep(0.0, 0.5, abs(cycle.x) * 2.0);
  float phaseMix = mix(angle.x, angle.y, blend);

  float eddy = 0.5;
  if (uQuality > 0.25) {
    vec2 uv0 = vec2(r * 5.2 + sin(angle.x * 2.0 + r * 2.9) * 0.55, sin(angle.x) * 1.55 + cos(angle.x * 3.0) * 0.5);
    vec2 uv1 = vec2(r * 5.2 + sin(angle.y * 2.0 + r * 2.9) * 0.55, sin(angle.y) * 1.55 + cos(angle.y * 3.0) * 0.5);
    float n0 = valueNoise(uv0);
    float n1 = valueNoise(uv1);
    eddy = mix(n0, n1, blend);
    if (uQuality > 0.75) {
      vec2 hfUv = vec2(r * 11.4, phaseMix * 1.8);
      eddy = eddy * 0.72 + valueNoise(hfUv) * 0.28;
    }
  } else {
    // Ultra-fast procedural harmonic swirls for Lite profile
    eddy = 0.5 + 0.34 * sin(phaseMix * 3.0 + r * 6.5) * cos(phaseMix * 2.0 - r * 3.2);
  }

  float rings = 0.5 + 0.5 * sin(r * 21.0 + eddy * 4.4);
  float wisps = 0.5 + 0.5 * sin(r * 48.0 - eddy * 3.0 + phaseMix * 2.0);
  return clamp(0.24 + 0.46 * eddy + 0.24 * rings + 0.16 * wisps, 0.0, 1.25);
}

vec3 shadeDisk(float r, float phi, float doppler, float exposure) {
  float inMask = smoothstep(0.99, 1.22, r);
  float outMask = 1.0 - smoothstep(2.05, 4.75, r);
  float env = inMask * outMask;
  // Early bailout: skip all noise/trig on empty outer-sky pixels
  if (env <= 0.003) return vec3(0.0);

  float radialDrop = pow(clamp(1.12 / max(r - 0.68, 0.26), 0.0, 2.0), 1.55);
  float plasma = samplePlasma(r, phi);
  float energy = clamp(env * radialDrop * (0.22 + 0.88 * plasma) * doppler * exposure, 0.0, 2.35);

  vec3 ember = vec3(0.42, 0.095, 0.018);
  vec3 amber = vec3(0.92, 0.40, 0.088);
  vec3 cream = vec3(1.00, 0.88, 0.70);

  vec3 col = mix(ember, amber, smoothstep(0.02, 0.48, energy));
  col = mix(col, cream, smoothstep(0.58, 1.56, energy));
  return col * energy;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float isPortrait = 1.0 - smoothstep(0.82, 1.12, aspect);

  // Full-scale heroic composition across desktop & portrait viewports
  float scrollWave = sin(uPageScroll * 3.14159);
  vec2 deskAnchor = vec2(0.62 + 0.03 * scrollWave, 0.515 - 0.02 * uPageScroll);
  vec2 mobAnchor = vec2(0.50, mix(0.65, 0.55, smoothstep(0.05, 0.25, uPageScroll)));
  vec2 anchor = mix(deskAnchor, mobAnchor, isPortrait);

  float baseScale = mix(min(0.275, aspect * 0.285), min(0.215, aspect * 0.375), isPortrait);
  float approachZoom = 1.0 + 0.62 * uApproach * uApproach + 0.06 * sin(uPageScroll * 6.28318);
  float scale = baseScale * approachZoom;

  vec2 p = (vUv - anchor) * vec2(aspect, 1.0) / scale;

  // Desktop High-tier subtle gravitational cursor warping
  if (uQuality > 0.75 && uCursorLens.z > 0.002) {
    vec2 ptrDelta = (vUv - uCursorLens.xy) * vec2(aspect, 1.0) / scale;
    p -= ptrDelta * (0.042 / (dot(ptrDelta, ptrDelta) + 0.78)) * uCursorLens.z;
  }

  float px = 1.0 / (max(uResolution.y, 1.0) * scale);

  // Inclined 3D equatorial roll (-18.5 deg initial, tilting gracefully with scroll)
  float sinRoll = -0.317 + 0.065 * uApproach + 0.072 * scrollWave;
  float cosRoll = sqrt(1.0 - sinRoll * sinRoll);
  vec2 uDisk = vec2(cosRoll * p.x - sinRoll * p.y, sinRoll * p.x + cosRoll * p.y);
  float x = uDisk.x;
  float y = uDisk.y;

  // Schwarzschild/Kerr shadow boundary
  float b = length(vec2(x + 0.026, y));
  float shadowEdge = smoothstep(0.985 - px * 1.4, 1.015 + px * 1.4, b);
  float sinInc = 0.228 - 0.028 * uApproach;
  float invSinInc = 1.0 / max(sinInc, 0.14);

  // -------------------------------------------------------------------------
  // 1. Direct Foreground Equatorial Apron & Seam-Free Wing Partition
  // -------------------------------------------------------------------------
  float wingSplit = smoothstep(-0.06, 0.08, y);
  float inFrontMask = 1.0 - wingSplit;
  float frontWarp = 1.0 / (1.0 + 0.055 * (y * invSinInc));
  float xFront = x * frontWarp;
  float zFront = -(y * invSinInc) * frontWarp;
  float rFront = length(vec2(xFront, zFront));

  vec3 frontDisk = vec3(0.0);
  float frontDensity = 0.0;
  if (inFrontMask > 0.004 && rFront < 4.75) {
    float phiFront = atan(zFront, xFront);
    float dopplerFront = 1.0 - 0.36 * (xFront / max(rFront, 0.8));
    frontDisk = shadeDisk(rFront, phiFront, dopplerFront, 0.88) * inFrontMask;
    frontDensity = clamp(
      (frontDisk.r * 1.45 + inFrontMask * smoothstep(1.02, 1.28, rFront) * (1.0 - smoothstep(2.4, 4.2, rFront))) * 0.92,
      0.0,
      0.96
    );
  }

  // -------------------------------------------------------------------------
  // 2. Unified Far-Side Lensed Einstein Dome + Secondary Lower Crescent
  // -------------------------------------------------------------------------
  vec3 backLensed = vec3(0.0);
  vec3 lowerCrest = vec3(0.0);
  vec3 photonCol = vec3(0.0);
  vec3 color = vec3(0.0);

  if (shadowEdge > 0.004) {
    float rearWeight = shadowEdge * wingSplit;
    if (rearWeight > 0.004) {
      float rFlat = length(vec2(x, y * invSinInc));
      float rDome = 1.04 + max(b - 1.0, 0.0) * 1.88;
      float hFillet = clamp(0.5 + 0.5 * (rDome - rFlat) / 0.58, 0.0, 1.0);
      float rFillet = mix(rDome, rFlat, hFillet) - 0.58 * hFillet * (1.0 - hFillet);
      float rLensed = mix(rFlat, rFillet, smoothstep(-0.18, 0.14, y));

      if (rLensed < 4.75) {
        float phiBack = atan(-y * invSinInc, x);
        float dopplerBack = 1.0 - 0.34 * (x / max(rLensed, 0.8));
        backLensed = shadeDisk(rLensed, phiBack, dopplerBack, 0.84) * rearWeight;
      }
    }

    if (b < 1.55 && y < 0.08 && frontDensity < 0.94) {
      float underMask = smoothstep(0.08, -0.25, y) * shadowEdge * (1.0 - frontDensity);
      float crestProfile = exp(-pow((b - 1.055) / 0.115, 2.0));
      if (underMask * crestProfile > 0.004) {
        float rUnder = 1.12 + max(b - 1.0, 0.0) * 3.4;
        float dopplerUnder = 1.0 - 0.30 * (x / max(b, 0.5));
        lowerCrest = shadeDisk(rUnder, atan(y, x), dopplerUnder, 0.72) * crestProfile * underMask;
      }
    }

    // Photon sphere grazing b ≈ 1.012
    float ringDist = abs(b - 1.012);
    float ringWidth = max(0.015, px * 2.0);
    float photonRing = exp(-pow(ringDist / ringWidth, 2.0)) * shadowEdge;
    float dopplerRing = 1.0 - 0.30 * (x / max(b, 0.5));
    photonCol = vec3(1.0, 0.84, 0.60) * photonRing * dopplerRing * (1.0 - frontDensity) * 0.48;

    // Lensed starfield + soft radial envelope glow (outer space stays pure #000000)
    float d2 = dot(p, p);
    vec2 sky = p * (1.0 - 0.86 / (d2 + 0.26));
    vec2 starGrid = sky * 7.2;
    float starSeed = hash12(floor(starGrid));
    float starPin = 0.0;
    if (starSeed > 0.908) {
      vec2 starOffset = fract(starGrid) - 0.16 - 0.68 * fract(starSeed * vec2(17.31, 61.73));
      float starRadius = max(0.036, px * 5.8);
      starPin = (1.0 - smoothstep(0.0, starRadius, length(starOffset))) * (0.14 + 0.42 * fract(starSeed * 91.7));
    }
    float envGlow = exp(-b * 0.76) * 0.042;
    color = (vec3(starPin * shadowEdge) * (1.0 - frontDensity * 0.6) + vec3(0.42, 0.16, 0.05) * (envGlow * shadowEdge));
  }

  color += (frontDisk + backLensed + lowerCrest + photonCol) * uIntensity;

  // Editorial contrast protection behind left hero headline (desktop) / bottom hero copy (mobile)
  float textSafeZone = mix(smoothstep(0.16, 0.52, vUv.x), smoothstep(0.22, 0.50, vUv.y), isPortrait);
  color *= mix(0.56, 1.0, textSafeZone);

  // Subtle spatial dither against 8-bit dark gradient banding
  float grain = (hash12(gl_FragCoord.xy) - 0.5) * 0.008;
  color = max(vec3(0.0), color + grain * smoothstep(0.002, 0.04, dot(color, vec3(0.33))));

  // Warm filmic highlight shoulder so glowing filaments keep detail
  color = color / (1.0 + 0.36 * max(max(color.r, color.g), color.b));

  gl_FragColor = vec4(color, 1.0);
}
