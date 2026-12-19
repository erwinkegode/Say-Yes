import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ThemeId } from '../types/proposal';

interface ThreeBackdropProps {
  themeId: Extract<ThemeId, 'crystal3d' | 'sunset3d' | 'arcade3d'>;
  scoped?: boolean;
  celebrating?: boolean;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBeveledHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.55);
  shape.bezierCurveTo(0.18, -0.38, 0.72, -0.08, 0.72, 0.34);
  shape.bezierCurveTo(0.72, 0.68, 0.42, 0.88, 0.16, 0.74);
  shape.bezierCurveTo(0.06, 0.68, 0.02, 0.6, 0, 0.54);
  shape.bezierCurveTo(-0.02, 0.6, -0.06, 0.68, -0.16, 0.74);
  shape.bezierCurveTo(-0.42, 0.88, -0.72, 0.68, -0.72, 0.34);
  shape.bezierCurveTo(-0.72, -0.08, -0.18, -0.38, 0, -0.55);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.09,
    curveSegments: 18,
  });
  geo.center();
  return geo;
}

function createLanternBodyGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.55),
    new THREE.Vector2(0.24, -0.5),
    new THREE.Vector2(0.42, -0.22),
    new THREE.Vector2(0.46, 0.06),
    new THREE.Vector2(0.36, 0.38),
    new THREE.Vector2(0.18, 0.54),
    new THREE.Vector2(0.0, 0.56),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

interface OrbitItem {
  group: THREE.Group;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  bobAmp: number;
  bobFreq: number;
  spinSpeed: number;
}

interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  phase: number;
}

