import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AquariumCategory,
  EquipmentItem,
  LivestockItem,
  Selected3DObject,
  TwinConditionState,
} from '../../types/aquatrack';
import {
  AquariumEquipmentProps,
  AquascapeBiome,
  FishConfig,
  RisingBubbles,
  TropicalFish,
  UnderwaterParticles,
} from './AquariumEntities';
import { createSandCausticTexture, detectWebGLCapabilities } from './webglUtils';
import { DEMO_IMAGES } from '../../data/demoData';
import { ChevronDown, ChevronUp, Eye, Sun, Moon, Sparkles } from 'lucide-react';

type CameraPreset = 'full' | 'reef' | 'top' | 'macro';
type LightMode = 'daylight' | 'actinic' | 'moonlight';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  full: { pos: [0, 0.55, 6.4], target: [0, -0.05, 0] },
  reef: { pos: [1.8, 0.25, 3.6], target: [0.4, -0.25, -0.15] },
  top: { pos: [0, 4.6, 3.3], target: [0, -0.4, 0] },
  macro: { pos: [-2.1, 0.3, 3.2], target: [-0.8, -0.15, 0] },
};

function getFishForCategory(category: AquariumCategory): FishConfig[] {
  if (category === 'freshwater') {
    return [
      {
        id: 'fish-cardinal-1',
        name: 'Cardinal Tetra (Lead)',
        scientific: 'Paracheirodon axelrodi',
        primaryColor: '#1f536e',
        stripeColor: '#27D6C5',
        accentColor: '#FF6457',
        pattern: 'tetra',
        scale: 0.52,
        orbitRadiusX: 1.65,
        orbitRadiusZ: 0.65,
        baseY: 0.22,
        speed: 0.52,
        phase: 0.2,
        notes: 'Schooling freshwater characin thriving at pH 6.8 and 24.5°C.',
      },
      {
        id: 'fish-cardinal-2',
        name: 'Cardinal Tetra',
        scientific: 'Paracheirodon axelrodi',
        primaryColor: '#1f536e',
        stripeColor: '#27D6C5',
        accentColor: '#FF6457',
        pattern: 'tetra',
        scale: 0.48,
        orbitRadiusX: 1.5,
        orbitRadiusZ: 0.58,
        baseY: 0.08,
        speed: 0.54,
        phase: 0.6,
        notes: 'Part of an 18-fish schooling community.',
      },
      {
        id: 'fish-cardinal-3',
        name: 'Cardinal Tetra',
        scientific: 'Paracheirodon axelrodi',
        primaryColor: '#1f536e',
        stripeColor: '#27D6C5',
        accentColor: '#FF6457',
        pattern: 'tetra',
        scale: 0.5,
        orbitRadiusX: 1.72,
        orbitRadiusZ: 0.52,
        baseY: 0.34,
        speed: 0.48,
        phase: 1.15,
        notes: 'Peaceful mid-water swimmer.',
      },
      {
        id: 'fish-gourami',
        name: 'Honey Gourami',
        scientific: 'Trichogaster chuna',
        primaryColor: '#f59e0b',
        stripeColor: '#fde68a',
        accentColor: '#FF927E',
        pattern: 'angel',
        scale: 0.72,
        orbitRadiusX: 1.35,
        orbitRadiusZ: 0.55,
        baseY: 0.58,
        speed: 0.32,
        phase: 2.8,
        notes: 'Calm surface labyrinth fish compatible with planted aquascapes.',
      },
    ];
  }

  if (category === 'saltwater') {
    return [
      {
        id: 'fish-yellow-tang',
        name: 'Yellow Tang',
        scientific: 'Zebrasoma flavescens',
        primaryColor: '#facc15',
        stripeColor: '#fef08a',
        accentColor: '#eab308',
        pattern: 'tang',
        scale: 0.92,
        orbitRadiusX: 1.8,
        orbitRadiusZ: 0.68,
        baseY: 0.3,
        speed: 0.42,
        phase: 0.3,
        notes: 'Herbivorous marine tang grazing microalgae along calcareous live rock.',
      },
      {
        id: 'fish-flame-angel',
        name: 'Flame Angelfish',
        scientific: 'Centropyge loricula',
        primaryColor: '#f97316',
        stripeColor: '#1e293b',
        accentColor: '#FF927E',
        pattern: 'angel',
        scale: 0.78,
        orbitRadiusX: 1.45,
        orbitRadiusZ: 0.62,
        baseY: -0.05,
        speed: 0.48,
        phase: 2.1,
        notes: 'Vibrant dwarf angelfish housed in FOWLR system away from LPS corals.',
      },
      {
        id: 'fish-royal-gramma',
        name: 'Royal Gramma',
        scientific: 'Gramma loreto',
        primaryColor: '#7e22ce',
        stripeColor: '#a855f7',
        accentColor: '#facc15',
        pattern: 'tang',
        scale: 0.66,
        orbitRadiusX: 1.25,
        orbitRadiusZ: 0.55,
        baseY: 0.5,
        speed: 0.38,
        phase: 4.1,
        notes: 'Peaceful basslet hovering near rock crevices.',
      },
    ];
  }

  // Reef default
  return [
    {
      id: 'fish-clown-1',
      name: 'Ocellaris Clownfish (Female)',
      scientific: 'Amphiprion ocellaris',
      primaryColor: '#f97316',
      stripeColor: '#ffffff',
      accentColor: '#ea580c',
      pattern: 'clown',
      scale: 0.76,
      orbitRadiusX: 1.15,
      orbitRadiusZ: 0.55,
      baseY: 0.22,
      speed: 0.45,
      phase: 0.4,
      notes: 'Bonded pair female staying close to the left Hammer Coral cluster.',
    },
    {
      id: 'fish-clown-2',
      name: 'Ocellaris Clownfish (Male)',
      scientific: 'Amphiprion ocellaris',
      primaryColor: '#fb923c',
      stripeColor: '#ffffff',
      accentColor: '#ea580c',
      pattern: 'clown',
      scale: 0.62,
      orbitRadiusX: 1.05,
      orbitRadiusZ: 0.48,
      baseY: 0.08,
      speed: 0.48,
      phase: 0.95,
      notes: 'Captive-bred reef-safe clownfish.',
    },
    {
      id: 'fish-regal-tang',
      name: 'Blue Regal Tang',
      scientific: 'Paracanthurus hepatus',
      primaryColor: '#1d4ed8',
      stripeColor: '#0f172a',
      accentColor: '#facc15',
      pattern: 'tang',
      scale: 0.96,
      orbitRadiusX: 1.9,
      orbitRadiusZ: 0.66,
      baseY: 0.46,
      speed: 0.4,
      phase: 2.6,
      notes: 'Active open-water reef swimmer requiring generous horizontal tank length.',
    },
    {
      id: 'fish-chromis',
      name: 'Blue-Green Chromis',
      scientific: 'Chromis viridis',
      primaryColor: '#0891b2',
      stripeColor: '#75E6DA',
      accentColor: '#27D6C5',
      pattern: 'tetra',
      scale: 0.58,
      orbitRadiusX: 1.65,
      orbitRadiusZ: 0.62,
      baseY: 0.78,
      speed: 0.55,
      phase: 4.5,
      notes: 'Peaceful upper-column planktivore adding lively movement near surface caustics.',
    },
  ];
}

