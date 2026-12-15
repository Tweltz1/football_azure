import * as THREE from 'three';

// Mountain lake: planar reflection (mirror camera), turquoise shallows from a depth map,
// soft foam at the shore and sun glints. Based on the reflection math in three's Water.js.
export class LakeWater extends THREE.Mesh {
  constructor(geometry, { normals, depth, depthExtent, sunDirection, reflectRes = 512 }) {
    super(geometry);
    const rt = new THREE.WebGLRenderTarget(reflectRes, reflectRes, { type: THREE.HalfFloatType });
    this.renderTarget = rt;
    const textureMatrix = new THREE.Matrix4();
    const mirrorCamera = new THREE.PerspectiveCamera();
    const eye = new THREE.Vector3();

    this.material = new THREE.ShaderMaterial({
      fog: true,
      lights: false,
      transparent: false,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        mirrorSampler: { value: rt.texture },
        normalSampler: { value: normals },
        depthMap: { value: depth },
        depthExtent: { value: depthExtent },
        depthCenter: { value: new THREE.Vector2() },
        textureMatrix: { value: textureMatrix },
        time: { value: 0 },
        sunDirection: { value: sunDirection },
        sunColor: { value: new THREE.Color(0xfff2dc) },
        eye: { value: eye },
        shallow: { value: new THREE.Color(0x4fc4bf) },
        deep: { value: new THREE.Color(0x0f4f63) },
        skyTint: { value: new THREE.Color(0x9cc8de) },
        rain: { value: 0 },
        murk: { value: 0 },
        night: { value: 0 },
        moonDir: { value: new THREE.Vector3(0, 1, 0) },
      }]),
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix;
        varying vec4 mirrorCoord;
        varying vec3 wPos;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wPos = wp.xyz;
          mirrorCoord = textureMatrix * wp;
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D mirrorSampler;
        uniform sampler2D normalSampler;
        uniform sampler2D depthMap;
        uniform vec2 depthExtent;
        uniform vec2 depthCenter;
        uniform float time;
        uniform float rain;
        uniform float murk;
        uniform float night;
        uniform vec3 moonDir;
        uniform vec3 sunDirection;
        uniform vec3 sunColor;
        uniform vec3 eye;
        uniform vec3 shallow;
        uniform vec3 deep;
        uniform vec3 skyTint;
        varying vec4 mirrorCoord;
        varying vec3 wPos;
        #include <common>
        #include <fog_pars_fragment>
        vec3 waveNormal(vec2 p, float dist) {
          vec2 u0 = p / 41.0 + vec2(time / 37.0, time / 53.0);
          vec2 u1 = p / 67.0 - vec2(time / -41.0, time / 61.0);
          vec2 u2 = p / 9.0 + vec2(time / 11.0, -time / 13.0);
          vec3 n = texture2D(normalSampler, u0).rgb + texture2D(normalSampler, u1).rgb;
          n += (texture2D(normalSampler, u2).rgb - 0.5) * (1.0 - smoothstep(30.0, 160.0, dist)) * (0.6 + rain * 1.5);
          n = n * 2.0 - 2.0;
          return normalize(vec3(n.x, n.z * 2.2 / (1.0 + rain), n.y));
        }
        void main() {
          vec3 toEye = eye - wPos;
          float dist = length(toEye);
          vec3 V = toEye / dist;
          vec3 N = waveNormal(wPos.xz, dist);
          N = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(200.0, 900.0, dist) * 0.7));

          vec2 duv = ((wPos.xz - depthCenter) / depthExtent) * 0.5 + 0.5;
          float inside = step(0.0, duv.x) * step(duv.x, 1.0) * step(0.0, duv.y) * step(duv.y, 1.0);
          float depth = mix(1.0, texture2D(depthMap, duv).r, inside);

          vec2 distortion = N.xz * (0.002 + 1.2 / dist) * 12.0;
          vec3 refl = texture2D(mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion).rgb;

          float cosT = max(dot(V, N), 0.0);
          float fres = 0.025 + 0.975 * pow(1.0 - cosT, 5.0);
          fres = clamp(fres * 0.9 + 0.06, 0.0, 0.85);

          // Body color: turquoise over the shallows fading to deep teal.
          float d = smoothstep(0.0, 0.85, depth);
          vec3 body = mix(shallow, deep, d);
          body *= 0.75 + 0.35 * max(dot(sunDirection, vec3(0.0, 1.0, 0.0)), 0.0);
          // Bottom showing through right at the edge.
          body = mix(mix(vec3(0.62, 0.66, 0.52), vec3(0.2, 0.21, 0.13), murk), body, smoothstep(0.0, 0.08, depth));

          body *= mix(1.0, 0.16, night);
          vec3 col = mix(body, refl * (1.0 - murk * 0.7), fres * (1.0 - rain * 0.5) * (1.0 - murk * 0.55)); // dull, murky water under grey skies and in the marsh

          vec3 R = reflect(-sunDirection, N);
          float spec = pow(max(dot(V, R), 0.0), 220.0) * 3.0 + pow(max(dot(V, R), 0.0), 24.0) * 0.08;
          col += sunColor * spec * (1.0 - rain) * (1.0 - night);
          vec3 Rm = reflect(-moonDir, N);
          col += vec3(0.6, 0.72, 1.0) * pow(max(dot(V, Rm), 0.0), 160.0) * 1.2 * night * (1.0 - rain);

          // Shore foam band.
          float foamLine = 1.0 - smoothstep(0.0, 0.035, depth);
          float foamN = texture2D(normalSampler, wPos.xz / 7.0 + time * 0.03).r;
          col = mix(col, vec3(0.92, 0.95, 0.95) * mix(1.0, 0.2, night), foamLine * smoothstep(0.45, 0.7, foamN) * 0.7 * inside * (1.0 - murk));

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });

    // mergeUniforms can't copy render-target textures, so set the live objects after.
    const u = this.material.uniforms;
    u.mirrorSampler.value = rt.texture;
    u.normalSampler.value = normals;
    u.depthMap.value = depth;
    u.textureMatrix.value = textureMatrix;
    u.eye.value = eye;
    u.sunDirection.value = sunDirection;

    const mirrorPlane = new THREE.Plane();
    const normal = new THREE.Vector3();
    const mirrorWorldPosition = new THREE.Vector3();
    const cameraWorldPosition = new THREE.Vector3();
    const rotationMatrix = new THREE.Matrix4();
    const lookAtPosition = new THREE.Vector3();
    const clipPlane = new THREE.Vector4();
    const view = new THREE.Vector3();
    const target = new THREE.Vector3();
    const q = new THREE.Vector4();
    this.reflectionEnabled = true;

    this.onBeforeRender = (renderer, scene, camera) => {
      if (!this.reflectionEnabled) return;
      mirrorWorldPosition.setFromMatrixPosition(this.matrixWorld);
      cameraWorldPosition.setFromMatrixPosition(camera.matrixWorld);
      rotationMatrix.extractRotation(this.matrixWorld);
      normal.set(0, 0, 1).applyMatrix4(rotationMatrix);
      view.subVectors(mirrorWorldPosition, cameraWorldPosition);
      if (view.dot(normal) > 0) return;
      view.reflect(normal).negate().add(mirrorWorldPosition);
      rotationMatrix.extractRotation(camera.matrixWorld);
      lookAtPosition.set(0, 0, -1).applyMatrix4(rotationMatrix).add(cameraWorldPosition);
      target.subVectors(mirrorWorldPosition, lookAtPosition).reflect(normal).negate().add(mirrorWorldPosition);
      mirrorCamera.position.copy(view);
      mirrorCamera.up.set(0, 1, 0).applyMatrix4(rotationMatrix).reflect(normal);
      mirrorCamera.lookAt(target);
      mirrorCamera.far = camera.far;
      mirrorCamera.updateMatrixWorld();
      mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
      textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      textureMatrix.multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
      mirrorPlane.setFromNormalAndCoplanarPoint(normal, mirrorWorldPosition).applyMatrix4(mirrorCamera.matrixWorldInverse);
      clipPlane.set(mirrorPlane.normal.x, mirrorPlane.normal.y, mirrorPlane.normal.z, mirrorPlane.constant);
      const pm = mirrorCamera.projectionMatrix;
      q.x = (Math.sign(clipPlane.x) + pm.elements[8]) / pm.elements[0];
      q.y = (Math.sign(clipPlane.y) + pm.elements[9]) / pm.elements[5];
      q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
      clipPlane.multiplyScalar(2 / clipPlane.dot(q));
      pm.elements[2] = clipPlane.x; pm.elements[6] = clipPlane.y;
      pm.elements[10] = clipPlane.z + 1; pm.elements[14] = clipPlane.w;
      eye.setFromMatrixPosition(camera.matrixWorld);

      const cur = renderer.getRenderTarget();
      const shadowAuto = renderer.shadowMap.autoUpdate;
      this.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      if (renderer.autoClear === false) renderer.clear();
      // Skip small things in the reflection to keep phones cool.
      const prevMask = mirrorCamera.layers.mask;
      mirrorCamera.layers.set(0);
      renderer.render(scene, mirrorCamera);
      mirrorCamera.layers.mask = prevMask;
      this.visible = true;
      renderer.shadowMap.autoUpdate = shadowAuto;
      renderer.setRenderTarget(cur);
      const vp = camera.viewport;
      if (vp !== undefined) renderer.state.viewport(vp);
    };
  }
}
