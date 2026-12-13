import { CompatibilityComparison, SpeciesReference } from '../types/aquatrack';

export const SPECIES_DATABASE: SpeciesReference[] = [
  {
    id: 'sp-ocellaris',
    common_name: 'Ocellaris Clownfish',
    scientific_name: 'Amphiprion ocellaris',
    livestock_type: 'fish',
    water_type: 'reef',
    temp_min_c: 24,
    temp_max_c: 27,
    ph_min: 8.0,
    ph_max: 8.4,
    salinity_min_sg: 1.023,
    salinity_max_sg: 1.026,
    min_tank_liters: 75,
    temperament: 'peaceful',
    reef_safe: 'yes',
    habitat_zone: 'mid',
    known_conflicts: ['maroon clownfish', 'lionfish', 'groupers'],
    diet: 'Omnivore (mysis shrimp, marine pellets)',
    source: 'FishBase & Marine Aquarium Reference Guide',
  },
  {
    id: 'sp-regal-tang',
    common_name: 'Blue Regal Tang',
    scientific_name: 'Paracanthurus hepatus',
    livestock_type: 'fish',
    water_type: 'reef',
    temp_min_c: 24,
    temp_max_c: 26.5,
    ph_min: 8.1,
    ph_max: 8.4,
    salinity_min_sg: 1.024,
    salinity_max_sg: 1.026,
    min_tank_liters: 450,
    temperament: 'semi-aggressive',
    reef_safe: 'yes',
    habitat_zone: 'mid',
    known_conflicts: ['other Paracanthurus tangs', 'powder blue tang'],
    diet: 'Herbivore (nori seaweed, spirulina, marine flakes)',
    source: 'FishBase & Reef Husbandry Compendium',
  },
  {
    id: 'sp-yellow-tang',
    common_name: 'Yellow Tang',
    scientific_name: 'Zebrasoma flavescens',
    livestock_type: 'fish',
    water_type: 'saltwater',
    temp_min_c: 24,
    temp_max_c: 26.5,
    ph_min: 8.1,
    ph_max: 8.4,
    salinity_min_sg: 1.022,
    salinity_max_sg: 1.026,
    min_tank_liters: 380,
    temperament: 'semi-aggressive',
    reef_safe: 'yes',
    habitat_zone: 'mid',
    known_conflicts: ['purple tang', 'sailfin tang', 'other Zebrasoma'],
    diet: 'Herbivore (marine algae, nori sheets)',
    source: 'FishBase & Captive-Bred Marine Registry',
  },
  {
    id: 'sp-flame-angel',
    common_name: 'Flame Angelfish',
    scientific_name: 'Centropyge loricula',
    livestock_type: 'fish',
    water_type: 'saltwater',
    temp_min_c: 23.5,
    temp_max_c: 26.5,
    ph_min: 8.0,
    ph_max: 8.4,
    salinity_min_sg: 1.022,
    salinity_max_sg: 1.026,
    min_tank_liters: 260,
    temperament: 'semi-aggressive',
    reef_safe: 'caution',
    habitat_zone: 'reef_rock',
    known_conflicts: ['other dwarf angelfish', 'lps corals', 'tridacna clams'],
    diet: 'Omnivore (spirulina, sponge formulas, mysis)',
    source: 'Reeflex Marine Species Index',
  },
  {
    id: 'sp-royal-gramma',
    common_name: 'Royal Gramma',
    scientific_name: 'Gramma loreto',
    livestock_type: 'fish',
    water_type: 'reef',
    temp_min_c: 24,
    temp_max_c: 26.5,
    ph_min: 8.1,
    ph_max: 8.4,
    salinity_min_sg: 1.023,
    salinity_max_sg: 1.026,
    min_tank_liters: 110,
    temperament: 'peaceful',
    reef_safe: 'yes',
    habitat_zone: 'reef_rock',
    known_conflicts: ['dottybacks', 'other basslets'],
    diet: 'Carnivore (mysis, brine shrimp, micro-pellets)',
    source: 'FishBase & Reeflex',
  },
  {
    id: 'sp-hammer-coral',
    common_name: 'Hammer Coral (LPS)',
    scientific_name: 'Fimbriaphyllia ancora',
    livestock_type: 'coral',
    water_type: 'reef',
    temp_min_c: 24.5,
    temp_max_c: 26.0,
    ph_min: 8.1,
    ph_max: 8.4,
    salinity_min_sg: 1.025,
    salinity_max_sg: 1.026,
    min_tank_liters: 110,
    temperament: 'territorial',
    reef_safe: 'yes',
    habitat_zone: 'reef_rock',
    known_conflicts: ['flame angelfish', 'butterflyfish', 'nearby non-euphyllia corals'],
    diet: 'Photosynthetic + fine reef plankton',
    source: 'Corals of the World (Veron)',
  },
  {
    id: 'sp-acropora',
    common_name: 'Staghorn Acropora (SPS)',
    scientific_name: 'Acropora cervicornis',
    livestock_type: 'coral',
    water_type: 'reef',
    temp_min_c: 24.5,
    temp_max_c: 26.0,
    ph_min: 8.1,
    ph_max: 8.4,
    salinity_min_sg: 1.025,
    salinity_max_sg: 1.026,
    min_tank_liters: 180,
    temperament: 'peaceful',
    reef_safe: 'yes',
    habitat_zone: 'reef_rock',
    known_conflicts: ['flame angelfish', 'butterflyfish', 'filefish'],
    diet: 'Photosynthetic + amino acids & dissolved nutrients',
    source: 'Corals of the World & Reef Chemistry Reference',
  },
  {
    id: 'sp-cardinal-tetra',
    common_name: 'Cardinal Tetra',
    scientific_name: 'Paracheirodon axelrodi',
    livestock_type: 'fish',
    water_type: 'freshwater',
    temp_min_c: 23,
    temp_max_c: 27,
    ph_min: 5.8,
    ph_max: 7.2,
    salinity_min_sg: null,
    salinity_max_sg: null,
    min_tank_liters: 75,
    temperament: 'peaceful',
    reef_safe: 'n/a',
    habitat_zone: 'mid',
    known_conflicts: ['angelfish (large)', 'oscar cichlid', 'betta splendens (aggressive)'],
    diet: 'Omnivore (micro-granules, daphnia, baby brine)',
    source: 'SeriouslyFish & FishBase',
  },
  {
    id: 'sp-amano-shrimp',
    common_name: 'Amano Algae Shrimp',
    scientific_name: 'Caridina multidentata',
    livestock_type: 'invertebrate',
    water_type: 'freshwater',
    temp_min_c: 20,
    temp_max_c: 26,
    ph_min: 6.5,
    ph_max: 7.6,
    salinity_min_sg: null,
    salinity_max_sg: null,
    min_tank_liters: 40,
    temperament: 'peaceful',
    reef_safe: 'n/a',
    habitat_zone: 'substrate',
    known_conflicts: ['oscar cichlid', 'pea puffer', 'large loaches'],
    diet: 'Detritivore & algae grazer',
    source: 'SeriouslyFish Aquatic Invertebrates Index',
  },
  {
    id: 'sp-betta',
    common_name: 'Siamese Fighting Fish',
    scientific_name: 'Betta splendens',
    livestock_type: 'fish',
    water_type: 'freshwater',
    temp_min_c: 25,
    temp_max_c: 28,
    ph_min: 6.5,
    ph_max: 7.5,
    salinity_min_sg: null,
    salinity_max_sg: null,
    min_tank_liters: 20,
    temperament: 'territorial',
    reef_safe: 'n/a',
    habitat_zone: 'top',
    known_conflicts: ['other male bettas', 'tiger barbs', 'fin-nipping tetras', 'guppies'],
    diet: 'Carnivore (insect-based betta pellets, bloodworms)',
    source: 'FishBase & IBC Husbandry Standards',
  },
  {
    id: 'sp-corydoras',
    common_name: 'Panda Corydoras',
    scientific_name: 'Corydoras panda',
    livestock_type: 'fish',
    water_type: 'freshwater',
    temp_min_c: 21,
    temp_max_c: 25,
    ph_min: 6.2,
    ph_max: 7.4,
    salinity_min_sg: null,
    salinity_max_sg: null,
    min_tank_liters: 75,
    temperament: 'peaceful',
    reef_safe: 'n/a',
    habitat_zone: 'bottom',
    known_conflicts: ['oscar cichlid', 'aggressive African cichlids'],
    diet: 'Omnivore (sinking wafers, bloodworms)',
    source: 'PlanetCatfish & SeriouslyFish',
  },
  {
    id: 'sp-cleaner-shrimp',
    common_name: 'Scarlet Skunk Cleaner Shrimp',
    scientific_name: 'Lysmata amboinensis',
    livestock_type: 'invertebrate',
    water_type: 'reef',
    temp_min_c: 24,
    temp_max_c: 26.5,
    ph_min: 8.1,
    ph_max: 8.4,
    salinity_min_sg: 1.024,
    salinity_max_sg: 1.026,
    min_tank_liters: 75,
    temperament: 'peaceful',
    reef_safe: 'yes',
    habitat_zone: 'reef_rock',
    known_conflicts: ['hawkfish', 'lionfish', 'triggerfish', 'large wrasses'],
    diet: 'Omnivore & parasite cleaner',
    source: 'Reeflex & Marine Invertebrates Manual',
  },
];

