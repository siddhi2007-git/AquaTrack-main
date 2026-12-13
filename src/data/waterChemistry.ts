import { AquariumCategory, ParameterRange, WaterParameterKey, WaterTestRecord } from '../types/aquatrack';

export const PARAMETER_RANGES_BY_CATEGORY: Record<AquariumCategory, Record<WaterParameterKey, ParameterRange>> = {
  freshwater: {
    ph: {
      key: 'ph',
      label: 'pH',
      unit: 'pH',
      min: 6.5,
      max: 7.6,
      criticalMin: 6.0,
      criticalMax: 8.2,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Acidity/alkalinity balance for planted tropical freshwater ecosystems.',
    },
    temperature: {
      key: 'temperature',
      label: 'Temperature',
      unit: '°C',
      min: 22.0,
      max: 27.0,
      criticalMin: 19.0,
      criticalMax: 30.0,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Thermal stability for tropical freshwater fish and aquatic flora.',
    },
    ammonia: {
      key: 'ammonia',
      label: 'Ammonia (NH₃)',
      unit: 'ppm',
      min: 0,
      max: 0.02,
      criticalMax: 0.25,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Highly toxic nitrogen waste; must remain near zero in cycled tanks.',
    },
    nitrite: {
      key: 'nitrite',
      label: 'Nitrite (NO₂⁻)',
      unit: 'ppm',
      min: 0,
      max: 0.02,
      criticalMax: 0.25,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Intermediate nitrogen cycle compound toxic to gill respiration.',
    },
    nitrate: {
      key: 'nitrate',
      label: 'Nitrate (NO₃⁻)',
      unit: 'ppm',
      min: 5,
      max: 30,
      criticalMax: 50,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'End product of nitrification; planted tanks benefit from modest 5–25 ppm.',
    },
    salinity: {
      key: 'salinity',
      label: 'Salinity',
      unit: 'SG',
      min: 1.0,
      max: 1.002,
      applicableCategories: ['saltwater', 'reef'],
      description: 'Not required for standard freshwater tanks.',
    },
    alkalinity: {
      key: 'alkalinity',
      label: 'Carbonate Hardness (KH)',
      unit: 'dKH',
      min: 2.0,
      max: 6.0,
      criticalMin: 1.0,
      criticalMax: 10.0,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Buffers pH swings, especially important when injecting CO₂.',
    },
    calcium: {
      key: 'calcium',
      label: 'Calcium (Ca)',
      unit: 'ppm',
      min: 20,
      max: 80,
      applicableCategories: ['reef'],
      description: 'Primarily tracked in marine reef systems.',
    },
    magnesium: {
      key: 'magnesium',
      label: 'Magnesium (Mg)',
      unit: 'ppm',
      min: 5,
      max: 30,
      applicableCategories: ['reef'],
      description: 'Primarily tracked in marine reef systems.',
    },
    phosphate: {
      key: 'phosphate',
      label: 'Phosphate (PO₄³⁻)',
      unit: 'ppm',
      min: 0.1,
      max: 1.2,
      criticalMax: 2.5,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Macronutrient for aquatic plants; excess promotes nuisance algae.',
    },
  },
  saltwater: {
    ph: {
      key: 'ph',
      label: 'pH',
      unit: 'pH',
      min: 8.0,
      max: 8.4,
      criticalMin: 7.7,
      criticalMax: 8.6,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Marine fish thrive in stable alkaline seawater between 8.0 and 8.4.',
    },
    temperature: {
      key: 'temperature',
      label: 'Temperature',
      unit: '°C',
      min: 24.0,
      max: 26.5,
      criticalMin: 21.5,
      criticalMax: 28.5,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Tropical marine fish thermal band.',
    },
    ammonia: {
      key: 'ammonia',
      label: 'Ammonia (NH₃)',
      unit: 'ppm',
      min: 0,
      max: 0.02,
      criticalMax: 0.1,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Higher marine pH increases free ammonia toxicity; keep at 0 ppm.',
    },
    nitrite: {
      key: 'nitrite',
      label: 'Nitrite (NO₂⁻)',
      unit: 'ppm',
      min: 0,
      max: 0.02,
      criticalMax: 0.2,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Should remain undetectable in cycled marine biofilters.',
    },
    nitrate: {
      key: 'nitrate',
      label: 'Nitrate (NO₃⁻)',
      unit: 'ppm',
      min: 0,
      max: 25,
      criticalMax: 45,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Marine fish tolerate moderate nitrate, though <20 ppm keeps algae down.',
    },
    salinity: {
      key: 'salinity',
      label: 'Salinity',
      unit: 'SG',
      min: 1.021,
      max: 1.025,
      criticalMin: 1.018,
      criticalMax: 1.028,
      applicableCategories: ['saltwater', 'reef'],
      description: 'Specific gravity target for fish-only-with-live-rock (FOWLR) systems.',
    },
    alkalinity: {
      key: 'alkalinity',
      label: 'Alkalinity',
      unit: 'dKH',
      min: 7.5,
      max: 11.0,
      criticalMin: 6.5,
      criticalMax: 12.5,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Maintains marine pH stability.',
    },
    calcium: {
      key: 'calcium',
      label: 'Calcium (Ca)',
      unit: 'ppm',
      min: 360,
      max: 440,
      applicableCategories: ['reef'],
      description: 'Optional in FOWLR tanks; supports coralline algae on live rock.',
    },
    magnesium: {
      key: 'magnesium',
      label: 'Magnesium (Mg)',
      unit: 'ppm',
      min: 1200,
      max: 1380,
      applicableCategories: ['reef'],
      description: 'Optional in FOWLR tanks; stabilizes carbonate chemistry.',
    },
    phosphate: {
      key: 'phosphate',
      label: 'Phosphate (PO₄³⁻)',
      unit: 'ppm',
      min: 0,
      max: 0.25,
      criticalMax: 0.6,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Controls hair algae and cyanobacteria outbreaks on live rock.',
    },
  },
  reef: {
    ph: {
      key: 'ph',
      label: 'pH',
      unit: 'pH',
      min: 8.1,
      max: 8.4,
      criticalMin: 7.8,
      criticalMax: 8.55,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Essential for stony coral calcification rates.',
    },
    temperature: {
      key: 'temperature',
      label: 'Temperature',
      unit: '°C',
      min: 24.5,
      max: 26.2,
      criticalMin: 23.0,
      criticalMax: 27.5,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Tight thermal stability prevents coral bleaching stress.',
    },
    ammonia: {
      key: 'ammonia',
      label: 'Ammonia (NH₃)',
      unit: 'ppm',
      min: 0,
      max: 0.01,
      criticalMax: 0.05,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Must remain strictly undetectable for sensitive reef invertebrates.',
    },
    nitrite: {
      key: 'nitrite',
      label: 'Nitrite (NO₂⁻)',
      unit: 'ppm',
      min: 0,
      max: 0.01,
      criticalMax: 0.05,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Must remain strictly undetectable in mature reef systems.',
    },
    nitrate: {
      key: 'nitrate',
      label: 'Nitrate (NO₃⁻)',
      unit: 'ppm',
      min: 2,
      max: 15,
      criticalMax: 25,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Low measurable nitrate nourishes zooxanthellae while avoiding dinoflagellates.',
    },
    salinity: {
      key: 'salinity',
      label: 'Salinity',
      unit: 'SG',
      min: 1.025,
      max: 1.026,
      criticalMin: 1.023,
      criticalMax: 1.028,
      applicableCategories: ['saltwater', 'reef'],
      description: 'Natural seawater reef salinity (35 ppt / 1.026 SG).',
    },
    alkalinity: {
      key: 'alkalinity',
      label: 'Alkalinity (dKH)',
      unit: 'dKH',
      min: 8.0,
      max: 9.5,
      criticalMin: 7.0,
      criticalMax: 11.0,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Most critical daily stability parameter for SPS & LPS corals.',
    },
    calcium: {
      key: 'calcium',
      label: 'Calcium (Ca)',
      unit: 'ppm',
      min: 400,
      max: 450,
      criticalMin: 360,
      criticalMax: 500,
      applicableCategories: ['reef'],
      description: 'Primary skeletal building block for stony corals and clams.',
    },
    magnesium: {
      key: 'magnesium',
      label: 'Magnesium (Mg)',
      unit: 'ppm',
      min: 1280,
      max: 1400,
      criticalMin: 1180,
      criticalMax: 1500,
      applicableCategories: ['reef'],
      description: 'Prevents abiotic precipitation of calcium carbonate.',
    },
    phosphate: {
      key: 'phosphate',
      label: 'Phosphate (PO₄³⁻)',
      unit: 'ppm',
      min: 0.02,
      max: 0.1,
      criticalMax: 0.25,
      applicableCategories: ['freshwater', 'saltwater', 'reef'],
      description: 'Ultra-low but non-zero phosphate supports coral coloration without inhibiting calcification.',
    },
  },
};

