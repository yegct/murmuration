import * as THREE from 'three';

// Gradient sky dome: a warm horizon glow fading through a dusty purple to a
// dusk blue overhead, plus a soft glow around the low sun. Rendered first,
// with depth writes and fog off. The horizon colour equals the fog colour
// (fog is blended in display space and not tone mapped, so matching hexes
// give a seamless horizon -- see the machine profile).

export function computeSunDir(params) {
  const el = THREE.MathUtils.degToRad(params.sunElevationDeg);
  const az = THREE.MathUtils.degToRad(params.sunAzimuthDeg);
  return new THREE.Vector3(
    Math.sin(az) * Math.cos(el),
    Math.sin(el),
    -Math.cos(az) * Math.cos(el),
  ).normalize();
}

export function createSkyDome(params) {
  const sunDir = computeSunDir(params);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(params.skyZenith) },
      uMid: { value: new THREE.Color(params.skyMid) },
      uHorizon: { value: new THREE.Color(params.skyHorizon) },
      uBelow: { value: new THREE.Color(params.skyBelow) },
      uSunColor: { value: new THREE.Color(params.sunColor) },
      uSunDir: { value: sunDir },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = worldPos.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uBelow;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        // Vertical gradient: warm at the horizon, dusty purple mid-sky,
        // dusk blue overhead. Colours are linear here; the output include
        // converts to the renderer's colour space at the end.
        vec3 col;
        if (h >= 0.0) {
          float toMid = smoothstep(0.0, 0.22, h);
          float toZenith = smoothstep(0.10, 0.65, h);
          col = mix(mix(uHorizon, uMid, toMid), uZenith, toZenith);
        } else {
          // Below the horizon: the colour stays at the horizon/fog tone for a
          // while and only then fades to the earth tone, so from high
          // viewpoints (the hawk's patrol altitude) the fogged field edge
          // meets the same colour and dissolves into the glow instead of
          // showing a seam.
          col = mix(uHorizon, uBelow, smoothstep(0.12, 0.85, -h));
        }

        // Sun glow: a soft, wide bloom around the low sun -- a modest core
        // plus broad skirts -- confined to the haze near the horizon so the
        // upper sky stays dusk blue.
        float s = max(dot(dir, uSunDir), 0.0);
        float halo = exp(-max(h, 0.0) * 6.0);
        col += uSunColor * halo *
          (pow(s, 90.0) * 0.22 + pow(s, 18.0) * 0.26 +
           pow(s, 5.0) * 0.16 + pow(s, 1.5) * 0.08);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), material);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  dome.name = 'sky';
  return dome;
}