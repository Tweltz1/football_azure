import * as THREE from 'three';

// A plain painted sky: deep blue overhead fading to a lighter band at the horizon. No haze, no glare.
export function buildSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: new THREE.Color(0x2f66b0) }, low: { value: new THREE.Color(0x86b4dc) }, grey: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec3 vDir; uniform vec3 top; uniform vec3 low; uniform float grey;
      void main() { float h = clamp(vDir.y * 2.2, 0.0, 1.0); vec3 c = mix(low, top, pow(h, 0.7)); c = mix(c, vec3(dot(c, vec3(0.33))) * 0.9, grey * 0.7);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.scale.setScalar(9000); sky.renderOrder = -10; sky.frustumCulled = false;
  return sky;
}

export function sunVector(elevationDeg, azimuthDeg) {
  const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
  const theta = THREE.MathUtils.degToRad(azimuthDeg);
  return new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
}