function mapLivestockToFishConfigs(
  category: AquariumCategory,
  livestockItems?: LivestockItem[]
): FishConfig[] {
  if (!livestockItems) {
    return getFishForCategory(category);
  }
  const fishEntries = livestockItems.filter((l) => l.livestock_type === 'fish');
  if (fishEntries.length === 0) {
    return [];
  }

  const palette = [
    { primary: '#f97316', stripe: '#ffffff', accent: '#ea580c', pattern: 'clown' as const },
    { primary: '#1d4ed8', stripe: '#0f172a', accent: '#facc15', pattern: 'tang' as const },
    { primary: '#facc15', stripe: '#fef08a', accent: '#eab308', pattern: 'tang' as const },
    { primary: '#1f536e', stripe: '#27D6C5', accent: '#FF6457', pattern: 'tetra' as const },
    { primary: '#7e22ce', stripe: '#a855f7', accent: '#facc15', pattern: 'angel' as const },
  ];

  const configs: FishConfig[] = [];
  fishEntries.forEach((item, idx) => {
    const lower = `${item.common_name} ${item.scientific_name}`.toLowerCase();
    let style = palette[idx % palette.length];
    if (lower.includes('clown')) style = palette[0];
    else if (lower.includes('regal') || lower.includes('hepatus')) style = palette[1];
    else if (lower.includes('yellow tang') || lower.includes('flavescens')) style = palette[2];
    else if (lower.includes('tetra') || lower.includes('chromis') || lower.includes('rasbora')) style = palette[3];
    else if (lower.includes('angel') || lower.includes('gourami') || lower.includes('gramma')) style = palette[4];

    const renderCount = Math.min(3, Math.max(1, item.quantity >= 6 ? 3 : item.quantity));
    for (let copy = 0; copy < renderCount; copy++) {
      configs.push({
        id: `${item.id}-${copy}`,
        name: item.common_name,
        scientific: item.scientific_name || `${item.livestock_type} (${item.care_level})`,
        primaryColor: style.primary,
        stripeColor: style.stripe,
        accentColor: style.accent,
        pattern: style.pattern,
        scale: lower.includes('tetra') ? 0.5 : lower.includes('tang') ? 0.88 : 0.72,
        orbitRadiusX: 1.1 + ((idx + copy) % 4) * 0.24,
        orbitRadiusZ: 0.48 + ((idx + copy) % 3) * 0.08,
        baseY: -0.15 + ((idx * 2 + copy) % 5) * 0.22,
        speed: 0.36 + ((idx + copy) % 4) * 0.06,
        phase: idx * 1.4 + copy * 0.65,
        notes: `${item.health_observations || item.care_notes} · Qty logged: ${item.quantity}`,
      });
    }
  });
  return configs.slice(0, 9);
}