export function evaluateSpeciesCompatibility(a: SpeciesReference, b: SpeciesReference): CompatibilityComparison {
  const reasons: CompatibilityComparison['reasons'] = [];
  let hasConflict = false;
  let hasWarning = false;

  // 1. Water Type / Salinity Compatibility
  const aIsMarine = a.water_type === 'saltwater' || a.water_type === 'reef';
  const bIsMarine = b.water_type === 'saltwater' || b.water_type === 'reef';

  if (aIsMarine !== bIsMarine) {
    hasConflict = true;
    reasons.push({
      factor: 'Salinity & Water Environment',
      status: 'conflict',
      detail: `${a.common_name} requires ${a.water_type} conditions while ${b.common_name} requires ${b.water_type} water. Freshwater and marine species cannot share a tank.`,
    });
  } else if (aIsMarine && bIsMarine && a.salinity_min_sg && a.salinity_max_sg && b.salinity_min_sg && b.salinity_max_sg) {
    const overlapMin = Math.max(a.salinity_min_sg, b.salinity_min_sg);
    const overlapMax = Math.min(a.salinity_max_sg, b.salinity_max_sg);
    if (overlapMin <= overlapMax) {
      reasons.push({
        factor: 'Salinity Range',
        status: 'pass',
        detail: `Compatible specific gravity overlap: ${overlapMin.toFixed(3)}–${overlapMax.toFixed(3)} SG.`,
      });
    } else {
      hasConflict = true;
      reasons.push({
        factor: 'Salinity Range',
        status: 'conflict',
        detail: `No salinity overlap (${a.salinity_min_sg}–${a.salinity_max_sg} SG vs ${b.salinity_min_sg}–${b.salinity_max_sg} SG).`,
      });
    }
  } else {
    reasons.push({
      factor: 'Water Environment',
      status: 'pass',
      detail: `Both species inhabit freshwater environments.`,
    });
  }

  // 2. Temperature overlap
  const tempMin = Math.max(a.temp_min_c, b.temp_min_c);
  const tempMax = Math.min(a.temp_max_c, b.temp_max_c);
  if (tempMin > tempMax) {
    hasConflict = true;
    reasons.push({
      factor: 'Temperature Band',
      status: 'conflict',
      detail: `Temperature ranges do not overlap (${a.temp_min_c}–${a.temp_max_c}°C vs ${b.temp_min_c}–${b.temp_max_c}°C).`,
    });
  } else if (tempMax - tempMin < 1.0) {
    hasWarning = true;
    reasons.push({
      factor: 'Temperature Band',
      status: 'warning',
      detail: `Narrow thermal overlap (${tempMin.toFixed(1)}–${tempMax.toFixed(1)}°C). Requires tight heater controller stability.`,
    });
  } else {
    reasons.push({
      factor: 'Temperature Band',
      status: 'pass',
      detail: `Shared comfortable thermal zone: ${tempMin.toFixed(1)}–${tempMax.toFixed(1)}°C.`,
    });
  }

  // 3. pH compatibility
  const phMin = Math.max(a.ph_min, b.ph_min);
  const phMax = Math.min(a.ph_max, b.ph_max);
  if (phMin > phMax) {
    hasConflict = true;
    reasons.push({
      factor: 'pH Chemistry',
      status: 'conflict',
      detail: `Incompatible pH windows (${a.ph_min}–${a.ph_max} vs ${b.ph_min}–${b.ph_max}).`,
    });
  } else {
    reasons.push({
      factor: 'pH Chemistry',
      status: 'pass',
      detail: `Compatible pH window: ${phMin.toFixed(1)}–${phMax.toFixed(1)}.`,
    });
  }

  // 4. Reef / Coral safety check
  if (
    (a.livestock_type === 'coral' && b.reef_safe !== 'yes') ||
    (b.livestock_type === 'coral' && a.reef_safe !== 'yes')
  ) {
    const fish = a.livestock_type === 'coral' ? b : a;
    if (fish.reef_safe === 'no') {
      hasConflict = true;
      reasons.push({
        factor: 'Reef & Coral Safety',
        status: 'conflict',
        detail: `${fish.common_name} is not reef-safe and is known to nip or consume coral tissue.`,
      });
    } else if (fish.reef_safe === 'caution') {
      hasWarning = true;
      reasons.push({
        factor: 'Reef & Coral Safety',
        status: 'warning',
        detail: `${fish.common_name} is Reef Safe with Caution — may nip fleshy LPS or SPS polyps if underfed.`,
      });
    }
  }

  // 5. Known conflict keyword check & aggression
  const aName = a.common_name.toLowerCase();
  const bName = b.common_name.toLowerCase();
  const aSci = a.scientific_name.toLowerCase();
  const bSci = b.scientific_name.toLowerCase();

  const directConflict =
    a.known_conflicts.some((c) => bName.includes(c.toLowerCase()) || bSci.includes(c.toLowerCase())) ||
    b.known_conflicts.some((c) => aName.includes(c.toLowerCase()) || aSci.includes(c.toLowerCase()));

  if (directConflict) {
    hasConflict = true;
    reasons.push({
      factor: 'Documented Species Conflict',
      status: 'conflict',
      detail: `Known behavioral or predatory conflict recorded between ${a.common_name} and ${b.common_name}.`,
    });
  } else if (
    (a.temperament === 'aggressive' || b.temperament === 'aggressive') ||
    (a.temperament === 'territorial' && b.temperament === 'territorial' && a.habitat_zone === b.habitat_zone)
  ) {
    hasWarning = true;
    reasons.push({
      factor: 'Temperament & Habitat Overlap',
      status: 'warning',
      detail: `Both inhabit the ${a.habitat_zone.replace('_', ' ')} zone with elevated territorial behavior. Provide ample line-of-sight breaks.`,
    });
  } else {
    reasons.push({
      factor: 'Temperament & Habitat',
      status: 'pass',
      detail: `${a.temperament} (${a.habitat_zone.replace('_', ' ')}) and ${b.temperament} (${b.habitat_zone.replace('_', ' ')}) coexist well in tanks ≥ ${Math.max(a.min_tank_liters, b.min_tank_liters)} L.`,
    });
  }

  const verdict = hasConflict || hasWarning ? 'potential_conflict' : 'compatible';
  return {
    verdict,
    speciesA: a,
    speciesB: b,
    reasons,
    sources: Array.from(new Set([a.source, b.source])),
  };
}
