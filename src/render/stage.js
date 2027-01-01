import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createMaterials, skyTexture, envTexture, PALETTE } from './materials.js';
import { DEFAULT_ZONE } from '../world/zones.js';

/** Default bloom. A zone built from bright glossy plastic sets its own. */
const BLOOM = { strength: 0.7, radius: 0.6, threshold: 0.95 };

/** Rough mobile budget check: heavy bloom is the first thing to drop. */
function wantsBloom() {
  const cores = navigator.hardwareConcurrency || 4;
  return cores >= 4;
}

/**
 * Backdrop parented to the camera so it behaves like a skybox: the far arc of
 * The Ring curving up into the sky is what tells the player where they are.
 * Returns its parts so a zone change can retint them.
 */
function buildBackdrop() {
  const group = new THREE.Group();
  const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({
    color, toneMapped: false, fog: false,
    transparent: opacity < 1, opacity,
  });

  const sun = new THREE.Mesh(new THREE.CircleGeometry(58, 48), basic('#fff4d6'));
  sun.position.set(-120, 96, -600);
  group.add(sun);

  const halo = new THREE.Mesh(new THREE.CircleGeometry(104, 48), basic('#ffb27a', 0.28));
  halo.position.set(-120, 96, -602);
  group.add(halo);

  const arc = new THREE.Mesh(new THREE.TorusGeometry(760, 16, 6, 96, Math.PI * 1.15), basic('#e6c9ff', 0.5));
  arc.position.set(0, -190, -700);
  arc.rotation.set(0.16, 0, 0.1);
  group.add(arc);

  const arcInner = new THREE.Mesh(new THREE.TorusGeometry(742, 4, 6, 96, Math.PI * 1.15), basic('#ffe9c9', 0.65));
  arcInner.position.copy(arc.position);
  arcInner.rotation.copy(arc.rotation);
  group.add(arcInner);

  // A polished orb: the shading is in its vertex colours, the glint is a disc.
  const orb = new THREE.SphereGeometry(76, 32, 20);
  const normals = orb.attributes.normal, shades = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) {
    const up = normals.getY(i) * 0.75 - normals.getX(i) * 0.45, band = Math.abs(up + 0.12);
    const k = band < 0.07 ? 0.34 : up > 0 ? 0.72 + 0.5 * up : 0.6 - 0.45 * up;
    shades.fill(k, i * 3, i * 3 + 3);
  }
  orb.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  const planet = new THREE.Mesh(orb, basic('#8f6fd6'));
  planet.material.vertexColors = true;
  planet.position.set(210, 150, -760);
  group.add(planet);
  const glint = new THREE.Mesh(new THREE.CircleGeometry(15, 24), basic('#ffffff', 0.92));
  glint.position.set(184, 184, -680);
  glint.scale.set(1.4, 0.8, 1);
  glint.rotation.z = 0.5;
  group.add(glint);
  for (const [R, r, tilt] of [[128, 1.7, 0.42], [158, 1.0, 0.36]]) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(R, r, 6, 80), basic('#ffffff', 0.85));
    orbit.position.copy(planet.position);
    orbit.rotation.set(Math.PI / 2 - 0.3, tilt, 0);
    group.add(orbit);
  }

  // Four-point flares, one mesh for all of them.
  const flares = [[-250, 210, 26], [-60, 245, 14], [70, 190, 20], [265, 262, 17], [-190, 150, 11], [130, 262, 9]].map(([x, y, r]) => {
    const shape = new THREE.Shape();
    shape.moveTo(x, y + r);
    for (const [ax, ay] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) shape.quadraticCurveTo(x, y, x + ax * r, y + ay * r);
    return shape;
  });
  const stars = new THREE.Mesh(new THREE.ShapeGeometry(flares, 8), basic('#ffffff', 0.95));
  stars.position.z = -640;
  group.add(stars);

  return { group, sun, halo, arc, arcInner, planet };
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: window.devicePixelRatio < 2,
    powerPreference: 'high-performance',
    // Only when explicitly capturing: keeping the buffer costs real frames.
    preserveDrawingBuffer: new URLSearchParams(location.search).has('capture'),
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ff9fd0', 230, 400);

  // Environment lighting: this is what gives the chrome something to reflect.
  // Deliberately not the zone sky, so metal keeps a hard horizon everywhere.
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  scene.environment = pmrem.fromEquirectangular(envTexture()).texture;

  // Strong key, low fill: the toon ramp needs contrast or every facet lands on
  // the same step and the city goes flat.
  const sun = new THREE.DirectionalLight('#fff0d8', 2.4);
  sun.position.set(-4, 7, 2);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight('#ffd9f0', '#4a2a7a', 0.38);
  scene.add(hemi);

  const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 900);
  camera.position.set(0, 4.4, 9.2);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  const backdrop = buildBackdrop();
  camera.add(backdrop.group);

  const materials = createMaterials(renderer);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // Threshold below 1.0 so only the emissive pass (whose vertex colours are
  // deliberately pushed past 1.0) blooms, not the pastel facades.
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
  if (wantsBloom()) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let currentSky = null;

  /** Swap every global that belongs to a zone: sky, fog, key light, backdrop. */
  function applyZone(zone) {
    if (currentSky) currentSky.dispose();
    currentSky = skyTexture(zone.sky);
    scene.background = currentSky;

    scene.fog.color.set(zone.fog.color);
    scene.fog.near = zone.fog.near;
    scene.fog.far = zone.fog.far;

    sun.color.set(zone.sun.color);
    sun.intensity = zone.sun.intensity;
    hemi.color.set(zone.hemi.sky);
    hemi.groundColor.set(zone.hemi.ground);
    hemi.intensity = zone.hemi.intensity;

    const { strength, radius, threshold } = zone.bloom || BLOOM;
    bloom.strength = strength;
    bloom.radius = radius;
    bloom.threshold = threshold;

    backdrop.sun.material.color.set(zone.backdrop.sun);
    backdrop.halo.material.color.set(zone.backdrop.halo);
    backdrop.arc.material.color.set(zone.backdrop.arc);
    backdrop.arcInner.material.color.set(zone.backdrop.arc);
    backdrop.planet.material.color.set(zone.backdrop.planet);
  }

  applyZone(DEFAULT_ZONE);

  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Portrait phones need a wider vertical FOV or the track vanishes.
    camera.fov = h > w ? 74 : 58;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  return {
    renderer, scene, camera, materials, composer, bloom,
    palette: PALETTE,
    applyZone,
    /** Keeps the backdrop on the horizon when the camera looks down a slope. */
    levelBackdrop(pitch) { backdrop.group.rotation.x = -pitch; },
    render() { composer.render(); },
    resize,
  };
}
