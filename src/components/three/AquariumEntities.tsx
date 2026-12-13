import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AquariumCategory,
  EquipmentItem,
  LivestockItem,
  Selected3DObject,
  TwinConditionState,
} from '../../types/aquatrack';
import { createFishPatternTexture, createRockTexture } from './webglUtils';

const _dummy = new THREE.Object3D();

export interface FishConfig {
  id: string;
  name: string;
  scientific: string;
  primaryColor: string;
  stripeColor: string;
  accentColor: string;
  pattern: 'clown' | 'tang' | 'tetra' | 'angel';
  scale: number;
  orbitRadiusX: number;
  orbitRadiusZ: number;
  baseY: number;
  speed: number;
  phase: number;
  notes: string;
}

export function TropicalFish({
  config,
  selectedId,
  onSelect,
}: {
  config: FishConfig;
  selectedId: string | null;
  onSelect: (obj: Selected3DObject) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const leftFinRef = useRef<THREE.Mesh>(null);
  const rightFinRef = useRef<THREE.Mesh>(null);

  const texture = useMemo(
    () =>
      createFishPatternTexture(
        config.primaryColor,
        config.stripeColor,
        config.accentColor,
        config.pattern
      ),
    [config.primaryColor, config.stripeColor, config.accentColor, config.pattern]
  );

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  const tailGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-0.22, 0.28, -0.45, 0.34);
    shape.quadraticCurveTo(-0.32, 0, -0.45, -0.34);
    shape.quadraticCurveTo(-0.22, -0.28, 0, 0);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
  }, []);

  const dorsalGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.3, 0);
    shape.quadraticCurveTo(0, 0.28, 0.32, 0.04);
    shape.lineTo(-0.3, 0);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: false });
  }, []);

  useEffect(() => {
    return () => {
      tailGeo.dispose();
      dorsalGeo.dispose();
    };
  }, [tailGeo, dorsalGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * config.speed + config.phase;
    if (!groupRef.current) return;

    // Smooth figure-8 / elliptical underwater cruise path
    const x = Math.sin(t) * config.orbitRadiusX;
    const z = Math.sin(t * 1.45) * config.orbitRadiusZ;
    const y = config.baseY + Math.sin(t * 2.1) * 0.16;

    const dx = Math.cos(t) * config.orbitRadiusX * config.speed;
    const dz = Math.cos(t * 1.45) * 1.45 * config.orbitRadiusZ * config.speed;

    groupRef.current.position.set(x, y, z);
    const heading = Math.atan2(-dz, dx);
    groupRef.current.rotation.y = heading;
    groupRef.current.rotation.z = Math.sin(t * 1.6) * 0.07;

    // Tail and pectoral fin undulation
    const swimCycle = clock.getElapsedTime() * (6.5 + config.speed * 4);
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(swimCycle) * 0.34;
    }
    if (leftFinRef.current && rightFinRef.current) {
      const flutter = Math.sin(swimCycle * 0.8) * 0.24;
      leftFinRef.current.rotation.z = 0.4 + flutter;
      rightFinRef.current.rotation.z = -0.4 - flutter;
    }
  });

  const isSelected = selectedId === config.id;

  return (
    <group
      ref={groupRef}
      scale={config.scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({
          id: config.id,
          name: config.name,
          type: 'fish',
          subtitle: config.scientific,
          details: config.notes,
          metricLabel: 'Behavior',
          metricValue: 'Active cruising',
        });
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {/* Primary sculpted fish torso */}
      <mesh scale={[1.35, 0.72, 0.36]} castShadow>
        <sphereGeometry args={[0.38, 22, 16]} />
        <meshPhysicalMaterial
          map={texture}
          roughness={0.22}
          metalness={0.08}
          clearcoat={0.75}
          clearcoatRoughness={0.18}
          emissive={isSelected ? '#27D6C5' : '#000000'}
          emissiveIntensity={isSelected ? 0.3 : 0}
        />
      </mesh>

      {/* Articulated caudal tail fin */}
      <mesh ref={tailRef} geometry={tailGeo} position={[-0.46, 0, -0.015]}>
        <meshStandardMaterial
          color={config.accentColor}
          roughness={0.45}
          transparent
          opacity={0.92}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Dorsal fin */}
      <mesh geometry={dorsalGeo} position={[0.02, 0.21, -0.012]}>
        <meshStandardMaterial
          color={config.accentColor}
          roughness={0.48}
          transparent
          opacity={0.86}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Pectoral fins */}
      <mesh ref={leftFinRef} position={[0.1, -0.05, 0.14]} rotation={[0.4, 0.2, 0.4]}>
        <coneGeometry args={[0.09, 0.22, 4]} />
        <meshStandardMaterial color={config.stripeColor} roughness={0.5} transparent opacity={0.8} />
      </mesh>
      <mesh ref={rightFinRef} position={[0.1, -0.05, -0.14]} rotation={[-0.4, -0.2, -0.4]}>
        <coneGeometry args={[0.09, 0.22, 4]} />
        <meshStandardMaterial color={config.stripeColor} roughness={0.5} transparent opacity={0.8} />
      </mesh>

      {/* Glossy eyes (left + right) */}
      <mesh position={[0.34, 0.08, 0.1]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.1} />
      </mesh>
      <mesh position={[0.365, 0.085, 0.12]}>
        <sphereGeometry args={[0.024, 8, 8]} />
        <meshStandardMaterial color="#050b12" roughness={0.05} />
      </mesh>
      <mesh position={[0.34, 0.08, -0.1]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.1} />
      </mesh>
      <mesh position={[0.365, 0.085, -0.12]}>
        <sphereGeometry args={[0.024, 8, 8]} />
        <meshStandardMaterial color="#050b12" roughness={0.05} />
      </mesh>

      {/* Selection halo ring */}
      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
          <ringGeometry args={[0.45, 0.52, 24]} />
          <meshBasicMaterial color="#27D6C5" side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
}

