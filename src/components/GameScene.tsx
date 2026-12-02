import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ORB_COLORS, POD_CAPACITY } from '../engine/constants';
import { isPodCompleted } from '../engine/gameLogic';
import { OrbTextureRegistry } from '../engine/orbTextures';
import type { MoveRecord, OrbItem, OrbThemeId, PodState } from '../types/game';

interface GameSceneProps {
  pods: PodState[];
  selectedPodIndex: number | null;
  validTargetPods: ReadonlySet<number>;
  theme: OrbThemeId;
  lastMove: MoveRecord | null;
  moveSequence: number;
  levelNumber: number;
  tutorialGuideMove: MoveRecord | null;
  onPodTap: (podIndex: number) => void;
  onDeselect: () => void;
}

interface PodLayout {
  x: number;
  y: number;
  z: number;
}

interface PodVisual {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  glowRing: THREE.Mesh;
  targetRing: THREE.Mesh;
  sealCap: THREE.Group;
  sealProgress: number;
  wobbleTime: number;
}

interface OrbVisual {
  id: string;
  group: THREE.Group;
  sphere: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  badge: THREE.Mesh;
  badgeMaterial: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  ringMaterial: THREE.MeshBasicMaterial;
  color: OrbItem['color'];
  revealed: boolean;
  theme: OrbThemeId;
  pos: THREE.Vector3;
  startPos: THREE.Vector3;
  midPos: THREE.Vector3;
  endPos: THREE.Vector3;
  animTime: number;
  animDuration: number;
  isAnimatingFlight: boolean;
  squashTime: number;
  podIndex: number;
  slotIndex: number;
}

interface ConfettiParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const POD_RADIUS = 0.52;
const POD_HEIGHT = 3.56;
const ORB_RADIUS = 0.4;
const ORB_SPACING_Y = 0.84;
const ORB_BASE_OFFSET_Y = 0.44;
const POD_HOVER_OFFSET_Y = POD_HEIGHT + 0.62;

function computePodLayouts(podCount: number): PodLayout[] {
  const layouts: PodLayout[] = [];
  if (podCount <= 5) {
    const spacingX = 1.44;
    const startX = -((podCount - 1) * spacingX) / 2;
    for (let i = 0; i < podCount; i++) {
      layouts.push({ x: startX + i * spacingX, y: -1.35, z: 0 });
    }
    return layouts;
  }

  // Two balanced rows for 6 to 11 pods
  const topCount = Math.ceil(podCount / 2);
  const bottomCount = podCount - topCount;
  const spacingX = podCount >= 10 ? 1.38 : 1.44;

  const topStartX = -((topCount - 1) * spacingX) / 2;
  for (let i = 0; i < topCount; i++) {
    layouts.push({ x: topStartX + i * spacingX, y: 1.25, z: 0 });
  }

  const bottomStartX = -((bottomCount - 1) * spacingX) / 2;
  for (let i = 0; i < bottomCount; i++) {
    layouts.push({ x: bottomStartX + i * spacingX, y: -3.75, z: 0 });
  }

  return layouts;
}

function getOrbRestingPosition(layout: PodLayout, slotIndex: number): THREE.Vector3 {
  return new THREE.Vector3(layout.x, layout.y + ORB_BASE_OFFSET_Y + slotIndex * ORB_SPACING_Y, layout.z);
}

function getOrbHoverPosition(layout: PodLayout): THREE.Vector3 {
  return new THREE.Vector3(layout.x, layout.y + POD_HOVER_OFFSET_Y, layout.z);
}