function StudioEnvironmentRig() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const envRT = pmrem.fromScene(env, 0.04);
    scene.environment = envRT.texture;
    env.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene]);
  return null;
}

function CameraChoreography({
  preset,
  controlsRef,
}: {
  preset: CameraPreset;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const isTransitioning = useRef(true);
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const posVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    isTransitioning.current = true;
  }, [preset]);

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      isTransitioning.current = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => ctrl.removeEventListener('start', onStart);
  }, [controlsRef]);

  useFrame((_, rawDelta) => {
    if (!isTransitioning.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const cfg = CAMERA_PRESETS[preset];
    posVec.set(...cfg.pos);
    targetVec.set(...cfg.target);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, posVec.x, 4.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, posVec.y, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, posVec.z, 4.2, delta);

    if (controlsRef.current) {
      controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, targetVec.x, 4.2, delta);
      controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, targetVec.y, 4.2, delta);
      controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, targetVec.z, 4.2, delta);
      controlsRef.current.update();
    }

    if (camera.position.distanceTo(posVec) < 0.04) {
      isTransitioning.current = false;
    }
  });

  return null;
}

function AquariumTankContent({
  category,
  lightMode,
  preset,
  selectedId,
  onSelect,
  isSoftwareGl,
  showTankGlass,
  conditionState,
  livestockItems,
  equipmentItems,
}: {
  category: AquariumCategory;
  lightMode: LightMode;
  preset: CameraPreset;
  selectedId: string | null;
  onSelect: (obj: Selected3DObject) => void;
  isSoftwareGl: boolean;
  showTankGlass: boolean;
  conditionState?: TwinConditionState;
  livestockItems?: LivestockItem[];
  equipmentItems?: EquipmentItem[];
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const waterSurfaceRef = useRef<THREE.Mesh>(null);
  const sandTexture = useMemo(() => createSandCausticTexture(category), [category]);
  const fishList = useMemo(
    () => mapLivestockToFishConfigs(category, livestockItems),
    [category, livestockItems]
  );

  useEffect(() => {
    return () => sandTexture.dispose();
  }, [sandTexture]);

  const rippleFreq =
    conditionState?.thermalStress === 'warm'
      ? 2.1
      : conditionState?.thermalStress === 'cold'
      ? 0.95
      : 1.4;

  useFrame(({ clock }) => {
    if (waterSurfaceRef.current) {
      waterSurfaceRef.current.position.y = 1.38 + Math.sin(clock.getElapsedTime() * rippleFreq) * 0.02;
    }
  });

  const nutrientLoad = conditionState?.nutrientLoadIndex ?? 0.08;
  const bgColor = useMemo(() => {
    const baseHex =
      lightMode === 'moonlight'
        ? '#030d18'
        : lightMode === 'actinic'
        ? '#04182b'
        : '#061B2B';
    if (!conditionState || nutrientLoad <= 0.15) return baseHex;
    const baseColor = new THREE.Color(baseHex);
    const bloomColor = new THREE.Color('#133627');
    return `#${baseColor.lerp(bloomColor, Math.min(0.65, nutrientLoad * 0.7)).getHexString()}`;
  }, [conditionState, lightMode, nutrientLoad]);

  const fogDensity = 0.068 + nutrientLoad * 0.055;
  const keyLightColor =
    lightMode === 'actinic' ? '#38e8d8' : lightMode === 'moonlight' ? '#3b82f6' : '#e6fbff';
  const keyIntensity = lightMode === 'moonlight' ? 0.85 : lightMode === 'actinic' ? 1.5 : 2.1;
  const thermalRimColor =
    conditionState?.thermalStress === 'warm'
      ? '#fb7185'
      : conditionState?.thermalStress === 'cold'
      ? '#38bdf8'
      : '#FF927E';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fogExp2 attach="fog" args={[bgColor, fogDensity]} />
      <StudioEnvironmentRig />

      {/* 3-Point Underwater Lighting Rig */}
      <hemisphereLight args={['#75E6DA', '#061B2B', lightMode === 'moonlight' ? 0.45 : 0.9]} />
      <directionalLight
        position={[2.5, 6.2, 3.2]}
        intensity={keyIntensity}
        color={keyLightColor}
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <pointLight position={[-3.2, 1.5, -1.8]} intensity={1.1} color="#27D6C5" distance={12} />
      <pointLight
        position={[2.8, 0.4, 2.2]}
        intensity={conditionState?.thermalStress === 'warm' ? 1.05 : 0.7}
        color={thermalRimColor}
        distance={10}
      />

      {/* Volumetric overhead underwater light shafts */}
      {[-1.1, 0.1, 1.25].map((x, idx) => (
        <mesh key={idx} position={[x, 0.35, -0.3]} rotation={[0, 0, (idx - 1) * 0.08]}>
          <coneGeometry args={[1.05, 2.8, 16, 1, true]} />
          <meshBasicMaterial
            color={lightMode === 'moonlight' ? '#2563eb' : '#75E6DA'}
            transparent
            opacity={lightMode === 'moonlight' ? 0.04 : 0.065}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Substrate Sandbed / Aquasoil */}
      <mesh position={[0, -1.16, 0]} receiveShadow>
        <boxGeometry args={[5.5, 0.24, 2.5]} />
        <meshStandardMaterial map={sandTexture} roughness={0.86} metalness={0.04} />
      </mesh>

      {/* Dark ocean backdrop wall inside tank */}
      <mesh position={[0, 0.1, -1.26]}>
        <planeGeometry args={[5.52, 2.72]} />
        <meshStandardMaterial
          color={lightMode === 'actinic' ? '#041f36' : '#072236'}
          roughness={0.9}
        />
      </mesh>

      {/* Rimless Glass Tank Enclosure */}
      {showTankGlass && (
        <group>
          {/* Base pedestal */}
          <mesh position={[0, -1.36, 0]}>
            <boxGeometry args={[5.62, 0.16, 2.62]} />
            <meshStandardMaterial color="#05131f" roughness={0.35} metalness={0.65} />
          </mesh>
          {/* Subtle glass panes */}
          <mesh position={[0, 0.12, 1.25]} renderOrder={5}>
            <planeGeometry args={[5.52, 2.74]} />
            <meshPhysicalMaterial
              color="#75E6DA"
              transparent
              opacity={0.08 + nutrientLoad * 0.04}
              roughness={0.05}
              metalness={0.1}
              depthWrite={false}
            />
          </mesh>
          {/* Side glass panes */}
          <mesh position={[-2.76, 0.12, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={5}>
            <planeGeometry args={[2.52, 2.74]} />
            <meshPhysicalMaterial color="#75E6DA" transparent opacity={0.11} roughness={0.06} depthWrite={false} />
          </mesh>
          <mesh position={[2.76, 0.12, 0]} rotation={[0, -Math.PI / 2, 0]} renderOrder={5}>
            <planeGeometry args={[2.52, 2.74]} />
            <meshPhysicalMaterial color="#75E6DA" transparent opacity={0.11} roughness={0.06} depthWrite={false} />
          </mesh>
          {/* Glass frame wireframe edges */}
          <lineSegments position={[0, 0.12, 0]}>
            <edgesGeometry args={[new THREE.BoxGeometry(5.54, 2.76, 2.52)]} />
            <lineBasicMaterial color="#75E6DA" transparent opacity={0.28} />
          </lineSegments>
        </group>
      )}

      {/* Rippling water surface plane */}
      <mesh ref={waterSurfaceRef} position={[0, 1.38, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <planeGeometry args={[5.48, 2.48]} />
        <meshPhysicalMaterial
          color="#27D6C5"
          transparent
          opacity={0.22}
          roughness={0.12}
          metalness={0.15}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Biome hardscape & corals/plants */}
      <AquascapeBiome
        category={category}
        selectedId={selectedId}
        onSelect={onSelect}
        conditionState={conditionState}
        livestockItems={livestockItems}
      />

      {/* Tank Equipment */}
      <AquariumEquipmentProps
        lightMode={lightMode}
        onSelect={onSelect}
        equipmentItems={equipmentItems}
      />

      {/* Animated Tropical Fish */}
      {fishList.map((fish) => (
        <TropicalFish key={fish.id} config={fish} selectedId={selectedId} onSelect={onSelect} />
      ))}

      {/* Bubbles & micro-particles */}
      <RisingBubbles
        count={isSoftwareGl ? 45 : 80}
        oxygenationLevel={conditionState?.oxygenationLevel ?? 0.85}
      />
      <UnderwaterParticles count={isSoftwareGl ? 60 : Math.round(110 + nutrientLoad * 80)} />

      <OrbitControls
        ref={controlsRef}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.06}
        minDistance={3.2}
        maxDistance={10.5}
        maxPolarAngle={Math.PI * 0.56}
        minPolarAngle={0.25}
      />
      <CameraChoreography preset={preset} controlsRef={controlsRef} />
    </>
  );
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function AquariumScene3D({
  category,
  tankName,
  heightClass = 'h-[480px]',
  showControls = true,
  showTankGlass = true,
  interactive = true,
  onObjectSelect,
  conditionState,
  livestockItems,
  equipmentItems,
}: {
  category: AquariumCategory;
  tankName?: string;
  heightClass?: string;
  showControls?: boolean;
  showTankGlass?: boolean;
  interactive?: boolean;
  onObjectSelect?: (obj: Selected3DObject | null) => void;
  conditionState?: TwinConditionState;
  livestockItems?: LivestockItem[];
  equipmentItems?: EquipmentItem[];
}) {
  const capabilities = useMemo(() => detectWebGLCapabilities(), []);
  const [fallback2D, setFallback2D] = useState(!capabilities.webgl);
  const [preset, setPreset] = useState<CameraPreset>('full');
  const [lightMode, setLightMode] = useState<LightMode>(category === 'reef' ? 'actinic' : 'daylight');
  const [dockOpen, setDockOpen] = useState(true);
  const [selectedObj, setSelectedObj] = useState<Selected3DObject | null>(null);

  useEffect(() => {
    setSelectedObj(null);
    setLightMode(category === 'reef' ? 'actinic' : 'daylight');
  }, [category]);

  const handleSelect = (obj: Selected3DObject) => {
    setSelectedObj(obj);
    onObjectSelect?.(obj);
  };

  const fallbackPhoto =
    category === 'freshwater'
      ? DEMO_IMAGES.freshwater
      : category === 'saltwater'
      ? DEMO_IMAGES.saltwater
      : DEMO_IMAGES.reef;

  const fallbackView = (
    <div className={`relative w-full ${heightClass} overflow-hidden rounded-xl bg-[#061B2B] border border-[#75E6DA]/15`}>
      <img
        src={fallbackPhoto}
        alt={tankName || `${category} aquarium visualization`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061B2B]/90 via-[#061B2B]/20 to-transparent" />
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">2D High-Resolution Preview</p>
          <p className="text-sm font-medium text-[#F3FAFA]">{tankName || `${category.toUpperCase()} Ecosystem`}</p>
        </div>
        {capabilities.webgl && (
          <button
            type="button"
            onClick={() => setFallback2D(false)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#087F8C] text-[#F3FAFA] hover:bg-[#27D6C5] hover:text-[#061B2B] transition-colors whitespace-nowrap shrink-0"
          >
            Enable Interactive 3D
          </button>
        )}
      </div>
    </div>
  );

  if (fallback2D) {
    return fallbackView;
  }

  return (
    <div className={`relative w-full ${heightClass} overflow-hidden rounded-xl bg-[#061B2B] border border-[#75E6DA]/15`}>
      <WebGLErrorBoundary fallback={fallbackView}>
        <Suspense
          fallback={
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#061B2B] text-[#75E6DA]">
              <div className="w-10 h-10 rounded-full border-2 border-[#27D6C5]/30 border-t-[#27D6C5] animate-spin mb-3" />
              <p className="text-sm font-medium text-[#F3FAFA]">Initializing 3D Underwater Scene...</p>
            </div>
          }
        >
          <Canvas
            dpr={capabilities.isSoftwareGl ? 1 : [1, 1.75]}
            shadows={!capabilities.isSoftwareGl}
            camera={{ position: [0, 0.55, 6.4], fov: 44, near: 0.1, far: 80 }}
            gl={{
              antialias: !capabilities.isSoftwareGl,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
              powerPreference: 'high-performance',
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setFallback2D(true);
              });
            }}
          >
            <AquariumTankContent
              category={category}
              lightMode={lightMode}
              preset={preset}
              selectedId={selectedObj?.id ?? null}
              onSelect={handleSelect}
              isSoftwareGl={capabilities.isSoftwareGl}
              showTankGlass={showTankGlass}
              conditionState={conditionState}
              livestockItems={livestockItems}
              equipmentItems={equipmentItems}
            />
          </Canvas>
        </Suspense>
      </WebGLErrorBoundary>

      {/* Subtle top-left tank identification */}
      {tankName && showControls && (
        <div className="pointer-events-none absolute top-3.5 left-4 z-10 ocean-hud rounded-lg px-3 py-1.5">
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium text-[#F3FAFA]">{tankName}</p>
            {conditionState && (
              <span className="text-[10px] font-mono text-[#27D6C5]">
                · {conditionState.isSimulated ? 'Simulated Overlay' : 'Recorded Baseline'}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#75E6DA]/80">
            Drag to orbit · Scroll to zoom · Click fish, corals, or equipment
          </p>
        </div>
      )}

      {/* Selected 3D object inspector strip inside bottom dock area (zero center occlusion) */}
      {showControls && interactive && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(96%,780px)] flex flex-col items-center gap-1.5">
          {selectedObj && dockOpen && (
            <div className="w-full ocean-hud rounded-lg px-4 py-2.5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#75E6DA]">
                  <span className="font-semibold text-[#F3FAFA] truncate">{selectedObj.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{selectedObj.subtitle}</span>
                </div>
                <p className="text-xs text-[#F3FAFA]/80 mt-0.5 truncate">{selectedObj.details}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {selectedObj.metricValue && (
                  <div className="text-right">
                    <p className="text-[10px] text-[#75E6DA]/75">{selectedObj.metricLabel}</p>
                    <p className="text-xs font-mono tabular-nums text-[#27D6C5]">{selectedObj.metricValue}</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedObj(null);
                    onObjectSelect?.(null);
                  }}
                  className="text-xs text-[#75E6DA]/80 hover:text-[#F3FAFA] px-2 py-1 rounded hover:bg-white/5"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Collapse / Expand toggle */}
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="ocean-hud rounded-md px-3 py-1 text-[11px] font-medium text-[#75E6DA] hover:text-[#F3FAFA] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            {dockOpen ? 'Hide Controls' : 'Show 3D Controls'}
          </button>

          {/* Unified Collapsible Bottom Control Dock */}
          {dockOpen && (
            <div className="w-full ocean-hud rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              {/* Camera presets */}
              <div className="flex items-center gap-1">
                {(['full', 'reef', 'top', 'macro'] as CameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      preset === p
                        ? 'bg-[#27D6C5] text-[#061B2B]'
                        : 'text-[#F3FAFA]/80 hover:bg-white/10 hover:text-[#F3FAFA]'
                    }`}
                  >
                    {p === 'full' ? 'Full Tank' : p === 'reef' ? 'Scape Focus' : p === 'top' ? 'Top-Down' : 'Macro'}
                  </button>
                ))}
              </div>

              {/* Lighting spectrum selector */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLightMode('daylight')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    lightMode === 'daylight'
                      ? 'bg-[#087F8C] text-[#F3FAFA]'
                      : 'text-[#F3FAFA]/75 hover:bg-white/10'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Daylight
                </button>
                <button
                  type="button"
                  onClick={() => setLightMode('actinic')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    lightMode === 'actinic'
                      ? 'bg-[#087F8C] text-[#F3FAFA]'
                      : 'text-[#F3FAFA]/75 hover:bg-white/10'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Actinic
                </button>
                <button
                  type="button"
                  onClick={() => setLightMode('moonlight')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    lightMode === 'moonlight'
                      ? 'bg-[#087F8C] text-[#F3FAFA]'
                      : 'text-[#F3FAFA]/75 hover:bg-white/10'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Moon
                </button>
                <button
                  type="button"
                  onClick={() => setFallback2D(true)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#75E6DA]/80 hover:text-[#F3FAFA] hover:bg-white/10 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                  title="Switch to 2D photo view for low-power devices"
                >
                  <Eye className="w-3.5 h-3.5" />
                  2D
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
