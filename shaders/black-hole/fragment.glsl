precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uApproach;
uniform float uIntensity;
uniform float uQuality;
uniform vec2 uResolution;
uniform vec3 uCursorLens;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= 2.0 + floor(uQuality * 2.0 + 0.5)) break;
    value += amp * noise(p);
    p = rot * p * 2.04 + vec2(17.1, 9.4);
    amp *= 0.5;
  }
  return value;
}

vec2 rotate2D(vec2 p, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float isPortrait = step(aspect, 1.02);

  // Composition anchor: offset right on landscape; elevated in portrait WebGL coords (y=1 is top)
  vec2 anchor = mix(vec2(0.63, 0.54), vec2(0.54, 0.65), isPortrait);


  vec2 uv = vUv - anchor;
  uv.x *= aspect;

  // Approach scaling during scroll (Stage 01 -> Stage 04 passage)
  float zoomScale = mix(1.0, 2.9, pow(uApproach, 1.35));
  vec2 p = uv / zoomScale;
  p *= mix(1.0, 1.15, isPortrait);

  // Reference orientation: oblique / relativistic fold tilted toward upper-right
  vec2 pTilt = rotate2D(p, 0.62);
  float radial = length(p);

  // A softened, stylized lens mapping applied only to the background sky.
  float bend = (0.027 + 0.022 * uApproach) / (dot(p, p) + 0.005);
  vec2 pLensed = p * (1.0 - bend);
  if (uCursorLens.z > 0.002 && uQuality > 0.8) {
    vec2 delta = (vUv - uCursorLens.xy) * vec2(aspect, 1.0);
    float radius2 = dot(delta, delta);
    float influence = 1.0 - smoothstep(0.001, 0.0324, radius2);
    pLensed -= delta * (0.0021 / (radius2 + 0.0016))
      * influence * uCursorLens.z / zoomScale;
  }

  // Asymmetric curved almond-teardrop event horizon silhouette
  vec2 pHole = pTilt;
  pHole.x += 0.065 * sin(clamp(pTilt.y * 2.4, -1.4, 1.4));
  float horizonDist = length(vec2(pHole.x * 1.56, pHole.y * 0.88));
  float horizonR = 0.142;
  float shadowMask = smoothstep(horizonR - 0.008, horizonR + 0.036, horizonDist);

  // Fine pinpoint background stars warped around the gravitational field
  vec2 starUv = pLensed * vec2(26.0, 26.0) + vec2(uTime * 0.007, -uTime * 0.004);
  vec2 starCell = floor(starUv);
  vec2 starLocal = fract(starUv) - 0.5;
  float starSeed = hash12(starCell);
  float starRadius = length(starLocal - (vec2(starSeed, fract(starSeed * 19.3)) - 0.5) * 0.55);
  float star = (1.0 - smoothstep(0.0, 0.052, starRadius)) * step(0.925, starSeed);
  float starEinsteinBoost = 1.0 + exp(-abs(radial - 0.24) * 14.0) * 0.9;
  float starBrightness = star * starEinsteinBoost * smoothstep(horizonR + 0.03, horizonR + 0.18, horizonDist);

  // Dark matte cosmic obsidian backdrop
  vec3 bgVoid = vec3(0.024, 0.026, 0.032);
  float dustGlow = exp(-radial * 2.75) * 0.12;
  vec3 col = bgVoid + vec3(0.11, 0.055, 0.025) * dustGlow;
  col += vec3(0.86, 0.82, 0.76) * starBrightness * 0.52 * uIntensity;

  // Differential Keplerian accretion matter swirling in seamless circular/elliptical streamlines
  float rDisk = length(vec2(pTilt.x * 1.32, pTilt.y * 0.70));
  float diskAngle = atan(pTilt.y * 0.70, pTilt.x * 1.32);
  float shearSpeed = 0.18 / (0.14 + rDisk);
  float flowAngle = diskAngle + uTime * shearSpeed;

  vec2 circleFlow = vec2(cos(flowAngle), sin(flowAngle)) * (1.8 + rDisk * 3.8);
  vec2 polarFlow = circleFlow + vec2(rDisk * 5.2 - uTime * 0.065, rDisk * 2.4);
  float filamentA = fbm(polarFlow);
  float filamentB = fbm(polarFlow * 1.95 + vec2(4.3, -uTime * 0.11));
  float plasma = clamp(filamentA * 0.58 + filamentB * 0.52, 0.0, 1.0);

  // Dusty restrained photon edge + sweeping upper-right & lower-left asymmetric arcs
  float rimGlow = exp(-abs(horizonDist - horizonR) * 28.0) * (0.45 + 0.55 * plasma);
  float outerEnvelope = exp(-abs(horizonDist - (horizonR + 0.042)) * 12.5) * (0.35 + 0.85 * plasma);

  // Lower-left intense singularity pinch + upper-right diagonal sweeping plume (/)
  vec2 pinchOffset = rotate2D(vec2(-0.08, -0.115), -0.62);
  float pinchDist = length(p - pinchOffset);
  float pinchBoost = exp(-pinchDist * 7.2) * (0.72 + 0.35 * plasma);

  // Diagonal sweeping plume upward-right along the accretion crest & downward-left tail
  float crestLine = exp(-abs(pTilt.x + 0.03 * sin(pTilt.y * 3.5)) * 7.8);
  float upperWake = crestLine * smoothstep(-0.18, 0.55, pTilt.y) * (0.42 + 0.65 * plasma);
  float lowerTail = crestLine * smoothstep(0.05, -0.45, pTilt.y) * (0.28 + 0.55 * plasma);

  // Lower dark shadow wedge under left rim matching reference silhouette
  float lowerShadowWedge = smoothstep(0.08, -0.35, p.y) * smoothstep(-0.35, 0.02, p.x) * exp(-length(p - vec2(-0.05, -0.22)) * 6.0);

  // Restrained breathing luminance
  float breath = 0.94 + 0.06 * sin(uTime * 0.42 + radial * 3.5);

  float diskEnergy = (rimGlow * 0.72 + outerEnvelope * 0.62 + upperWake * 0.85 + lowerTail * 0.52 + pinchBoost)
    * breath
    * uIntensity;

  // Analog film rust -> warm ochre -> cream highlight palette (never neon)
  vec3 deepRust = vec3(0.36, 0.11, 0.04);
  vec3 dustyCopper = vec3(0.76, 0.41, 0.18);
  vec3 paleCream = vec3(0.96, 0.84, 0.68);

  vec3 diskCol = mix(deepRust, dustyCopper, smoothstep(0.12, 0.68, diskEnergy));
  diskCol = mix(diskCol, paleCream, smoothstep(0.72, 1.55, diskEnergy));
  col += diskCol * diskEnergy * shadowMask * (1.0 - lowerShadowWedge * 0.55);

  // Fine sweeping gravitational metric striations curving along right funnel (Physics x AI)
  float rightFunnel = smoothstep(-0.06, 0.36, p.x - 0.12 * p.y) * smoothstep(0.95, 0.18, radial);
  if (uQuality > 0.35 && rightFunnel > 0.01) {
    // Perspective warp bending horizontal/radial strips into the singularity funnel
    float funnelDepth = max(radial, 0.14);
    vec2 curveP = vec2(p.x / (0.45 + funnelDepth * 0.9), (p.y + 0.06) / (0.28 + funnelDepth * 0.95));
    float metricLines = curveP.y * 36.0 + 3.4 / (funnelDepth + 0.16);
    float segCols = curveP.x * 84.0 - funnelDepth * 28.0 + uTime * 0.95 + uApproach * 4.5;

    float rowBand = smoothstep(0.36, 0.12, abs(fract(metricLines) - 0.5));
    float segNoise = hash12(vec2(floor(segCols), floor(metricLines)));
    float colTick = smoothstep(0.46, 0.18, abs(fract(segCols) - 0.5)) * step(0.32, segNoise);
    float microFade = 0.55 + 0.45 * noise(vec2(segCols * 0.08, metricLines * 0.15));

    float lattice = rowBand * colTick * microFade * rightFunnel * shadowMask;
    vec3 latticeTint = mix(vec3(0.42, 0.41, 0.40), dustyCopper * 0.9, exp(-funnelDepth * 4.2));
    col += latticeTint * lattice * (0.36 + 0.16 * uApproach) * uIntensity;
  }

  // Soft pitch-dark event horizon interior
  col = mix(vec3(0.016, 0.017, 0.021), col, shadowMask);

  // Stage 04 Passage blend cleanly into #080b10
  float passageMask = smoothstep(0.74, 0.99, uApproach);
  vec3 nextSceneBg = vec3(0.031, 0.043, 0.063);
  col = mix(col, nextSceneBg, passageMask);

  // Analog 35mm fine grain
  float grain = (hash12(gl_FragCoord.xy + floor(fract(uTime * 12.0) * 64.0)) - 0.5) * 0.056;
  col += grain * (1.0 - passageMask * 0.7);

  // Subtle left-side reading scrim so ASTRATHON hero wordmark stays razor-sharp
  float leftScrim = smoothstep(0.44, 0.02, vUv.x) * (1.0 - isPortrait) * 0.36;
  col = mix(col, vec3(0.024, 0.026, 0.032), leftScrim);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