export function getPrimaryParametersForCategory(category: AquariumCategory): WaterParameterKey[] {
  if (category === 'freshwater') {
    return ['ph', 'temperature', 'ammonia', 'nitrite', 'nitrate', 'alkalinity', 'phosphate'];
  }
  if (category === 'saltwater') {
    return ['ph', 'temperature', 'salinity', 'ammonia', 'nitrite', 'nitrate', 'alkalinity', 'phosphate'];
  }
  return [
    'ph',
    'temperature',
    'salinity',
    'alkalinity',
    'calcium',
    'magnesium',
    'nitrate',
    'phosphate',
    'ammonia',
    'nitrite',
  ];
}

export type ParameterStatus = 'optimal' | 'warning' | 'critical' | 'missing';

export function normalizeTemperatureToC(value: number | null, unit: 'C' | 'F'): number | null {
  if (value === null || Number.isNaN(value)) return null;
  return unit === 'F' ? Number((((value - 32) * 5) / 9).toFixed(2)) : value;
}

export function normalizeSalinityToSG(value: number | null, unit: 'SG' | 'ppt'): number | null {
  if (value === null || Number.isNaN(value)) return null;
  if (unit === 'ppt') {
    return Number((1 + (value * 0.000754)).toFixed(4));
  }
  return value;
}