export function BranchingCoralCluster({
  id,
  name,
  subtitle,
  details,
  position,
  color,
  tipColor,
  scale = 1,
  tipGlowIntensity = 0.45,
  selectedId,
  onSelect,
}: {
  id: string;
  name: string;
  subtitle: string;
  details: string;
  position: [number, number, number];
  color: string;
  tipColor: string;
  scale?: number;
  tipGlowIntensity?: number;
  selectedId: string | null;
  onSelect: (obj: Selected3DObject) => void;
}) {
  const clusterRef = useRef<THREE.Group>(null);
  const isSelected = selectedId === id;

  const branches = useMemo(
    () => [
      { pos: [0, 0.35, 0] as [number, number, number], rot: [0.1, 0, 0.08] as [number, number, number], h: 0.72, r: 0.075 },
      { pos: [0.22, 0.32, 0.12] as [number, number, number], rot: [0.25, 0.2, -0.45] as [number, number, number], h: 0.62, r: 0.065 },
      { pos: [-0.22, 0.3, -0.08] as [number, number, number], rot: [-0.22, 0, 0.48] as [number, number, number], h: 0.58, r: 0.062 },
      { pos: [0.1, 0.28, -0.22] as [number, number, number], rot: [-0.46, 0.1, -0.18] as [number, number, number], h: 0.52, r: 0.055 },
      { pos: [-0.14, 0.26, 0.22] as [number, number, number], rot: [0.44, -0.1, 0.24] as [number, number, number], h: 0.5, r: 0.052 },
      { pos: [0.34, 0.22, -0.1] as [number, number, number], rot: [-0.15, 0, -0.68] as [number, number, number], h: 0.42, r: 0.048 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!clusterRef.current) return;
    const sway = Math.sin(clock.getElapsedTime() * 1.3 + position[0]) * 0.03;
    clusterRef.current.rotation.z = sway;
  });

  return (
    <group
      ref={clusterRef}
      position={position}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({
          id,
          name,
          type: 'coral',
          subtitle,
          details,
          metricLabel: 'Target Alk',
          metricValue: '8.0–9.5 dKH',
        });
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {/* Calcareous base encrustation */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.34, 0.14, 12]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>
      {branches.map((b, i) => (
        <group key={i} position={b.pos} rotation={b.rot}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[b.r * 0.65, b.r, b.h, 10]} />
            <meshStandardMaterial
              color={color}
              roughness={0.62}
              emissive={isSelected ? '#27D6C5' : color}
              emissiveIntensity={isSelected ? 0.4 : 0.12}
            />
          </mesh>
          <mesh position={[0, b.h / 2 + 0.02, 0]}>
            <sphereGeometry args={[b.r * 0.85, 10, 10]} />
            <meshStandardMaterial
              color={tipColor}
              emissive={tipColor}
              emissiveIntensity={tipGlowIntensity}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function AquascapeBiome({
  category,
  selectedId,
  onSelect,
  conditionState,
  livestockItems,
}: {
  category: AquariumCategory;
  selectedId: string | null;
  onSelect: (obj: Selected3DObject) => void;
  conditionState?: TwinConditionState;
  livestockItems?: LivestockItem[];
}) {
  const rockTex = useMemo(() => createRockTexture(category), [category]);
  useEffect(() => {
    return () => rockTex.dispose();
  }, [rockTex]);

  const plantColor = useMemo(() => {
    if (!conditionState) return '#279b68';
    if (conditionState.nutrientLoadIndex > 0.58) return '#3b8c4e';
    if (conditionState.thermalStress === 'warm') return '#34995d';
    return '#279b68';
  }, [conditionState]);

  const coralTipGlow = useMemo(() => {
    if (!conditionState) return 0.45;
    if (conditionState.alkalinityStress === 'low') return 0.16;
    if (conditionState.alkalinityStress === 'high') return 0.68;
    return 0.52;
  }, [conditionState]);

  const plantItems = useMemo(
    () => (livestockItems ?? []).filter((l) => l.livestock_type === 'plant'),
    [livestockItems]
  );
  const coralItems = useMemo(
    () => (livestockItems ?? []).filter((l) => l.livestock_type === 'coral'),
    [livestockItems]
  );

  // Swaying freshwater stem plants via InstancedMesh
  const plantRef = useRef<THREE.InstancedMesh>(null);
  const plantData = useMemo(() => {
    const items: { x: number; z: number; h: number; phase: number; tilt: number }[] = [];
    for (let i = 0; i < 42; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (1.2 + ((i * 37) % 100) / 55);
      const z = -0.85 + ((i * 59) % 100) / 85;
      items.push({
        x,
        z,
        h: 0.7 + ((i * 19) % 10) * 0.11,
        phase: i * 0.45,
        tilt: ((i % 5) - 2) * 0.08,
      });
    }
    return items;
  }, []);

  useFrame(({ clock }) => {
    if (!plantRef.current || category !== 'freshwater') return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < plantData.length; i++) {
      const p = plantData[i];
      _dummy.position.set(p.x, -1.05 + p.h / 2, p.z);
      _dummy.rotation.set(
        Math.sin(t * 1.4 + p.phase) * 0.08,
        p.phase,
        p.tilt + Math.cos(t * 1.2 + p.phase) * 0.1
      );
      _dummy.scale.set(1, p.h, 1);
      _dummy.updateMatrix();
      plantRef.current.setMatrixAt(i, _dummy.matrix);
    }
    plantRef.current.instanceMatrix.needsUpdate = true;
  });

  if (category === 'freshwater') {
    const primaryPlant = plantItems[0];
    return (
      <group>
        {/* Sculpted river boulders */}
        {[
          { pos: [-1.4, -0.92, -0.25] as [number, number, number], s: [0.85, 0.52, 0.65] as [number, number, number] },
          { pos: [1.35, -0.94, -0.2] as [number, number, number], s: [0.78, 0.46, 0.6] as [number, number, number] },
          { pos: [-0.25, -1.02, -0.5] as [number, number, number], s: [0.55, 0.34, 0.48] as [number, number, number] },
        ].map((r, i) => (
          <mesh key={i} position={r.pos} scale={r.s} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.7, 1]} />
            <meshStandardMaterial map={rockTex} roughness={0.85} metalness={0.04} />
          </mesh>
        ))}

        {/* Driftwood hardscape arch */}
        <mesh
          position={[-0.35, -0.42, -0.2]}
          rotation={[0.2, 0.35, -0.52]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect({
              id: 'hardscape-driftwood',
              name: 'Spiderwood Driftwood Arch',
              type: 'rock',
              subtitle: 'Nature Aquascape Hardscape',
              details: 'Seasoned rootwood supporting epiphytic Java Fern and Anubias moss.',
              metricLabel: 'pH Effect',
              metricValue: 'Mild tannin buffer',
            });
          }}
        >
          <cylinderGeometry args={[0.08, 0.16, 2.5, 10]} />
          <meshStandardMaterial color="#4a3122" roughness={0.92} />
        </mesh>

        {/* Swaying lush aquatic stem plants */}
        <instancedMesh
          ref={plantRef}
          args={[undefined, undefined, plantData.length]}
          frustumCulled={false}
          onClick={(e) => {
            e.stopPropagation();
            onSelect({
              id: 'plant-stem-forest',
              name: primaryPlant ? primaryPlant.common_name : 'Rotala & Vallisneria Stem Grove',
              type: 'plant',
              subtitle: primaryPlant ? primaryPlant.scientific_name : 'CO₂-Injected Freshwater Flora',
              details: primaryPlant
                ? `${primaryPlant.health_observations || primaryPlant.care_notes} (${primaryPlant.quantity} cluster(s) logged)`
                : 'Absorbs nitrates and oxygenates the water column during photoperiod.',
              metricLabel: 'Target NO₃',
              metricValue: '10–25 ppm',
            });
          }}
        >
          <coneGeometry args={[0.11, 1, 5]} />
          <meshStandardMaterial color={plantColor} roughness={0.58} />
        </instancedMesh>
      </group>
    );
  }

  const coral0 = coralItems[0];
  const coral1 = coralItems[1];

  return (
    <group>
      {/* Live rock reef structure & arches */}
      {[
        { pos: [-1.45, -0.78, -0.25] as [number, number, number], s: [1.1, 0.72, 0.78] as [number, number, number] },
        { pos: [1.35, -0.74, -0.22] as [number, number, number], s: [1.2, 0.82, 0.82] as [number, number, number] },
        { pos: [0.0, -0.88, -0.45] as [number, number, number], s: [0.95, 0.55, 0.7] as [number, number, number] },
        { pos: [-0.6, -0.35, -0.32] as [number, number, number], s: [0.65, 0.45, 0.55] as [number, number, number] },
        { pos: [0.75, -0.3, -0.28] as [number, number, number], s: [0.72, 0.52, 0.58] as [number, number, number] },
      ].map((rock, idx) => (
        <mesh
          key={idx}
          position={rock.pos}
          scale={rock.s}
          castShadow
          receiveShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect({
              id: `live-rock-${idx}`,
              name: 'Coralline Live Rock Arch',
              type: 'rock',
              subtitle: 'Biological Filtration Matrix',
              details: 'Porous aragonite rock colonized by nitrifying bacteria and purple coralline algae.',
              metricLabel: 'Surface Biofilm',
              metricValue: 'Mature nitrification',
            });
          }}
        >
          <dodecahedronGeometry args={[0.78, 1]} />
          <meshStandardMaterial map={rockTex} roughness={0.88} metalness={0.05} />
        </mesh>
      ))}

      {/* Reef corals (richer colonies in reef mode, or whenever corals are logged) */}
      {(category === 'reef' || coralItems.length > 0) && (
        <>
          <BranchingCoralCluster
            id="coral-acropora"
            name={coral1 ? coral1.common_name : 'Purple Staghorn Acropora'}
            subtitle={coral1 ? coral1.scientific_name : 'Acropora cervicornis (SPS)'}
            details={
              coral1
                ? `${coral1.health_observations || coral1.care_notes} · Qty: ${coral1.quantity}`
                : 'High-light stony coral colony showing active white growth tips. Sensitive to alkalinity swings.'
            }
            position={[0.78, -0.02, -0.22]}
            color="#8b4fa8"
            tipColor={conditionState?.alkalinityStress === 'low' ? '#9ca3af' : '#75E6DA'}
            scale={1.08}
            tipGlowIntensity={coralTipGlow}
            selectedId={selectedId}
            onSelect={onSelect}
          />
          <BranchingCoralCluster
            id="coral-hammer"
            name={coral0 ? coral0.common_name : 'Emerald Hammer Coral'}
            subtitle={coral0 ? coral0.scientific_name : 'Fimbriaphyllia ancora (LPS)'}
            details={
              coral0
                ? `${coral0.health_observations || coral0.care_notes} · Qty: ${coral0.quantity}`
                : 'Flowing fleshy LPS polyps near mid-left reef shelf. Hosts clownfish nearby.'
            }
            position={[-1.25, -0.32, 0.08]}
            color="#0d7a7d"
            tipColor="#27D6C5"
            scale={0.95}
            tipGlowIntensity={coralTipGlow}
            selectedId={selectedId}
            onSelect={onSelect}
          />
          <BranchingCoralCluster
            id="coral-sun"
            name="Sunset Montipora & Zoanthids"
            subtitle="Montipora digitata (SPS)"
            details="Warm coral-orange branching colony thriving in moderate turbulent flow."
            position={[-0.2, -0.48, -0.18]}
            color="#d96557"
            tipColor="#FF927E"
            scale={0.82}
            tipGlowIntensity={coralTipGlow}
            selectedId={selectedId}
            onSelect={onSelect}
          />
          <BranchingCoralCluster
            id="coral-teal"
            name="Turquoise Torch Colony"
            subtitle="Euphyllia glabrescens (LPS)"
            details="Swaying luminous polyps positioned on the right lower pinnacle."
            position={[1.75, -0.45, 0.15]}
            color="#087F8C"
            tipColor="#75E6DA"
            scale={0.85}
            tipGlowIntensity={coralTipGlow}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        </>
      )}
    </group>
  );
}