export const GameScene: React.FC<GameSceneProps> = ({
  pods,
  selectedPodIndex,
  validTargetPods,
  theme,
  lastMove,
  moveSequence,
  levelNumber,
  tutorialGuideMove,
  onPodTap,
  onDeselect,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handOverlayRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({ onPodTap, onDeselect });
  callbacksRef.current = { onPodTap, onDeselect };

  const stateRef = useRef({
    pods,
    selectedPodIndex,
    validTargetPods,
    theme,
    lastMove,
    moveSequence,
    levelNumber,
    tutorialGuideMove,
  });
  stateRef.current = {
    pods,
    selectedPodIndex,
    validTargetPods,
    theme,
    lastMove,
    moveSequence,
    levelNumber,
    tutorialGuideMove,
  };

  const syncTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    syncTriggerRef.current?.();
  }, [pods, selectedPodIndex, validTargetPods, theme, moveSequence, levelNumber]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 9 / 19.5, 0.1, 120);
    camera.position.set(0, 1.0, 22);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // Bright studio + strong rim lighting for vivid jelly orb pop
    const hemiLight = new THREE.HemisphereLight('#ffffff', '#93c5fd', 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fffef5', 2.1);
    keyLight.position.set(5, 11, 12);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.95);
    fillLight.position.set(-8, 3, 9);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffffff', 1.4);
    rimLight.position.set(-2, 9, -10);
    scene.add(rimLight);

    // Subtle floating pastel clouds/bubbles in background for depth
    const bgGroup = new THREE.Group();
    scene.add(bgGroup);
    const bgGeo = new THREE.SphereGeometry(1, 20, 16);
    const bgMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.22,
    });
    const bgDecor: Array<{ mesh: THREE.Mesh; baseY: number; speed: number; phase: number }> = [];
    const bgSpecs = [
      { x: -5.5, y: 6.2, z: -10, s: 1.35 },
      { x: 5.2, y: 4.5, z: -12, s: 1.75 },
      { x: -4.8, y: -4.8, z: -11, s: 1.15 },
      { x: 4.8, y: -5.6, z: -10, s: 1.05 },
    ];
    for (let i = 0; i < bgSpecs.length; i++) {
      const sp = bgSpecs[i];
      const m = new THREE.Mesh(bgGeo, bgMat);
      m.position.set(sp.x, sp.y, sp.z);
      m.scale.setScalar(sp.s);
      bgGroup.add(m);
      bgDecor.push({ mesh: m, baseY: sp.y, speed: 0.6 + i * 0.15, phase: i * 1.4 });
    }

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const textureRegistry = new OrbTextureRegistry();

    // Shared geometries
    const podWallGeo = new THREE.CylinderGeometry(POD_RADIUS, POD_RADIUS, POD_HEIGHT, 32, 1, true);
    const podBottomGeo = new THREE.SphereGeometry(
      POD_RADIUS,
      32,
      16,
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2
    );
    const podHighlightGeo = new THREE.CylinderGeometry(
      POD_RADIUS * 0.99,
      POD_RADIUS * 0.99,
      POD_HEIGHT * 0.88,
      12,
      1,
      true,
      Math.PI * 0.62,
      Math.PI * 0.14
    );
    const podRimGeo = new THREE.TorusGeometry(POD_RADIUS, 0.052, 16, 36);
    const podBasePadGeo = new THREE.CylinderGeometry(POD_RADIUS * 1.06, POD_RADIUS * 1.18, 0.18, 32);
    const podShadowGeo = new THREE.CircleGeometry(POD_RADIUS * 1.35, 32);
    const glowRingGeo = new THREE.TorusGeometry(POD_RADIUS * 1.18, 0.06, 12, 36);
    const targetRingGeo = new THREE.TorusGeometry(POD_RADIUS * 1.14, 0.048, 12, 36);
    const hitBoxGeo = new THREE.BoxGeometry(1.28, POD_HEIGHT + 1.35, 1.45);

    const orbSphereGeo = new THREE.SphereGeometry(ORB_RADIUS, 28, 24);
    const orbBadgeGeo = new THREE.PlaneGeometry(0.48, 0.48);
    const orbPlanetRingGeo = new THREE.TorusGeometry(ORB_RADIUS * 1.26, 0.045, 10, 32);
    const sealDomeGeo = new THREE.SphereGeometry(POD_RADIUS * 0.96, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const sealRimGeo = new THREE.TorusGeometry(POD_RADIUS * 1.02, 0.06, 12, 32);
    const sealKnobGeo = new THREE.OctahedronGeometry(0.16, 0);
    const confettiGeo = new THREE.BoxGeometry(0.14, 0.08, 0.03);

    // Shared materials with higher glass & rim definition
    const podGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      emissive: '#60a5fa',
      emissiveIntensity: 0.09,
      transparent: true,
      opacity: 0.3,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const podHighlightMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const podRimMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      emissive: '#bae6fd',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.9,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const podPadMat = new THREE.MeshStandardMaterial({
      color: '#7dd3fc',
      emissive: '#0284c7',
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: 0.78,
      roughness: 0.38,
    });
    const podShadowMat = new THREE.MeshBasicMaterial({
      color: '#334155',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const sealGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#fbbf24',
      emissive: '#b45309',
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.68,
      clearcoat: 1.0,
    });

    let podVisuals: PodVisual[] = [];
    let podLayouts: PodLayout[] = [];
    const orbVisualMap = new Map<string, OrbVisual>();
    const confettiParticles: ConfettiParticle[] = [];
    const completedPodSet = new Set<number>();
    let lastProcessedLevel = -1;
    let lastProcessedMoveSeq = -1;

    function spawnConfettiBurst(origin: THREE.Vector3): void {
      const palette = ORB_COLORS.map((c) => c.hex);
      for (let i = 0; i < 24; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: palette[i % palette.length],
          roughness: 0.3,
          metalness: 0.15,
        });
        const mesh = new THREE.Mesh(confettiGeo, mat);
        mesh.position.copy(origin);
        mesh.position.y += POD_HEIGHT + 0.15;
        const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.35;
        const speed = 2.2 + Math.random() * 2.8;
        const vel = new THREE.Vector3(
          Math.cos(angle) * speed,
          3.4 + Math.random() * 2.8,
          Math.sin(angle) * speed * 0.6
        );
        const rotVel = new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        );
        stageGroup.add(mesh);
        confettiParticles.push({ mesh, vel, rotVel, life: 0, maxLife: 1.15 + Math.random() * 0.4 });
      }
    }

    function updateCameraFraming(layouts: PodLayout[]): void {
      const width = container!.clientWidth || window.innerWidth || 360;
      const height = container!.clientHeight || window.innerHeight || 780;
      const aspect = width / height;

      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);

      if (layouts.length === 0) return;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const layout of layouts) {
        minX = Math.min(minX, layout.x - POD_RADIUS * 1.25);
        maxX = Math.max(maxX, layout.x + POD_RADIUS * 1.25);
        minY = Math.min(minY, layout.y - 0.72);
        maxY = Math.max(maxY, layout.y + POD_HOVER_OFFSET_Y + ORB_RADIUS + 0.25);
      }

      const boxW = Math.max(4.0, maxX - minX);
      const boxH = Math.max(5.2, maxY - minY);
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      const halfFovRad = (camera.fov * Math.PI) / 360;
      const tanHalf = Math.tan(halfFovRad);

      // Reserve generous horizontal padding (84% width fill) and middle safe zone
      // well clear of top HUD and bottom Undo/Restart/+1 Pod buttons (64% height fill)
      const distX = boxW / 2 / (tanHalf * Math.max(0.4, aspect) * 0.84);
      const distY = boxH / 2 / (tanHalf * 0.64);
      const targetZ = Math.max(distX, distY, 12.2);

      // Shift pods slightly upward from dead-center because bottom HUD is taller than top HUD
      const visibleH = 2 * targetZ * tanHalf;
      const lookY = centerY - visibleH * 0.035;

      camera.position.set(centerX, lookY + 0.45, targetZ);
      camera.lookAt(centerX, lookY, 0);
      camera.updateMatrixWorld();
    }

    function rebuildPods(podCount: number): void {
      for (const pv of podVisuals) {
        stageGroup.remove(pv.group);
        (pv.glowRing.material as THREE.Material).dispose();
        (pv.targetRing.material as THREE.Material).dispose();
      }
      podVisuals = [];
      podLayouts = computePodLayouts(podCount);

      for (let i = 0; i < podCount; i++) {
        const layout = podLayouts[i];
        const group = new THREE.Group();
        group.position.set(layout.x, layout.y, layout.z);

        // Soft ground contact shadow under base pedestal
        const shadowDisc = new THREE.Mesh(podShadowGeo, podShadowMat);
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.y = -POD_RADIUS - 0.13;
        group.add(shadowDisc);

        // Frosted pedestal base
        const basePad = new THREE.Mesh(podBasePadGeo, podPadMat);
        basePad.position.y = -POD_RADIUS - 0.04;
        group.add(basePad);

        // Glass body + specular highlight strip
        const wall = new THREE.Mesh(podWallGeo, podGlassMat);
        wall.position.y = POD_HEIGHT / 2;
        wall.renderOrder = 3;
        group.add(wall);

        const highlight = new THREE.Mesh(podHighlightGeo, podHighlightMat);
        highlight.position.y = POD_HEIGHT / 2;
        highlight.renderOrder = 4;
        group.add(highlight);

        const bottom = new THREE.Mesh(podBottomGeo, podGlassMat);
        bottom.position.y = 0;
        bottom.renderOrder = 3;
        group.add(bottom);

        const rim = new THREE.Mesh(podRimGeo, podRimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = POD_HEIGHT;
        rim.renderOrder = 4;
        group.add(rim);

        // Selection glow ring
        const glowMat = new THREE.MeshBasicMaterial({
          color: '#fde047',
          transparent: true,
          opacity: 0,
        });
        const glowRing = new THREE.Mesh(glowRingGeo, glowMat);
        glowRing.rotation.x = Math.PI / 2;
        glowRing.position.y = POD_HEIGHT + 0.02;
        group.add(glowRing);

        // Valid target indicator ring
        const targetMat = new THREE.MeshBasicMaterial({
          color: '#10b981',
          transparent: true,
          opacity: 0,
        });
        const targetRing = new THREE.Mesh(targetRingGeo, targetMat);
        targetRing.rotation.x = Math.PI / 2;
        targetRing.position.y = POD_HEIGHT + 0.07;
        group.add(targetRing);

        // Golden Seal Cap (hidden until completed)
        const sealCap = new THREE.Group();
        sealCap.position.y = POD_HEIGHT;
        sealCap.scale.setScalar(0.001);
        sealCap.visible = false;

        const dome = new THREE.Mesh(sealDomeGeo, sealGoldMat);
        const crownRim = new THREE.Mesh(sealRimGeo, sealGoldMat);
        crownRim.rotation.x = Math.PI / 2;
        const knob = new THREE.Mesh(sealKnobGeo, sealGoldMat);
        knob.position.y = POD_RADIUS * 0.96 + 0.12;
        sealCap.add(dome, crownRim, knob);
        group.add(sealCap);

        // Invisible generous touch hit mesh
        const hitMesh = new THREE.Mesh(hitBoxGeo, hitMat);
        hitMesh.position.y = POD_HEIGHT / 2 + 0.25;
        hitMesh.userData = { podIndex: i };
        group.add(hitMesh);

        stageGroup.add(group);
        podVisuals.push({
          group,
          hitMesh,
          glowRing,
          targetRing,
          sealCap,
          sealProgress: 0,
          wobbleTime: 0,
        });
      }

      updateCameraFraming(podLayouts);
    }

    function applyOrbAppearance(
      visual: OrbVisual,
      theme: OrbThemeId,
      color: OrbItem['color'],
      revealed: boolean
    ): void {
      visual.theme = theme;
      visual.color = color;
      visual.revealed = revealed;

      if (!revealed) {
        visual.material.map = null;
        visual.material.color.set('#cbd5e1');
        visual.material.emissive.set('#475569');
        visual.material.emissiveIntensity = 0.22;
        visual.material.opacity = 0.78;
        visual.badgeMaterial.map = textureRegistry.getMysteryTexture();
        visual.badgeMaterial.needsUpdate = true;
        visual.badge.visible = true;
        visual.badge.scale.setScalar(1.0);
        visual.ringMesh.visible = false;
        visual.material.needsUpdate = true;
        return;
      }

      const colorDef = ORB_COLORS[color];
      visual.material.map = textureRegistry.getSphereTexture(theme, color);
      visual.material.color.set('#ffffff');
      visual.material.emissive.set(colorDef.emissiveHex);
      visual.material.emissiveIntensity = 0.24;
      visual.material.opacity = theme === 'classic' ? 0.84 : 0.98;
      visual.material.needsUpdate = true;

      if (theme === 'classic') {
        visual.badgeMaterial.map = textureRegistry.getBadgeTexture(color);
        visual.badgeMaterial.needsUpdate = true;
        visual.badge.visible = true;
        visual.badge.scale.setScalar(1.0);
        visual.ringMesh.visible = false;
      } else if (theme === 'planet') {
        visual.badgeMaterial.map = textureRegistry.getBadgeTexture(color);
        visual.badgeMaterial.needsUpdate = true;
        visual.badge.visible = true;
        visual.badge.scale.setScalar(0.55);
        visual.ringMesh.visible = color % 2 === 0;
        visual.ringMaterial.color.set(colorDef.accentHex);
      } else {
        visual.badgeMaterial.map = textureRegistry.getBadgeTexture(color);
        visual.badgeMaterial.needsUpdate = true;
        visual.badge.visible = theme === 'candy';
        visual.badge.scale.setScalar(theme === 'candy' ? 0.65 : 1.0);
        visual.ringMesh.visible = false;
      }
    }

    function createOrbVisual(orb: OrbItem, podIdx: number, slotIdx: number, theme: OrbThemeId): OrbVisual {
      const group = new THREE.Group();

      const material = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.14,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.9,
      });

      const sphere = new THREE.Mesh(orbSphereGeo, material);
      sphere.rotation.y = -Math.PI / 2;
      sphere.renderOrder = 1;
      group.add(sphere);

      const badgeMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
      });
      const badge = new THREE.Mesh(orbBadgeGeo, badgeMaterial);
      badge.position.z = 0.06;
      badge.renderOrder = 0;
      group.add(badge);

      const ringMaterial = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.8,
      });
      const ringMesh = new THREE.Mesh(orbPlanetRingGeo, ringMaterial);
      ringMesh.rotation.x = Math.PI * 0.36;
      ringMesh.rotation.y = Math.PI * 0.12;
      ringMesh.visible = false;
      group.add(ringMesh);

      const startPos = getOrbRestingPosition(podLayouts[podIdx], slotIdx);
      group.position.copy(startPos);
      stageGroup.add(group);

      const visual: OrbVisual = {
        id: orb.id,
        group,
        sphere,
        material,
        badge,
        badgeMaterial,
        ringMesh,
        ringMaterial,
        color: orb.color,
        revealed: orb.revealed,
        theme,
        pos: startPos.clone(),
        startPos: startPos.clone(),
        midPos: startPos.clone(),
        endPos: startPos.clone(),
        animTime: 0,
        animDuration: 0.28,
        isAnimatingFlight: false,
        squashTime: -1,
        podIndex: podIdx,
        slotIndex: slotIdx,
      };

      applyOrbAppearance(visual, theme, orb.color, orb.revealed);
      return visual;
    }

    function syncSceneWithState(): void {
      const { pods: curPods, theme: curTheme, levelNumber: curLevel, moveSequence: curMoveSeq } =
        stateRef.current;

      const isNewLevel = curLevel !== lastProcessedLevel;
      if (podVisuals.length !== curPods.length || isNewLevel) {
        if (isNewLevel) {
          for (const ov of orbVisualMap.values()) {
            stageGroup.remove(ov.group);
            ov.material.dispose();
            ov.badgeMaterial.dispose();
            ov.ringMaterial.dispose();
          }
          orbVisualMap.clear();
          completedPodSet.clear();
          lastProcessedLevel = curLevel;
        }
        rebuildPods(curPods.length);
      }

      const activeIds = new Set<string>();
      const didMoveOccur = curMoveSeq !== lastProcessedMoveSeq;
      lastProcessedMoveSeq = curMoveSeq;

      for (let pIdx = 0; pIdx < curPods.length; pIdx++) {
        const pod = curPods[pIdx];
        const layout = podLayouts[pIdx];
        const completed = isPodCompleted(pod, POD_CAPACITY);

        if (completed && !completedPodSet.has(pIdx)) {
          completedPodSet.add(pIdx);
          if (didMoveOccur) {
            spawnConfettiBurst(new THREE.Vector3(layout.x, layout.y, layout.z));
          }
        } else if (!completed && completedPodSet.has(pIdx)) {
          completedPodSet.delete(pIdx);
        }

        for (let sIdx = 0; sIdx < pod.length; sIdx++) {
          const orb = pod[sIdx];
          activeIds.add(orb.id);
          let visual = orbVisualMap.get(orb.id);

          if (!visual) {
            visual = createOrbVisual(orb, pIdx, sIdx, curTheme);
            orbVisualMap.set(orb.id, visual);
          } else {
            if (visual.theme !== curTheme || visual.color !== orb.color || visual.revealed !== orb.revealed) {
              const justRevealed = !visual.revealed && orb.revealed;
              applyOrbAppearance(visual, curTheme, orb.color, orb.revealed);
              if (justRevealed) {
                visual.squashTime = 0;
              }
            }

            if (visual.podIndex !== pIdx || visual.slotIndex !== sIdx) {
              const newTarget = getOrbRestingPosition(layout, sIdx);
              visual.startPos.copy(visual.pos);
              visual.endPos.copy(newTarget);

              const arcPeakY = Math.max(visual.startPos.y, visual.endPos.y, layout.y + POD_HEIGHT + 1.1) + 0.55;
              visual.midPos.set(
                (visual.startPos.x + visual.endPos.x) * 0.5,
                arcPeakY,
                Math.max(visual.startPos.z, visual.endPos.z) + 0.4
              );

              visual.animTime = 0;
              visual.animDuration = visual.podIndex === pIdx ? 0.18 : 0.3;
              visual.isAnimatingFlight = true;
              visual.podIndex = pIdx;
              visual.slotIndex = sIdx;
            }
          }
        }
      }

      for (const [id, ov] of orbVisualMap.entries()) {
        if (!activeIds.has(id)) {
          stageGroup.remove(ov.group);
          ov.material.dispose();
          ov.badgeMaterial.dispose();
          ov.ringMaterial.dispose();
          orbVisualMap.delete(id);
        }
      }
    }

    syncTriggerRef.current = syncSceneWithState;
    syncSceneWithState();

    // Pointer / touch raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 400) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hitMeshes = podVisuals.map((pv) => pv.hitMesh);
      const intersects = raycaster.intersectObjects(hitMeshes, false);

      if (intersects.length > 0) {
        const podIdx = intersects[0].object.userData.podIndex as number;
        if (typeof podIdx === 'number') {
          callbacksRef.current.onPodTap(podIdx);
          return;
        }
      }
      callbacksRef.current.onDeselect();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => updateCameraFraming(podLayouts);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Animation loop
    let animFrameId = 0;
    let prevTime = performance.now();
    const projVec = new THREE.Vector3();

    const animate = (now: number) => {
      animFrameId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = now * 0.001;

      for (const b of bgDecor) {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * b.speed + b.phase) * 0.35;
      }

      const { pods: curPods, selectedPodIndex: selIdx, validTargetPods: targets, tutorialGuideMove: guide } =
        stateRef.current;

      for (let i = 0; i < podVisuals.length; i++) {
        const pv = podVisuals[i];
        const isSelected = selIdx === i;
        const isTarget = targets.has(i);
        const completed = i < curPods.length && isPodCompleted(curPods[i], POD_CAPACITY);

        const glowMat = pv.glowRing.material as THREE.MeshBasicMaterial;
        glowMat.opacity += ((isSelected ? 0.94 : 0) - glowMat.opacity) * Math.min(1, dt * 14);
        if (isSelected) {
          const pulse = 1 + Math.sin(elapsed * 6) * 0.06;
          pv.glowRing.scale.setScalar(pulse);
        }

        const targetMat = pv.targetRing.material as THREE.MeshBasicMaterial;
        targetMat.opacity += ((isTarget ? 0.78 : 0) - targetMat.opacity) * Math.min(1, dt * 12);
        if (isTarget) {
          const pulse = 1 + Math.sin(elapsed * 5 + i) * 0.05;
          pv.targetRing.scale.setScalar(pulse);
        }

        if (completed) {
          pv.sealCap.visible = true;
          pv.sealProgress = Math.min(1, pv.sealProgress + dt * 4.5);
          const t = pv.sealProgress;
          const overshoot = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.18 : 1;
          pv.sealCap.scale.setScalar(t * overshoot);
        } else {
          pv.sealProgress = 0;
          pv.sealCap.visible = false;
        }
      }

      for (let pIdx = 0; pIdx < curPods.length; pIdx++) {
        const pod = curPods[pIdx];
        const layout = podLayouts[pIdx];
        if (!layout) continue;

        for (let sIdx = 0; sIdx < pod.length; sIdx++) {
          const orb = pod[sIdx];
          const ov = orbVisualMap.get(orb.id);
          if (!ov) continue;

          const isTopSelected = selIdx === pIdx && sIdx === pod.length - 1;

          if (ov.isAnimatingFlight) {
            ov.animTime += dt;
            const rawT = Math.min(1, ov.animTime / ov.animDuration);
            const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
            const oneMinusT = 1 - t;

            ov.pos.set(
              oneMinusT * oneMinusT * ov.startPos.x + 2 * oneMinusT * t * ov.midPos.x + t * t * ov.endPos.x,
              oneMinusT * oneMinusT * ov.startPos.y + 2 * oneMinusT * t * ov.midPos.y + t * t * ov.endPos.y,
              oneMinusT * oneMinusT * ov.startPos.z + 2 * oneMinusT * t * ov.midPos.z + t * t * ov.endPos.z
            );

            if (rawT >= 1) {
              ov.isAnimatingFlight = false;
              ov.pos.copy(ov.endPos);
              ov.squashTime = 0;
            }
          } else {
            const desired = isTopSelected ? getOrbHoverPosition(layout) : getOrbRestingPosition(layout, sIdx);
            if (isTopSelected) {
              desired.y += Math.sin(elapsed * 6.5) * 0.09;
            }
            ov.pos.lerp(desired, Math.min(1, dt * 16));
          }

          ov.group.position.copy(ov.pos);

          if (ov.squashTime >= 0) {
            ov.squashTime += dt;
            const dur = 0.28;
            if (ov.squashTime >= dur) {
              ov.squashTime = -1;
              ov.group.scale.set(1, 1, 1);
            } else {
              const p = ov.squashTime / dur;
              const damp = Math.exp(-p * 5.5);
              const wave = Math.sin(p * Math.PI * 2.5);
              const sy = 1 - 0.24 * damp * wave;
              const sxz = 1 + 0.16 * damp * wave;
              ov.group.scale.set(sxz, sy, sxz);
            }
          } else {
            ov.group.scale.set(1, 1, 1);
          }

          if (isTopSelected) {
            ov.group.rotation.y = Math.sin(elapsed * 3.5) * 0.18;
          } else {
            ov.group.rotation.y += (0 - ov.group.rotation.y) * Math.min(1, dt * 10);
          }
        }
      }

      for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const cp = confettiParticles[i];
        cp.life += dt;
        if (cp.life >= cp.maxLife) {
          stageGroup.remove(cp.mesh);
          (cp.mesh.material as THREE.Material).dispose();
          confettiParticles.splice(i, 1);
          continue;
        }
        cp.vel.y -= 9.5 * dt;
        cp.vel.multiplyScalar(0.985);
        cp.mesh.position.addScaledVector(cp.vel, dt);
        cp.mesh.rotation.x += cp.rotVel.x * dt;
        cp.mesh.rotation.y += cp.rotVel.y * dt;
        cp.mesh.rotation.z += cp.rotVel.z * dt;
        const fade = 1 - cp.life / cp.maxLife;
        cp.mesh.scale.setScalar(Math.max(0.01, fade));
      }

      renderer.render(scene, camera);

      // Project Level 1 tutorial hand after camera render so world matrix is guaranteed current
      if (handOverlayRef.current) {
        if (guide && podLayouts[guide.from] && podLayouts[guide.to]) {
          const targetIdx = selIdx === guide.from ? guide.to : guide.from;
          const layout = podLayouts[targetIdx];
          const anchorY =
            selIdx === guide.from ? layout.y + POD_HEIGHT + 0.05 : layout.y + POD_HEIGHT - 0.18;
          projVec.set(layout.x, anchorY, layout.z);
          projVec.project(camera);

          const w = container.clientWidth;
          const h = container.clientHeight;
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;

          handOverlayRef.current.style.opacity = '1';
          handOverlayRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, 0)`;
        } else {
          handOverlayRef.current.style.opacity = '0';
        }
      }
    };

    animFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);

      for (const ov of orbVisualMap.values()) {
        ov.material.dispose();
        ov.badgeMaterial.dispose();
        ov.ringMaterial.dispose();
      }
      orbVisualMap.clear();
      for (const cp of confettiParticles) {
        (cp.mesh.material as THREE.Material).dispose();
      }
      for (const pv of podVisuals) {
        (pv.glowRing.material as THREE.Material).dispose();
        (pv.targetRing.material as THREE.Material).dispose();
      }

      textureRegistry.dispose();
      podWallGeo.dispose();
      podHighlightGeo.dispose();
      podBottomGeo.dispose();
      podRimGeo.dispose();
      podBasePadGeo.dispose();
      podShadowGeo.dispose();
      glowRingGeo.dispose();
      targetRingGeo.dispose();
      hitBoxGeo.dispose();
      orbSphereGeo.dispose();
      orbBadgeGeo.dispose();
      orbPlanetRingGeo.dispose();
      sealDomeGeo.dispose();
      sealRimGeo.dispose();
      sealKnobGeo.dispose();
      confettiGeo.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      podGlassMat.dispose();
      podHighlightMat.dispose();
      podRimMat.dispose();
      podPadMat.dispose();
      podShadowMat.dispose();
      hitMat.dispose();
      sealGoldMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="relative h-full w-full cursor-pointer">
      {/* Level 1 Tap Guide Hand — anchored cleanly above target pod */}
      <div
        ref={handOverlayRef}
        className="pointer-events-none absolute top-0 left-0 z-10 opacity-0 transition-opacity duration-200"
      >
        <div className="animate-float-slow relative flex flex-col items-center">
          <div className="absolute -top-1.5 h-7 w-7 animate-ping rounded-full border-4 border-amber-400/90 bg-amber-200/40" />
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12 drop-shadow-[0_4px_10px_rgba(15,23,42,0.35)]"
            fill="none"
          >
            <path
              d="M27 10a5 5 0 0 1 10 0v18l3.2-1.4a4.5 4.5 0 0 1 6.1 2.7l.4 1.2 3.2-.8a4.2 4.2 0 0 1 5.1 4.1v11.5C55 54 48.2 60 39.5 60h-6.8c-5.4 0-10.4-2.8-13.2-7.4l-6.1-10.1a4.2 4.2 0 0 1 5.7-5.8L27 40V10Z"
              fill="#FFF7ED"
              stroke="#0F172A"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};