export function ThreeBackdrop({
  themeId,
  scoped = false,
  celebrating = false,
}: ThreeBackdropProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const celebrateRef = useRef(celebrating);
  celebrateRef.current = celebrating;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const disposables: Array<{ dispose: () => void }> = [];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const initH = Math.max(1, Math.floor(rect.height || window.innerHeight));
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();
    disposables.push(envTarget);

    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 100);
    camera.position.set(0, 0.5, 9.8);

    // Warm/cool studio 3-point lighting rig
    const keyColor =
      themeId === 'crystal3d' ? 0xffe4ec : themeId === 'sunset3d' ? 0xffdfc2 : 0xbae6fd;
    const skyColor =
      themeId === 'crystal3d' ? 0xc084fc : themeId === 'sunset3d' ? 0xfda4af : 0x38bdf8;
    const groundColor =
      themeId === 'crystal3d' ? 0x240b2c : themeId === 'sunset3d' ? 0x3c1830 : 0x0f172a;

    const keyLight = new THREE.DirectionalLight(keyColor, 2.6);
    keyLight.position.set(6, 7, 8);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(skyColor, groundColor, 1.35);
    scene.add(hemiLight);

    const rimColor =
      themeId === 'crystal3d' ? 0xf472b6 : themeId === 'sunset3d' ? 0xfb923c : 0xf43f5e;
    const rimLight = new THREE.PointLight(rimColor, 18, 28, 1.6);
    rimLight.position.set(-5.5, 3.2, -2);
    scene.add(rimLight);

    const orbitItems: OrbitItem[] = [];
    const particleSeeds: ParticleSeed[] = [];
    let instancedMesh: THREE.InstancedMesh | null = null;
    let heroRingGroup: THREE.Group | null = null;
    let floorGrid: THREE.GridHelper | null = null;

    if (themeId === 'crystal3d') {
      scene.background = new THREE.Color(0x160a1c);
      scene.fog = new THREE.FogExp2(0x160a1c, 0.048);

      const heartGeo = createBeveledHeartGeometry();
      const ringGeo = new THREE.TorusGeometry(0.95, 0.045, 14, 40);
      const gemGeo = new THREE.OctahedronGeometry(0.14, 0);
      disposables.push(heartGeo, ringGeo, gemGeo);

      const roseMat = new THREE.MeshPhysicalMaterial({
        color: 0xf472b6,
        roughness: 0.14,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        emissive: 0x5c1137,
        emissiveIntensity: 0.35,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf5d08a,
        metalness: 0.92,
        roughness: 0.2,
      });
      const pearlMat = new THREE.MeshStandardMaterial({
        color: 0xfdf2f8,
        metalness: 0.05,
        roughness: 0.42,
        emissive: 0xf9a8d4,
        emissiveIntensity: 0.28,
      });
      disposables.push(roseMat, goldMat, pearlMat);

      // Orbiting multi-part sculpted crystal heart medallions
      const count = 8;
      for (let i = 0; i < count; i++) {
        const g = new THREE.Group();
        const heart = new THREE.Mesh(heartGeo, roseMat);
        heart.scale.setScalar(0.68 + (i % 3) * 0.14);
        g.add(heart);

        const halo = new THREE.Mesh(ringGeo, goldMat);
        halo.scale.setScalar(0.88 + (i % 2) * 0.12);
        halo.rotation.x = Math.PI * 0.38;
        g.add(halo);

        const crownGem = new THREE.Mesh(gemGeo, pearlMat);
        crownGem.position.set(0, 0.92, 0);
        g.add(crownGem);

        scene.add(g);
        orbitItems.push({
          group: g,
          angle: (i / count) * Math.PI * 2,
          radius: 4.8 + (i % 2) * 1.4,
          height: ((i % 4) - 1.5) * 1.35,
          speed: 0.14 + (i % 3) * 0.04,
          bobAmp: 0.35,
          bobFreq: 1.1 + (i % 3) * 0.3,
          spinSpeed: 0.45 + (i % 2) * 0.2,
        });
      }

      // Outer brushed gold infinity ring
      heroRingGroup = new THREE.Group();
      const bigRingGeo = new THREE.TorusGeometry(6.2, 0.04, 16, 96);
      const bigRing2Geo = new THREE.TorusGeometry(6.6, 0.025, 12, 96);
      disposables.push(bigRingGeo, bigRing2Geo);
      const bigRing1 = new THREE.Mesh(bigRingGeo, goldMat);
      bigRing1.rotation.x = Math.PI * 0.44;
      const bigRing2 = new THREE.Mesh(bigRing2Geo, roseMat);
      bigRing2.rotation.x = Math.PI * 0.56;
      bigRing2.rotation.y = Math.PI * 0.14;
      heroRingGroup.add(bigRing1, bigRing2);
      heroRingGroup.position.z = -3.2;
      scene.add(heroRingGroup);

      // Instanced stardust spheres
      const pCount = 90;
      const pGeo = new THREE.OctahedronGeometry(0.08, 0);
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf9a8d4,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.4,
      });
      disposables.push(pGeo, pMat);
      instancedMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
      instancedMesh.frustumCulled = false;
      for (let i = 0; i < pCount; i++) {
        const s = {
          x: (Math.random() - 0.5) * 19,
          y: (Math.random() - 0.5) * 12,
          z: -2 - Math.random() * 10,
          scale: 0.5 + Math.random() * 1.15,
          speed: 0.2 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2,
        };
        particleSeeds.push(s);
        _color.setHex(i % 3 === 0 ? 0xf9df9f : i % 2 === 0 ? 0xf472b6 : 0xfce7f3);
        instancedMesh.setColorAt(i, _color);
      }
      if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
      scene.add(instancedMesh);
    } else if (themeId === 'sunset3d') {
      scene.background = new THREE.Color(0x281730);
      scene.fog = new THREE.FogExp2(0x281730, 0.042);

      // Satin twisting ribbon hero group behind the card
      heroRingGroup = new THREE.Group();
      const knotGeo = new THREE.TorusKnotGeometry(3.8, 0.22, 128, 16, 2, 3);
      const hoopGeo = new THREE.TorusGeometry(5.6, 0.055, 16, 80);
      const satinMat = new THREE.MeshPhysicalMaterial({
        color: 0xfb923c,
        roughness: 0.28,
        metalness: 0.18,
        clearcoat: 0.85,
        emissive: 0x6b211a,
        emissiveIntensity: 0.25,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        metalness: 0.9,
        roughness: 0.22,
      });
      disposables.push(knotGeo, hoopGeo, satinMat, brassMat);

      const knot = new THREE.Mesh(knotGeo, satinMat);
      knot.scale.set(1.2, 0.95, 0.55);
      const hoop = new THREE.Mesh(hoopGeo, brassMat);
      hoop.rotation.x = Math.PI * 0.36;
      heroRingGroup.add(knot, hoop);
      heroRingGroup.position.z = -4.2;
      scene.add(heroRingGroup);

      // Floating composite paper lanterns (Lathe body + brass top/bottom caps)
      const lanternGeo = createLanternBodyGeometry();
      const capGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16);
      const coreGeo = new THREE.SphereGeometry(0.18, 12, 12);
      const paperMat = new THREE.MeshStandardMaterial({
        color: 0xfed7aa,
        roughness: 0.65,
        metalness: 0.0,
        emissive: 0xf97316,
        emissiveIntensity: 0.45,
      });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff7ed });
      disposables.push(lanternGeo, capGeo, coreGeo, paperMat, coreMat);

      const lCount = 7;
      for (let i = 0; i < lCount; i++) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(lanternGeo, paperMat);
        body.scale.setScalar(0.8 + (i % 2) * 0.16);
        g.add(body);
        const topCap = new THREE.Mesh(capGeo, brassMat);
        topCap.position.y = 0.46;
        const botCap = new THREE.Mesh(capGeo, brassMat);
        botCap.position.y = -0.45;
        botCap.scale.setScalar(0.85);
        const core = new THREE.Mesh(coreGeo, coreMat);
        g.add(topCap, botCap, core);
        scene.add(g);
        orbitItems.push({
          group: g,
          angle: (i / lCount) * Math.PI * 2,
          radius: 5.0 + (i % 3) * 0.9,
          height: ((i % 4) - 1.5) * 1.45,
          speed: 0.11 + (i % 2) * 0.04,
          bobAmp: 0.42,
          bobFreq: 0.9 + (i % 3) * 0.25,
          spinSpeed: 0.25,
        });
      }

      // Instanced warm glowing petals
      const pCount = 85;
      const pGeo = new THREE.SphereGeometry(0.08, 8, 8);
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfdba74,
        emissiveIntensity: 0.7,
        roughness: 0.4,
      });
      disposables.push(pGeo, pMat);
      instancedMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
      instancedMesh.frustumCulled = false;
      for (let i = 0; i < pCount; i++) {
        particleSeeds.push({
          x: (Math.random() - 0.5) * 20,
          y: (Math.random() - 0.5) * 12,
          z: -1.5 - Math.random() * 11,
          scale: 0.5 + Math.random() * 1.1,
          speed: 0.35 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2,
        });
        _color.setHex(i % 3 === 0 ? 0xfde68a : i % 2 === 0 ? 0xf472b6 : 0xfb923c);
        instancedMesh.setColorAt(i, _color);
      }
      if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
      scene.add(instancedMesh);
    } else {
      // arcade3d: Neon cosmic grid + multi-part tumbling prism satellites
      scene.background = new THREE.Color(0x0c1330);
      scene.fog = new THREE.FogExp2(0x0c1330, 0.045);

      floorGrid = new THREE.GridHelper(36, 26, 0xf43f5e, 0x22d3ee);
      floorGrid.position.y = -3.4;
      floorGrid.material.transparent = true;
      floorGrid.material.opacity = 0.45;
      scene.add(floorGrid);

      const coreGeo = new THREE.OctahedronGeometry(0.55, 0);
      const orbitRingGeo = new THREE.TorusGeometry(0.86, 0.05, 10, 24);
      const pipGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      const cyanMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        metalness: 0.72,
        roughness: 0.18,
        emissive: 0x0891b2,
        emissiveIntensity: 0.35,
      });
      const pinkMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        metalness: 0.55,
        roughness: 0.25,
        emissive: 0x9f1239,
        emissiveIntensity: 0.35,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.85,
        roughness: 0.2,
      });
      disposables.push(coreGeo, orbitRingGeo, pipGeo, cyanMat, pinkMat, goldMat);

      const sCount = 8;
      for (let i = 0; i < sCount; i++) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(coreGeo, i % 2 === 0 ? cyanMat : pinkMat);
        const ring = new THREE.Mesh(orbitRingGeo, goldMat);
        ring.rotation.x = Math.PI * 0.35;
        const pipA = new THREE.Mesh(pipGeo, pinkMat);
        pipA.position.set(0.86, 0, 0);
        const pipB = new THREE.Mesh(pipGeo, cyanMat);
        pipB.position.set(-0.86, 0, 0);
        g.add(core, ring, pipA, pipB);
        g.scale.setScalar(0.76 + (i % 3) * 0.14);
        scene.add(g);
        orbitItems.push({
          group: g,
          angle: (i / sCount) * Math.PI * 2,
          radius: 5.0 + (i % 2) * 1.35,
          height: ((i % 4) - 1.2) * 1.25,
          speed: 0.22 + (i % 3) * 0.06,
          bobAmp: 0.32,
          bobFreq: 1.5,
          spinSpeed: 0.9,
        });
      }

      heroRingGroup = new THREE.Group();
      const portalGeo = new THREE.TorusGeometry(5.8, 0.09, 10, 6);
      disposables.push(portalGeo);
      const portal = new THREE.Mesh(portalGeo, cyanMat);
      heroRingGroup.add(portal);
      heroRingGroup.position.z = -5.4;
      scene.add(heroRingGroup);

      // Instanced voxel stars
      const pCount = 80;
      const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.6,
        roughness: 0.3,
      });
      disposables.push(pGeo, pMat);
      instancedMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
      instancedMesh.frustumCulled = false;
      for (let i = 0; i < pCount; i++) {
        particleSeeds.push({
          x: (Math.random() - 0.5) * 20,
          y: -1.5 + Math.random() * 12,
          z: -2 - Math.random() * 12,
          scale: 0.55 + Math.random() * 1.0,
          speed: 0.3 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2,
        });
        _color.setHex(i % 3 === 0 ? 0xfacc15 : i % 2 === 0 ? 0xf43f5e : 0x22d3ee);
        instancedMesh.setColorAt(i, _color);
      }
      if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
      scene.add(instancedMesh);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle pointer parallax
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Resize observer handles fullscreen & split-panel resizing
    const handleResize = () => {
      const r = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(r.width));
      const h = Math.max(1, Math.floor(r.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Software-WebGL-safe frame pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const speedBoost = celebrateRef.current ? 1.85 : 1.0;

      // Silky camera parallax damping
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 1.15, 2.8, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.45 - pointer.y * 0.72, 2.8, dt);
      camera.lookAt(0, 0, -1.2);

      for (const item of orbitItems) {
        const a = item.angle + elapsed * item.speed * speedBoost;
        item.group.position.set(
          Math.cos(a) * item.radius,
          item.height + Math.sin(elapsed * item.bobFreq + item.angle) * item.bobAmp,
          Math.sin(a) * 2.6 - 2.4,
        );
        item.group.rotation.y = elapsed * item.spinSpeed * speedBoost + item.angle;
        item.group.rotation.x = Math.sin(elapsed * 0.7 + item.angle) * 0.25;
      }

      if (heroRingGroup) {
        heroRingGroup.rotation.z = elapsed * 0.14 * speedBoost;
        heroRingGroup.rotation.y = Math.sin(elapsed * 0.25) * 0.18;
      }

      if (floorGrid) {
        floorGrid.position.z = (elapsed * 1.6 * speedBoost) % 1.38;
      }

      if (instancedMesh) {
        for (let i = 0; i < particleSeeds.length; i++) {
          const s = particleSeeds[i];
          const py = ((s.y + elapsed * s.speed * speedBoost + 6) % 12) - 6;
          _pos.set(s.x + Math.sin(elapsed * 0.5 + s.phase) * 0.35, py, s.z);
          _euler.set(elapsed * 0.6 + s.phase, elapsed * 0.8 + s.phase, 0);
          _quat.setFromEuler(_euler);
          const sc = s.scale * (0.85 + 0.15 * Math.sin(elapsed * 2 + s.phase));
          _scale.set(sc, sc, sc);
          _mat4.compose(_pos, _quat, _scale);
          instancedMesh.setMatrixAt(i, _mat4);
        }
        instancedMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      if (floorGrid) {
        floorGrid.geometry.dispose();
        if (Array.isArray(floorGrid.material)) {
          floorGrid.material.forEach((m) => m.dispose());
        } else {
          floorGrid.material.dispose();
        }
      }
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [themeId]);

  const posClass = scoped ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`pointer-events-none ${posClass} overflow-hidden z-0`}
    />
  );
}