export function AquariumEquipmentProps({
  lightMode,
  onSelect,
  equipmentItems,
}: {
  lightMode: 'daylight' | 'actinic' | 'moonlight';
  onSelect: (obj: Selected3DObject) => void;
  equipmentItems?: EquipmentItem[];
}) {
  const ledColor =
    lightMode === 'actinic' ? '#27D6C5' : lightMode === 'moonlight' ? '#3b82f6' : '#e6fbff';

  const lightEq = equipmentItems?.find((e) => e.category === 'lighting');
  const flowEq = equipmentItems?.find((e) => e.category === 'pump' || e.category === 'filter');
  const skimmerOrDoserEq = equipmentItems?.find(
    (e) => e.category === 'protein_skimmer' || e.category === 'dosing_pump'
  );
  const heaterEq = equipmentItems?.find((e) => e.category === 'heater');

  return (
    <group>
      {/* Overhead Suspended LED Light Fixture */}
      <group
        position={[0, 1.88, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect({
            id: lightEq?.id ?? 'eq-led-array',
            name: lightEq ? lightEq.name : 'ReefLED Pro 160S Array',
            type: 'equipment',
            subtitle: lightEq ? `${lightEq.brand} · ${lightEq.model_number}` : 'Programmable Aquarium Spectrum LED',
            details: lightEq
              ? `${lightEq.notes || 'Lighting fixture active'} · Status: ${lightEq.status.replace('_', ' ')}`
              : '185 W overhead array running 10-hour photoperiod with actinic ramp.',
            metricLabel: lightEq?.wattage ? 'Power / Mode' : 'Spectrum Mode',
            metricValue: lightEq?.wattage
              ? `${lightEq.wattage} W · ${lightMode}`
              : lightMode.charAt(0).toUpperCase() + lightMode.slice(1),
          });
        }}
      >
        <mesh>
          <boxGeometry args={[3.4, 0.11, 0.42]} />
          <meshStandardMaterial color="#0f2536" roughness={0.3} metalness={0.82} />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <boxGeometry args={[3.15, 0.025, 0.28]} />
          <meshStandardMaterial
            color={ledColor}
            emissive={ledColor}
            emissiveIntensity={lightMode === 'moonlight' ? 0.9 : 1.8}
            roughness={0.2}
          />
        </mesh>
        {/* Suspension rods */}
        <mesh position={[-1.4, 0.45, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.9, 6]} />
          <meshStandardMaterial color="#8ba7b8" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[1.4, 0.45, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.9, 6]} />
          <meshStandardMaterial color="#8ba7b8" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>

      {/* Left Wave Maker / Filtration Flow Unit */}
      <group
        position={[-2.62, 0.52, -0.15]}
        rotation={[0, 0, -Math.PI / 2]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect({
            id: flowEq?.id ?? 'eq-wavemaker',
            name: flowEq ? flowEq.name : 'Gyre Circulation Wave Maker',
            type: 'equipment',
            subtitle: flowEq ? `${flowEq.brand} · ${flowEq.category.replace('_', ' ')}` : 'Variable Pulse Flow Pump',
            details: flowEq
              ? `${flowEq.notes || 'Filtration & flow hardware'} · Status: ${flowEq.status.replace('_', ' ')}`
              : 'Generates turbulent laminar flow across crests to prevent detritus settling.',
            metricLabel: flowEq?.wattage ? 'Power Draw' : 'Flow Rate',
            metricValue: flowEq?.wattage ? `${flowEq.wattage} W` : '8,500 L/hr',
          });
        }}
      >
        <mesh>
          <cylinderGeometry args={[0.16, 0.19, 0.34, 14]} />
          <meshStandardMaterial color="#122736" roughness={0.45} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <torusGeometry args={[0.14, 0.02, 8, 18]} />
          <meshStandardMaterial
            color={flowEq?.status === 'needs_service' ? '#f59e0b' : '#27D6C5'}
            roughness={0.35}
            metalness={0.3}
          />
        </mesh>
      </group>

      {/* Optional Skimmer / Doser Hardware Indicator */}
      {skimmerOrDoserEq && (
        <group
          position={[2.56, 0.35, -0.82]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect({
              id: skimmerOrDoserEq.id,
              name: skimmerOrDoserEq.name,
              type: 'equipment',
              subtitle: `${skimmerOrDoserEq.brand} · ${skimmerOrDoserEq.category.replace('_', ' ')}`,
              details: `${skimmerOrDoserEq.notes || 'Nutrient/chemistry hardware'} · Status: ${skimmerOrDoserEq.status.replace('_', ' ')}`,
              metricLabel: 'Hardware Status',
              metricValue: skimmerOrDoserEq.status.replace('_', ' '),
            });
          }}
        >
          <mesh>
            <cylinderGeometry args={[0.11, 0.13, 0.72, 12]} />
            <meshStandardMaterial color="#0f2536" roughness={0.35} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.14, 0.11, 0.12, 12]} />
            <meshStandardMaterial
              color={skimmerOrDoserEq.status === 'needs_service' ? '#f59e0b' : '#27D6C5'}
              emissive={skimmerOrDoserEq.status === 'needs_service' ? '#f59e0b' : '#27D6C5'}
              emissiveIntensity={0.35}
              roughness={0.25}
            />
          </mesh>
        </group>
      )}

      {/* Optional Heater Rod Indicator */}
      {heaterEq && (
        <group
          position={[-2.58, -0.35, -0.88]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect({
              id: heaterEq.id,
              name: heaterEq.name,
              type: 'equipment',
              subtitle: `${heaterEq.brand} · Heater`,
              details: `${heaterEq.notes || 'Thermal regulation'} · Status: ${heaterEq.status.replace('_', ' ')}`,
              metricLabel: 'Rating',
              metricValue: heaterEq.wattage ? `${heaterEq.wattage} W` : 'Active',
            });
          }}
        >
          <mesh>
            <cylinderGeometry args={[0.05, 0.05, 0.9, 10]} />
            <meshStandardMaterial color="#182a38" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color="#FF927E" emissive="#FF927E" emissiveIntensity={0.65} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function RisingBubbles({
  count = 75,
  oxygenationLevel = 0.85,
}: {
  count?: number;
  oxygenationLevel?: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const speedScale = 0.7 + oxygenationLevel * 0.6;
  const seeds = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      x: -2.25 + ((i * 43) % 450) / 100,
      yOffset: ((i * 29) % 240) / 100,
      z: -0.95 + ((i * 71) % 190) / 100,
      speed: (0.35 + (i % 7) * 0.08) * speedScale,
      size: 0.018 + (i % 5) * 0.008,
      wobble: i * 0.7,
    }));
  }, [count, speedScale]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const y = -1.1 + ((s.yOffset + t * s.speed) % 2.45);
      const x = s.x + Math.sin(t * 2.2 + s.wobble) * 0.06;
      const z = s.z + Math.cos(t * 1.8 + s.wobble) * 0.04;
      _dummy.position.set(x, y, z);
      _dummy.scale.setScalar(s.size);
      _dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, _dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshPhysicalMaterial
        color="#c6f7f2"
        roughness={0.08}
        metalness={0.1}
        transparent
        opacity={0.55}
        clearcoat={1}
      />
    </instancedMesh>
  );
}

export function UnderwaterParticles({ count = 110 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = -2.6 + ((i * 67) % 520) / 100;
      arr[i * 3 + 1] = -1.0 + ((i * 41) % 240) / 100;
      arr[i * 3 + 2] = -1.1 + ((i * 89) % 220) / 100;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.08) * 0.06;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#75E6DA" size={0.032} transparent opacity={0.48} sizeAttenuation />
    </points>
  );
}