export function evaluateParameterStatus(
  key: WaterParameterKey,
  rawValue: number | null,
  category: AquariumCategory,
  record?: Pick<WaterTestRecord, 'temperature_unit' | 'salinity_unit'>
): ParameterStatus {
  if (rawValue === null || rawValue === undefined || Number.isNaN(rawValue)) {
    return 'missing';
  }
  const range = PARAMETER_RANGES_BY_CATEGORY[category][key];
  let val = rawValue;
  if (key === 'temperature' && record?.temperature_unit === 'F') {
    val = normalizeTemperatureToC(rawValue, 'F') ?? rawValue;
  }
  if (key === 'salinity' && record?.salinity_unit === 'ppt') {
    val = normalizeSalinityToSG(rawValue, 'ppt') ?? rawValue;
  }

  if (range.criticalMin !== undefined && val < range.criticalMin) return 'critical';
  if (range.criticalMax !== undefined && val > range.criticalMax) return 'critical';
  if (val < range.min || val > range.max) return 'warning';
  return 'optimal';
}

export function getAlertsForRecord(record: WaterTestRecord, category: AquariumCategory) {
  const keys = getPrimaryParametersForCategory(category);
  const alerts: {
    key: WaterParameterKey;
    label: string;
    value: number;
    unit: string;
    rangeText: string;
    severity: 'warning' | 'critical';
  }[] = [];

  for (const key of keys) {
    const val = record[key];
    const status = evaluateParameterStatus(key, val, category, record);
    if ((status === 'warning' || status === 'critical') && val !== null) {
      const range = PARAMETER_RANGES_BY_CATEGORY[category][key];
      alerts.push({
        key,
        label: range.label,
        value: val,
        unit: key === 'temperature' ? `°${record.temperature_unit}` : key === 'salinity' ? record.salinity_unit : range.unit,
        rangeText: `${range.min}–${range.max} ${range.unit}`,
        severity: status,
      });
    }
  }
  return alerts;
}
