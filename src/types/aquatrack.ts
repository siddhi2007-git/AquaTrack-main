export type AquariumCategory = 'freshwater' | 'saltwater' | 'reef';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  experience_level: 'beginner' | 'intermediate' | 'advanced' | 'reef_specialist';
  preferred_temp_unit: 'C' | 'F';
  preferred_volume_unit: 'L' | 'gal';
  monthly_budget: number;
  bio: string;
  date_joined: string;
}

export interface PassportPrivacySettings {
  is_public: boolean;
  show_water_history: boolean;
  show_livestock: boolean;
  show_maintenance: boolean;
  show_equipment: boolean;
  show_owner_name: boolean;
  show_location: boolean;
}

export interface Aquarium {
  id: string;
  name: string;
  category: AquariumCategory;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  volume_liters: number;
  setup_date: string;
  description: string;
  location: string;
  photo_url: string;
  passport_token?: string;
  passport_privacy?: PassportPrivacySettings;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export type WaterParameterKey =
  | 'ph'
  | 'temperature'
  | 'ammonia'
  | 'nitrite'
  | 'nitrate'
  | 'salinity'
  | 'alkalinity'
  | 'calcium'
  | 'magnesium'
  | 'phosphate';

export interface ParameterRange {
  key: WaterParameterKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  criticalMin?: number;
  criticalMax?: number;
  applicableCategories: AquariumCategory[];
  description: string;
}

export interface WaterTestRecord {
  id: string;
  aquarium_id: string;
  tested_at: string;
  ph: number | null;
  temperature: number | null;
  temperature_unit: 'C' | 'F';
  ammonia: number | null;
  nitrite: number | null;
  nitrate: number | null;
  salinity: number | null;
  salinity_unit: 'SG' | 'ppt';
  alkalinity: number | null;
  calcium: number | null;
  magnesium: number | null;
  phosphate: number | null;
  notes: string;
}

export type LivestockType = 'fish' | 'coral' | 'plant' | 'invertebrate';
export type QuarantineStatus = 'display' | 'quarantine' | 'acclimating' | 'hospital';

export interface LivestockItem {
  id: string;
  aquarium_id: string;
  livestock_type: LivestockType;
  common_name: string;
  scientific_name: string;
  quantity: number;
  date_introduced: string;
  feeding_schedule: string;
  care_level: 'easy' | 'moderate' | 'expert';
  care_notes: string;
  quarantine_status: QuarantineStatus;
  health_observations: string;
  photo_url?: string;
}

export interface SpeciesReference {
  id: string;
  common_name: string;
  scientific_name: string;
  livestock_type: LivestockType;
  water_type: AquariumCategory;
  temp_min_c: number;
  temp_max_c: number;
  ph_min: number;
  ph_max: number;
  salinity_min_sg: number | null;
  salinity_max_sg: number | null;
  min_tank_liters: number;
  temperament: 'peaceful' | 'semi-aggressive' | 'aggressive' | 'territorial';
  reef_safe: 'yes' | 'caution' | 'no' | 'n/a';
  habitat_zone: 'top' | 'mid' | 'bottom' | 'reef_rock' | 'substrate';
  known_conflicts: string[];
  diet: string;
  source: string;
}

export type CompatibilityVerdict = 'compatible' | 'potential_conflict' | 'insufficient_info';

export interface CompatibilityComparison {
  verdict: CompatibilityVerdict;
  speciesA: SpeciesReference;
  speciesB: SpeciesReference;
  reasons: {
    factor: string;
    status: 'pass' | 'warning' | 'conflict' | 'unknown';
    detail: string;
  }[];
  sources: string[];
}

export type MaintenanceCategory =
  | 'water_change'
  | 'filter_cleaning'
  | 'equipment_service'
  | 'glass_cleaning'
  | 'substrate_cleaning'
  | 'dosing_check'
  | 'custom';

export type RecurrencePattern = 'once' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface MaintenanceTask {
  id: string;
  aquarium_id: string;
  title: string;
  category: MaintenanceCategory;
  recurrence: RecurrencePattern;
  due_date: string;
  status: 'pending' | 'completed' | 'overdue';
  notes: string;
  last_completed_at: string | null;
}

export interface MaintenanceHistoryLog {
  id: string;
  task_id: string;
  aquarium_id: string;
  task_title: string;
  category: MaintenanceCategory;
  completed_at: string;
  notes: string;
}

export type EquipmentCategory =
  | 'filter'
  | 'heater'
  | 'lighting'
  | 'pump'
  | 'protein_skimmer'
  | 'test_kit'
  | 'dosing_pump'
  | 'other';

export interface EquipmentItem {
  id: string;
  aquarium_id: string;
  name: string;
  brand: string;
  model_number: string;
  category: EquipmentCategory;
  wattage: number | null;
  purchase_date: string;
  warranty_expiry: string | null;
  maintenance_interval_days: number;
  last_serviced_date: string | null;
  status: 'active' | 'needs_service' | 'backup' | 'retired';
  notes: string;
}

export type ExpenseCategory =
  | 'livestock'
  | 'equipment'
  | 'food'
  | 'maintenance'
  | 'electricity'
  | 'consumables';

export interface ExpenseRecord {
  id: string;
  aquarium_id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  expense_date: string;
  vendor: string;
  notes: string;
}

export interface JournalEntry {
  id: string;
  aquarium_id: string;
  title: string;
  entry_date: string;
  observation_type: 'growth' | 'milestone' | 'health' | 'aquascape' | 'water_clarity';
  content: string;
  photo_url?: string;
  before_photo_url?: string;
  coral_or_plant_notes?: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  source_mode: 'django_gemini' | 'demo_local_analysis';
}

export interface AquariumNotification {
  id: string;
  aquarium_id: string | null;
  severity: 'info' | 'warning' | 'alert';
  title: string;
  message: string;
  created_at: string;
  read: boolean;
}

export interface Selected3DObject {
  id: string;
  name: string;
  type: 'fish' | 'coral' | 'plant' | 'equipment' | 'rock';
  subtitle: string;
  details: string;
  metricLabel?: string;
  metricValue?: string;
}

export type ConfidenceLevel = 'high' | 'moderate' | 'low' | 'insufficient';

export interface HealthFactorScore {
  key: 'chemistry' | 'stability' | 'maintenance' | 'equipment';
  label: string;
  score: number;
  maxScore: number;
  status: 'optimal' | 'watch' | 'alert' | 'insufficient';
  detail: string;
}

export interface HealthDeduction {
  category: string;
  points: number;
  reason: string;
  source: 'recorded_test' | 'historical_trend' | 'maintenance_queue' | 'equipment_registry' | 'missing_data';
}

export interface HealthScoreBreakdown {
  overallScore: number;
  grade: 'Optimal' | 'Stable' | 'Watch' | 'Action Needed' | 'Insufficient Data';
  dataCompletenessPct: number;
  confidence: ConfidenceLevel;
  factors: HealthFactorScore[];
  deductions: HealthDeduction[];
  summary: string;
  hasRecordedTests: boolean;
}

export interface TwinConditionState {
  isSimulated: boolean;
  ph: number | null;
  temperatureC: number | null;
  nitratePpm: number | null;
  phosphatePpm: number | null;
  alkalinityDkh: number | null;
  salinitySg: number | null;
  ammoniaPpm: number | null;
  nutrientLoadIndex: number; // 0 (ultra clean) -> 1 (heavy bloom)
  thermalStress: 'cold' | 'optimal' | 'warm' | 'unknown';
  alkalinityStress: 'low' | 'optimal' | 'high' | 'unknown';
  oxygenationLevel: number; // 0.35 -> 1.0 driven by circulation/skimmer equipment
}

export interface EarlyWarningAlert {
  id: string;
  parameterKey: WaterParameterKey;
  parameterLabel: string;
  severity: 'critical' | 'warning' | 'info';
  kind: 'threshold_breach' | 'rapid_drift' | 'volatility' | 'missing_data';
  confidence: ConfidenceLevel;
  title: string;
  explanation: string;
  trendSummary: string;
  recommendedActions: string[];
  latestValue: number | null;
  unit: string;
  targetRange: string;
}

export interface ParameterTrendMetric {
  key: WaterParameterKey;
  label: string;
  unit: string;
  sampleCount: number;
  latestValue: number | null;
  previousValue: number | null;
  deltaFromPrevious: number | null;
  weeklySlope: number | null;
  direction: 'rising' | 'falling' | 'stable' | 'insufficient_data';
  confidence: ConfidenceLevel;
}

export interface EarlyWarningReport {
  aquariumId: string;
  aquariumName: string;
  dataPointsCount: number;
  spanDays: number;
  overallConfidence: ConfidenceLevel;
  sufficientHistoryForTrends: boolean;
  alerts: EarlyWarningAlert[];
  parameterTrends: ParameterTrendMetric[];
  dataAvailabilityNote: string;
}

export interface WhatIfSimulationInput {
  waterChangePct: number;
  displacementPct: number;
  sourceNitratePpm: number;
  sourcePhosphatePpm: number;
  sourceTempC: number;
  sourceAlkalinityDkh: number;
  sourceSalinitySg: number;
  targetPhOverride: number | null;
  targetTempOverride: number | null;
  targetNitrateOverride: number | null;
  targetAlkalinityOverride: number | null;
  targetSalinityOverride: number | null;
  targetPhosphateOverride: number | null;
}

export interface SimulationFormulaEntry {
  name: string;
  equation: string;
  substituted: string;
  result: string;
  assumption: string;
}

export interface WhatIfSimulationResult {
  grossVolumeLiters: number;
  netVolumeLiters: number;
  replaceVolumeLiters: number;
  saltGrams35Ppt: number;
  before: Record<WaterParameterKey, number | null>;
  after: Record<WaterParameterKey, number | null>;
  isBaselineEstimated: Record<WaterParameterKey, boolean>;
  healthBefore: HealthScoreBreakdown;
  healthAfter: HealthScoreBreakdown;
  formulas: SimulationFormulaEntry[];
  assumptions: string[];
}

export interface PublicPassportPayload {
  passport_token: string;
  aquarium: Pick<
    Aquarium,
    'id' | 'name' | 'category' | 'length_cm' | 'width_cm' | 'height_cm' | 'volume_liters' | 'setup_date' | 'description' | 'photo_url' | 'is_demo'
  > & {
    location?: string;
    owner_display_name?: string;
  };
  privacy: PassportPrivacySettings;
  health: HealthScoreBreakdown;
  water_tests: WaterTestRecord[];
  livestock: LivestockItem[];
  maintenance_history: MaintenanceHistoryLog[];
  equipment: EquipmentItem[];
  generated_at: string;
}
