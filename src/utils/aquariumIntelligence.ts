import {
  Aquarium,
  AquariumCategory,
  ConfidenceLevel,
  EarlyWarningAlert,
  EarlyWarningReport,
  EquipmentItem,
  HealthDeduction,
  HealthFactorScore,
  HealthScoreBreakdown,
  LivestockItem,
  MaintenanceTask,
  ParameterTrendMetric,
  PassportPrivacySettings,
  TwinConditionState,
  WaterParameterKey,
  WaterTestRecord,
  WhatIfSimulationInput,
  WhatIfSimulationResult,
} from '../types/aquatrack';
import {
  evaluateParameterStatus,
  getPrimaryParametersForCategory,
  normalizeSalinityToSG,
  normalizeTemperatureToC,
  PARAMETER_RANGES_BY_CATEGORY,
} from '../data/waterChemistry';

export const DEFAULT_PASSPORT_PRIVACY: PassportPrivacySettings = {
  is_public: true,
  show_water_history: true,
  show_livestock: true,
  show_maintenance: true,
  show_equipment: true,
  show_owner_name: false,
  show_location: false,
};

export function sortWaterTestsAsc(tests: WaterTestRecord[]): WaterTestRecord[] {
  return [...tests].sort(
    (a, b) => new Date(a.tested_at).getTime() - new Date(b.tested_at).getTime()
  );
}

export function getBaselineDefaultsForCategory(
  category: AquariumCategory
): Record<WaterParameterKey, number | null> {
  if (category === 'freshwater') {
    return {
      ph: 7.0,
      temperature: 24.5,
      ammonia: 0,
      nitrite: 0,
      nitrate: 15,
      salinity: null,
      alkalinity: 4.0,
      calcium: null,
      magnesium: null,
      phosphate: 0.5,
    };
  }
  if (category === 'saltwater') {
    return {
      ph: 8.2,
      temperature: 25.0,
      ammonia: 0,
      nitrite: 0,
      nitrate: 12,
      salinity: 1.0235,
      alkalinity: 8.8,
      calcium: 400,
      magnesium: 1290,
      phosphate: 0.1,
    };
  }
  return {
    ph: 8.2,
    temperature: 25.4,
    ammonia: 0,
    nitrite: 0,
    nitrate: 8,
    salinity: 1.0258,
    alkalinity: 8.5,
    calcium: 425,
    magnesium: 1340,
    phosphate: 0.05,
  };
}

export function computeAquariumHealthScore(
  tank: Aquarium,
  rawTests: WaterTestRecord[],
  tankLivestock: LivestockItem[],
  tankTasks: MaintenanceTask[],
  tankEquipment: EquipmentItem[],
  simulatedTestOverride?: WaterTestRecord | null
): HealthScoreBreakdown {
  const sorted = sortWaterTestsAsc(rawTests);
  const latest = simulatedTestOverride ?? sorted[sorted.length - 1] ?? null;
  const primaryKeys = getPrimaryParametersForCategory(tank.category);
  const deductions: HealthDeduction[] = [];

  if (!latest) {
    return {
      overallScore: 0,
      grade: 'Insufficient Data',
      dataCompletenessPct: 0,
      confidence: 'insufficient',
      hasRecordedTests: false,
      factors: [
        {
          key: 'chemistry',
          label: 'Water Chemistry',
          score: 0,
          maxScore: 45,
          status: 'insufficient',
          detail: 'No water tests logged yet.',
        },
        {
          key: 'stability',
          label: 'Historical Stability',
          score: 0,
          maxScore: 20,
          status: 'insufficient',
          detail: 'Requires at least 2 historical tests to measure drift.',
        },
        {
          key: 'maintenance',
          label: 'Maintenance Discipline',
          score: tankTasks.some((t) => t.status === 'overdue') ? 10 : 20,
          maxScore: 20,
          status: tankTasks.some((t) => t.status === 'overdue') ? 'watch' : 'optimal',
          detail: `${tankTasks.filter((t) => t.status === 'overdue').length} overdue task(s).`,
        },
        {
          key: 'equipment',
          label: 'Equipment Readiness',
          score: tankEquipment.some((e) => e.status === 'needs_service') ? 10 : 15,
          maxScore: 15,
          status: tankEquipment.some((e) => e.status === 'needs_service') ? 'watch' : 'optimal',
          detail: `${tankEquipment.filter((e) => e.status === 'needs_service').length} unit(s) needing service.`,
        },
      ],
      deductions: [
        {
          category: 'Data Availability',
          points: 100,
          reason: 'No water test records exist for this aquarium. Health score cannot be estimated without real test inputs.',
          source: 'missing_data',
        },
      ],
      summary: 'Log at least one water test to compute a verified Aquarium Digital Twin health score.',
    };
  }

  // 1. Water Chemistry Alignment (45 pts)
  let chemistryScore = 45;
  let recordedCount = 0;
  let outOfRangeCount = 0;

  for (const key of primaryKeys) {
    const val = latest[key];
    const range = PARAMETER_RANGES_BY_CATEGORY[tank.category][key];
    if (val === null || val === undefined) {
      deductions.push({
        category: 'Missing Parameter',
        points: 2,
        reason: `${range.label} was not logged on the latest test.`,
        source: 'missing_data',
      });
      chemistryScore = Math.max(0, chemistryScore - 2);
      continue;
    }

    recordedCount += 1;
    const status = evaluateParameterStatus(key, val, tank.category, latest);
    if (status === 'critical') {
      const penalty = key === 'ammonia' || key === 'nitrite' ? 18 : 12;
      chemistryScore = Math.max(0, chemistryScore - penalty);
      outOfRangeCount += 1;
      deductions.push({
        category: 'Critical Reading',
        points: penalty,
        reason: `${range.label} at ${val} ${range.unit} breaches critical ${tank.category} limits (${range.min}–${range.max} ${range.unit}).`,
        source: 'recorded_test',
      });
    } else if (status === 'warning') {
      const penalty = key === 'alkalinity' || key === 'salinity' || key === 'ph' ? 8 : 5;
      chemistryScore = Math.max(0, chemistryScore - penalty);
      outOfRangeCount += 1;
      deductions.push({
        category: 'Outside Target Range',
        points: penalty,
        reason: `${range.label} at ${val} ${range.unit} is outside ${tank.category} target (${range.min}–${range.max} ${range.unit}).`,
        source: 'recorded_test',
      });
    }
  }

  const dataCompletenessPct = Math.round((recordedCount / primaryKeys.length) * 100);

  // 2. Historical Trend Stability (20 pts)
  let stabilityScore = 20;
  let stabilityStatus: HealthFactorScore['status'] = 'optimal';
  let stabilityDetail = 'All tracked trend slopes within stable tolerances.';

  if (sorted.length < 2) {
    stabilityScore = 14;
    stabilityStatus = 'insufficient';
    stabilityDetail = 'Only 1 test recorded; historical drift stability cannot be confirmed yet.';
    deductions.push({
      category: 'Limited History',
      points: 6,
      reason: 'Only 1 recorded test available; >= 2 tests needed to verify stability.',
      source: 'missing_data',
    });
  } else {
    const prev = sorted[sorted.length - 2];
    const prevPh = prev.ph;
    const curPh = latest.ph;
    if (prevPh !== null && curPh !== null && Math.abs(curPh - prevPh) > 0.22) {
      stabilityScore = Math.max(0, stabilityScore - 7);
      stabilityStatus = 'watch';
      deductions.push({
        category: 'pH Shift',
        points: 7,
        reason: `pH shifted by ${Math.abs(curPh - prevPh).toFixed(2)} units since previous test.`,
        source: 'historical_trend',
      });
    }
    if (prev.alkalinity !== null && latest.alkalinity !== null && Math.abs(latest.alkalinity - prev.alkalinity) > 0.8) {
      stabilityScore = Math.max(0, stabilityScore - 6);
      stabilityStatus = 'watch';
      deductions.push({
        category: 'Alkalinity Drift',
        points: 6,
        reason: `Alkalinity changed by ${(latest.alkalinity - prev.alkalinity).toFixed(2)} dKH vs previous test.`,
        source: 'historical_trend',
      });
    }
    const prevTemp = normalizeTemperatureToC(prev.temperature, prev.temperature_unit);
    const curTemp = normalizeTemperatureToC(latest.temperature, latest.temperature_unit);
    if (prevTemp !== null && curTemp !== null && Math.abs(curTemp - prevTemp) > 1.3) {
      stabilityScore = Math.max(0, stabilityScore - 6);
      stabilityStatus = 'watch';
      deductions.push({
        category: 'Thermal Swing',
        points: 6,
        reason: `Temperature shifted by ${Math.abs(curTemp - prevTemp).toFixed(1)} °C since previous test.`,
        source: 'historical_trend',
      });
    }
    if (stabilityStatus === 'watch') {
      stabilityDetail = 'Recent consecutive test comparison shows measurable parameter drift.';
    }
  }

  // 3. Maintenance Discipline (20 pts)
  const overdueTasks = tankTasks.filter((t) => t.status === 'overdue');
  let maintenanceScore = 20;
  if (overdueTasks.length > 0) {
    const penalty = Math.min(16, overdueTasks.length * 7);
    maintenanceScore = Math.max(4, 20 - penalty);
    deductions.push({
      category: 'Overdue Maintenance',
      points: penalty,
      reason: `${overdueTasks.length} scheduled task(s) marked overdue (${overdueTasks[0].title}).`,
      source: 'maintenance_queue',
    });
  }

  // 4. Equipment & Quarantine Readiness (15 pts)
  const needsServiceEq = tankEquipment.filter((e) => e.status === 'needs_service');
  const hospitalLivestock = tankLivestock.filter((l) => l.quarantine_status === 'hospital');
  let equipmentScore = 15;
  if (needsServiceEq.length > 0) {
    const penalty = Math.min(10, needsServiceEq.length * 5);
    equipmentScore = Math.max(5, equipmentScore - penalty);
    deductions.push({
      category: 'Equipment Service Due',
      points: penalty,
      reason: `${needsServiceEq[0].name} is flagged as needing service.`,
      source: 'equipment_registry',
    });
  }
  if (hospitalLivestock.length > 0) {
    equipmentScore = Math.max(0, equipmentScore - 3);
    deductions.push({
      category: 'Hospitalized Livestock',
      points: 3,
      reason: `${hospitalLivestock.length} livestock group currently in hospital status.`,
      source: 'recorded_test',
    });
  }

  const overallScore = Math.max(0, Math.min(100, Math.round(chemistryScore + stabilityScore + maintenanceScore + equipmentScore)));
  const grade: HealthScoreBreakdown['grade'] =
    overallScore >= 88
      ? 'Optimal'
      : overallScore >= 75
      ? 'Stable'
      : overallScore >= 58
      ? 'Watch'
      : 'Action Needed';

  const confidence: ConfidenceLevel =
    sorted.length >= 4 && dataCompletenessPct >= 80
      ? 'high'
      : sorted.length >= 2 && dataCompletenessPct >= 60
      ? 'moderate'
      : 'low';

  const factors: HealthFactorScore[] = [
    {
      key: 'chemistry',
      label: 'Water Chemistry',
      score: chemistryScore,
      maxScore: 45,
      status: outOfRangeCount === 0 ? 'optimal' : chemistryScore >= 30 ? 'watch' : 'alert',
      detail: `${recordedCount}/${primaryKeys.length} primary parameters logged · ${outOfRangeCount} alert(s).`,
    },
    {
      key: 'stability',
      label: 'Historical Stability',
      score: stabilityScore,
      maxScore: 20,
      status: stabilityStatus,
      detail: stabilityDetail,
    },
    {
      key: 'maintenance',
      label: 'Maintenance Discipline',
      score: maintenanceScore,
      maxScore: 20,
      status: overdueTasks.length === 0 ? 'optimal' : overdueTasks.length === 1 ? 'watch' : 'alert',
      detail:
        overdueTasks.length === 0
          ? `${tankTasks.length} scheduled task(s) on track.`
          : `${overdueTasks.length} overdue task(s) require completion.`,
    },
    {
      key: 'equipment',
      label: 'Equipment Readiness',
      score: equipmentScore,
      maxScore: 15,
      status: needsServiceEq.length === 0 ? 'optimal' : 'watch',
      detail:
        needsServiceEq.length === 0
          ? `${tankEquipment.filter((e) => e.status === 'active').length} active hardware unit(s) healthy.`
          : `${needsServiceEq.length} unit(s) flagged for servicing.`,
    },
  ];

  const summary =
    deductions.length === 0
      ? `All recorded ${tank.category} parameters, maintenance schedules, and hardware units are within optimal operating bounds.`
      : `${grade} (${overallScore}/100): ${deductions.length} documented factor(s) lowered the score, led by ${deductions[0].reason}`;

  return {
    overallScore,
    grade,
    dataCompletenessPct,
    confidence,
    factors,
    deductions,
    summary,
    hasRecordedTests: true,
  };
}

export function deriveTwinConditionState(
  tank: Aquarium,
  latestTest: WaterTestRecord | null,
  tankEquipment: EquipmentItem[],
  isSimulated = false
): TwinConditionState {
  const tempC = latestTest ? normalizeTemperatureToC(latestTest.temperature, latestTest.temperature_unit) : null;
  const salSg = latestTest ? normalizeSalinityToSG(latestTest.salinity, latestTest.salinity_unit) : null;
  const nitrate = latestTest?.nitrate ?? null;
  const phosphate = latestTest?.phosphate ?? null;
  const alk = latestTest?.alkalinity ?? null;
  const ph = latestTest?.ph ?? null;
  const ammonia = latestTest?.ammonia ?? null;

  const nitrateRange = PARAMETER_RANGES_BY_CATEGORY[tank.category].nitrate;
  const po4Range = PARAMETER_RANGES_BY_CATEGORY[tank.category].phosphate;
  const tempRange = PARAMETER_RANGES_BY_CATEGORY[tank.category].temperature;
  const alkRange = PARAMETER_RANGES_BY_CATEGORY[tank.category].alkalinity;

  let nutrientLoadIndex = 0.08;
  if (nitrate !== null) {
    nutrientLoadIndex = Math.max(
      nutrientLoadIndex,
      Math.min(1, Math.max(0, (nitrate - nitrateRange.min) / Math.max(10, nitrateRange.max * 1.4)))
    );
  }
  if (phosphate !== null) {
    nutrientLoadIndex = Math.max(
      nutrientLoadIndex,
      Math.min(1, Math.max(0, phosphate / Math.max(0.15, po4Range.max * 1.8)))
    );
  }

  const thermalStress: TwinConditionState['thermalStress'] =
    tempC === null ? 'unknown' : tempC < tempRange.min ? 'cold' : tempC > tempRange.max ? 'warm' : 'optimal';

  const alkalinityStress: TwinConditionState['alkalinityStress'] =
    alk === null ? 'unknown' : alk < alkRange.min ? 'low' : alk > alkRange.max ? 'high' : 'optimal';

  const activeFlowUnits = tankEquipment.filter(
    (e) => e.status === 'active' && (e.category === 'pump' || e.category === 'filter' || e.category === 'protein_skimmer')
  ).length;
  const oxygenationLevel = Math.min(1, 0.45 + activeFlowUnits * 0.2);

  return {
    isSimulated,
    ph,
    temperatureC: tempC,
    nitratePpm: nitrate,
    phosphatePpm: phosphate,
    alkalinityDkh: alk,
    salinitySg: salSg,
    ammoniaPpm: ammonia,
    nutrientLoadIndex,
    thermalStress,
    alkalinityStress,
    oxygenationLevel,
  };
}

function linearRegressionSlopePerWeek(points: { tDays: number; v: number }[]): number | null {
  if (points.length < 3) return null;
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of points) {
    sumX += p.tDays;
    sumY += p.v;
    sumXY += p.tDays * p.v;
    sumXX += p.tDays * p.tDays;
  }
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-9) return 0;
  const slopePerDay = (n * sumXY - sumX * sumY) / denom;
  return Number((slopePerDay * 7).toFixed(3));
}

export function analyzeEarlyWarnings(
  tank: Aquarium,
  rawTests: WaterTestRecord[],
  tankLivestock: LivestockItem[]
): EarlyWarningReport {
  const sorted = sortWaterTestsAsc(rawTests);
  const dataPointsCount = sorted.length;
  const spanDays =
    dataPointsCount >= 2
      ? Math.max(
          1,
          Math.round(
            (new Date(sorted[sorted.length - 1].tested_at).getTime() -
              new Date(sorted[0].tested_at).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 0;
  const sufficientHistoryForTrends = dataPointsCount >= 3;

  const focusKeys: WaterParameterKey[] =
    tank.category === 'freshwater'
      ? ['ph', 'ammonia', 'nitrite', 'nitrate', 'temperature', 'alkalinity', 'phosphate']
      : ['ph', 'ammonia', 'nitrite', 'nitrate', 'temperature', 'alkalinity', 'salinity', 'phosphate'];

  const latest = sorted[sorted.length - 1] ?? null;
  const alerts: EarlyWarningAlert[] = [];
  const parameterTrends: ParameterTrendMetric[] = [];
  const hasCorals = tankLivestock.some((l) => l.livestock_type === 'coral');
  const firstTimeMs = sorted[0] ? new Date(sorted[0].tested_at).getTime() : 0;

  for (const key of focusKeys) {
    const range = PARAMETER_RANGES_BY_CATEGORY[tank.category][key];
    const points = sorted
      .map((rec) => {
        let val = rec[key];
        if (val === null || val === undefined) return null;
        if (key === 'temperature') val = normalizeTemperatureToC(val, rec.temperature_unit);
        if (key === 'salinity') val = normalizeSalinityToSG(val, rec.salinity_unit);
        if (val === null) return null;
        return {
          tDays: (new Date(rec.tested_at).getTime() - firstTimeMs) / (1000 * 60 * 60 * 24),
          v: val,
        };
      })
      .filter((x): x is { tDays: number; v: number } => x !== null);

    const latestVal = points[points.length - 1]?.v ?? null;
    const prevVal = points[points.length - 2]?.v ?? null;
    const deltaFromPrevious =
      latestVal !== null && prevVal !== null ? Number((latestVal - prevVal).toFixed(3)) : null;

    const weeklySlope = points.length >= 3 && spanDays >= 3 ? linearRegressionSlopePerWeek(points) : null;
    const direction: ParameterTrendMetric['direction'] =
      points.length < 3 || weeklySlope === null
        ? 'insufficient_data'
        : Math.abs(weeklySlope) < (key === 'salinity' ? 0.0002 : key === 'phosphate' ? 0.01 : 0.08)
        ? 'stable'
        : weeklySlope > 0
        ? 'rising'
        : 'falling';

    const paramConfidence: ConfidenceLevel =
      points.length >= 5 ? 'high' : points.length >= 3 ? 'moderate' : points.length >= 1 ? 'low' : 'insufficient';

    parameterTrends.push({
      key,
      label: range.label,
      unit: range.unit,
      sampleCount: points.length,
      latestValue: latestVal,
      previousValue: prevVal,
      deltaFromPrevious,
      weeklySlope,
      direction,
      confidence: paramConfidence,
    });

    if (!latest) continue;

    // 1. Missing parameter flag on latest test
    if (latest[key] === null || latest[key] === undefined) {
      alerts.push({
        id: `ew-missing-${key}`,
        parameterKey: key,
        parameterLabel: range.label,
        severity: 'info',
        kind: 'missing_data',
        confidence: 'low',
        title: `Missing ${range.label} Reading`,
        explanation: `${range.label} was not recorded in the most recent test (${new Date(latest.tested_at).toLocaleDateString()}). AquaTrack never fabricates missing chemistry values.`,
        trendSummary: `${points.length} historical reading(s) logged overall.`,
        recommendedActions: [
          `Log a fresh ${range.label} test using a calibrated test kit or photometer.`,
          'Verify reagent expiration dates if a depletion note was recorded.',
        ],
        latestValue: null,
        unit: range.unit,
        targetRange: `${range.min}–${range.max} ${range.unit}`,
      });
      continue;
    }

    const status = evaluateParameterStatus(key, latest[key], tank.category, latest);

    // 2. Threshold breach alert
    if (status === 'critical' || status === 'warning') {
      const actions: string[] = [
        `Re-test ${range.label} to rule out reagent or calibration error before making adjustments.`,
      ];
      if (key === 'ammonia' || key === 'nitrite') {
        actions.push(
          'Perform an immediate temperature- and salinity-matched 25–30% water change and verify biological filter media flow.',
          'Check for uneaten food or missing livestock that could spike nitrogenous waste.'
        );
      } else if (key === 'nitrate' || key === 'phosphate') {
        actions.push(
          'Schedule a gradual 15–20% water change with 0 ppm TDS/nitrate source water.',
          'Clean mechanical filter socks/sponges and empty protein skimmer neck buildup.'
        );
      } else if (key === 'alkalinity') {
        actions.push(
          hasCorals
            ? 'Check dosing pump calibration and adjust alkalinity replenishment gradually (max ~0.5 dKH per day).'
            : 'Verify source water carbonate hardness and buffer gradually during water changes.'
        );
      } else if (key === 'ph') {
        actions.push(
          'Increase surface agitation / fresh-air exchange and verify pH probe calibration.',
          'Confirm carbonate hardness (KH/Alkalinity) is within target before altering pH.'
        );
      } else if (key === 'temperature') {
        actions.push(
          'Verify aquarium heater thermostat against an independent reference thermometer.',
          'Adjust temperature gradually (no more than 1 °C per 12 hours) to prevent thermal shock.'
        );
      } else if (key === 'salinity') {
        actions.push(
          'Calibrate refractometer with 35 ppt reference fluid and confirm ATO freshwater top-off sensor operation.'
        );
      }

      alerts.push({
        id: `ew-breach-${key}`,
        parameterKey: key,
        parameterLabel: range.label,
        severity: status,
        kind: 'threshold_breach',
        confidence: points.length >= 3 ? 'high' : 'moderate',
        title: `${range.label} ${status === 'critical' ? 'Critical Breach' : 'Outside Target'} (${latestVal} ${range.unit})`,
        explanation: `Latest recorded ${range.label} (${latestVal} ${range.unit}) is outside the ${tank.category} target range of ${range.min}–${range.max} ${range.unit}.`,
        trendSummary:
          weeklySlope !== null
            ? `Historical slope: ${weeklySlope > 0 ? '+' : ''}${weeklySlope} ${range.unit}/week across ${points.length} tests.`
            : 'Insufficient multi-test history (< 3 readings) to quantify weekly velocity.',
        recommendedActions: actions,
        latestValue: latestVal,
        unit: range.unit,
        targetRange: `${range.min}–${range.max} ${range.unit}`,
      });
    }

    // 3. Trend drift early warning (strictly requires >= 3 historical readings!)
    if (points.length >= 3 && weeklySlope !== null) {
      const isNitrateClimbing = key === 'nitrate' && weeklySlope >= 1.2 && latestVal !== null && latestVal >= range.max * 0.65;
      const isAlkDropping = key === 'alkalinity' && weeklySlope <= -0.18 && tank.category === 'reef';
      const isPhDropping = key === 'ph' && weeklySlope <= -0.04;

      if (isNitrateClimbing || isAlkDropping || isPhDropping) {
        const firstVal = points[0].v;
        alerts.push({
          id: `ew-drift-${key}`,
          parameterKey: key,
          parameterLabel: range.label,
          severity: status === 'optimal' ? 'warning' : 'info',
          kind: 'rapid_drift',
          confidence: points.length >= 5 ? 'high' : 'moderate',
          title: `Early Drift Warning: ${range.label} ${weeklySlope > 0 ? 'Trending Up' : 'Declining'}`,
          explanation: `Across ${points.length} recorded tests (${spanDays} days), ${range.label} moved from ${firstVal} to ${latestVal} ${range.unit} (${weeklySlope > 0 ? '+' : ''}${weeklySlope} ${range.unit}/week).`,
          trendSummary: `Linear regression slope across ${points.length} verified tests.`,
          recommendedActions:
            key === 'alkalinity'
              ? [
                  'Stony coral uptake appears to exceed current replenishment; inspect dosing tubing and daily consumption.',
                  'Test Calcium and Magnesium alongside Alkalinity to ensure balanced calcification.',
                ]
              : key === 'nitrate'
              ? [
                  'Nutrient export is lagging behind feeding input; increase water-change cadence or clean mechanical media.',
                  'Evaluate feeding portions over the next 7 days and re-test.',
                ]
              : [
                  'Monitor CO₂ / aeration balance and KH buffering capacity across morning and evening photoperiods.',
                ],
          latestValue: latestVal,
          unit: range.unit,
          targetRange: `${range.min}–${range.max} ${range.unit}`,
        });
      }
    }

    // 4. Volatility check between last 2 tests
    if (deltaFromPrevious !== null) {
      const swingThreshold =
        key === 'ph' ? 0.25 : key === 'temperature' ? 1.5 : key === 'alkalinity' ? 1.0 : key === 'salinity' ? 0.002 : Infinity;
      if (Math.abs(deltaFromPrevious) >= swingThreshold) {
        alerts.push({
          id: `ew-vol-${key}`,
          parameterKey: key,
          parameterLabel: range.label,
          severity: 'warning',
          kind: 'volatility',
          confidence: 'moderate',
          title: `Rapid Shift Detected in ${range.label}`,
          explanation: `${range.label} shifted by ${deltaFromPrevious > 0 ? '+' : ''}${deltaFromPrevious} ${range.unit} between the last two tests (${prevVal} → ${latestVal} ${range.unit}).`,
          trendSummary: 'Consecutive-test step change exceeds stability threshold.',
          recommendedActions: [
            'Verify both readings at the same time of day to eliminate photoperiod variance.',
            'Inspect auto-top-off, heater controller, or dosing head for irregular delivery.',
          ],
          latestValue: latestVal,
          unit: range.unit,
          targetRange: `${range.min}–${range.max} ${range.unit}`,
        });
      }
    }
  }

  const overallConfidence: ConfidenceLevel =
    dataPointsCount >= 5 ? 'high' : dataPointsCount >= 3 ? 'moderate' : dataPointsCount >= 1 ? 'low' : 'insufficient';

  const dataAvailabilityNote =
    dataPointsCount === 0
      ? 'No water tests recorded yet. Predictive trend analysis is disabled until historical readings are logged.'
      : !sufficientHistoryForTrends
      ? `Only ${dataPointsCount} test(s) recorded. Threshold checks are active, but trend-velocity predictions require at least 3 historical tests.`
      : `${dataPointsCount} historical tests spanning ${spanDays} day(s) analyzed for threshold breaches, multi-test drift, and step volatility.`;

  // Order alerts by severity
  const rank = { critical: 0, warning: 1, info: 2 };
  alerts.sort((a, b) => rank[a.severity] - rank[b.severity]);

  return {
    aquariumId: tank.id,
    aquariumName: tank.name,
    dataPointsCount,
    spanDays,
    overallConfidence,
    sufficientHistoryForTrends,
    alerts,
    parameterTrends,
    dataAvailabilityNote,
  };
}

export function runWhatIfSimulation(
  tank: Aquarium,
  rawTests: WaterTestRecord[],
  tankLivestock: LivestockItem[],
  tankTasks: MaintenanceTask[],
  tankEquipment: EquipmentItem[],
  input: WhatIfSimulationInput
): WhatIfSimulationResult {
  const sorted = sortWaterTestsAsc(rawTests);
  const latest = sorted[sorted.length - 1] ?? null;
  const defaults = getBaselineDefaultsForCategory(tank.category);

  const isBaselineEstimated: Record<WaterParameterKey, boolean> = {
    ph: latest?.ph == null,
    temperature: latest?.temperature == null,
    ammonia: latest?.ammonia == null,
    nitrite: latest?.nitrite == null,
    nitrate: latest?.nitrate == null,
    salinity: latest?.salinity == null,
    alkalinity: latest?.alkalinity == null,
    calcium: latest?.calcium == null,
    magnesium: latest?.magnesium == null,
    phosphate: latest?.phosphate == null,
  };

  const before: Record<WaterParameterKey, number | null> = {
    ph: latest?.ph ?? defaults.ph,
    temperature: latest
      ? normalizeTemperatureToC(latest.temperature, latest.temperature_unit) ?? defaults.temperature
      : defaults.temperature,
    ammonia: latest?.ammonia ?? defaults.ammonia,
    nitrite: latest?.nitrite ?? defaults.nitrite,
    nitrate: latest?.nitrate ?? defaults.nitrate,
    salinity:
      tank.category === 'freshwater'
        ? null
        : latest
        ? normalizeSalinityToSG(latest.salinity, latest.salinity_unit) ?? defaults.salinity
        : defaults.salinity,
    alkalinity: latest?.alkalinity ?? defaults.alkalinity,
    calcium: tank.category === 'reef' ? latest?.calcium ?? defaults.calcium : latest?.calcium ?? null,
    magnesium: tank.category === 'reef' ? latest?.magnesium ?? defaults.magnesium : latest?.magnesium ?? null,
    phosphate: latest?.phosphate ?? defaults.phosphate,
  };

  const displacement = Math.min(50, Math.max(0, input.displacementPct));
  const wcPct = Math.min(80, Math.max(0, input.waterChangePct));
  const f = wcPct / 100;

  const grossVolumeLiters = Number(
    ((tank.length_cm * tank.width_cm * tank.height_cm) / 1000).toFixed(1)
  );
  const netVolumeLiters = Number((grossVolumeLiters * (1 - displacement / 100)).toFixed(1));
  const replaceVolumeLiters = Number((netVolumeLiters * f).toFixed(1));

  const targetSalinityPpt =
    tank.category === 'freshwater'
      ? 0
      : (input.sourceSalinitySg - 1.0) / 0.000754;
  const saltGrams35Ppt =
    tank.category === 'freshwater'
      ? 0
      : Number((replaceVolumeLiters * 38.2 * (targetSalinityPpt / 35)).toFixed(0));

  const mix = (cur: number | null, src: number) =>
    cur === null ? null : Number((cur * (1 - f) + src * f).toFixed(3));

  const simNitrateBase = mix(before.nitrate, input.sourceNitratePpm);
  const simPhosphateBase = mix(before.phosphate, input.sourcePhosphatePpm);
  const simTempBase = mix(before.temperature, input.sourceTempC);
  const simAlkBase = mix(before.alkalinity, input.sourceAlkalinityDkh);
  const simSalinityBase =
    tank.category === 'freshwater'
      ? null
      : mix(before.salinity, input.sourceSalinitySg);

  // Subtle carbonate-buffered pH relaxation toward neutral/seawater buffer during water change
  const neutralSourcePh = tank.category === 'freshwater' ? 7.0 : 8.2;
  const simPhBase =
    before.ph !== null
      ? Number((before.ph + (neutralSourcePh - before.ph) * f * 0.65).toFixed(2))
      : null;

  const after: Record<WaterParameterKey, number | null> = {
    ph: input.targetPhOverride !== null ? input.targetPhOverride : simPhBase,
    temperature:
      input.targetTempOverride !== null
        ? input.targetTempOverride
        : simTempBase !== null
        ? Number(simTempBase.toFixed(1))
        : null,
    ammonia: before.ammonia !== null ? Number((before.ammonia * (1 - f)).toFixed(3)) : null,
    nitrite: before.nitrite !== null ? Number((before.nitrite * (1 - f)).toFixed(3)) : null,
    nitrate:
      input.targetNitrateOverride !== null
        ? input.targetNitrateOverride
        : simNitrateBase !== null
        ? Number(simNitrateBase.toFixed(1))
        : null,
    salinity:
      tank.category === 'freshwater'
        ? null
        : input.targetSalinityOverride !== null
        ? input.targetSalinityOverride
        : simSalinityBase !== null
        ? Number(simSalinityBase.toFixed(4))
        : null,
    alkalinity:
      input.targetAlkalinityOverride !== null
        ? input.targetAlkalinityOverride
        : simAlkBase !== null
        ? Number(simAlkBase.toFixed(2))
        : null,
    calcium: before.calcium !== null ? Number((before.calcium * (1 - f) + 425 * f).toFixed(0)) : null,
    magnesium: before.magnesium !== null ? Number((before.magnesium * (1 - f) + 1340 * f).toFixed(0)) : null,
    phosphate:
      input.targetPhosphateOverride !== null
        ? input.targetPhosphateOverride
        : simPhosphateBase !== null
        ? Number(simPhosphateBase.toFixed(3))
        : null,
  };

  const baselineRecord: WaterTestRecord = {
    id: 'sim-before',
    aquarium_id: tank.id,
    tested_at: latest?.tested_at ?? new Date().toISOString(),
    ph: before.ph,
    temperature: before.temperature,
    temperature_unit: 'C',
    ammonia: before.ammonia,
    nitrite: before.nitrite,
    nitrate: before.nitrate,
    salinity: before.salinity,
    salinity_unit: 'SG',
    alkalinity: before.alkalinity,
    calcium: before.calcium,
    magnesium: before.magnesium,
    phosphate: before.phosphate,
    notes: 'Baseline comparison',
  };

  const simulatedRecord: WaterTestRecord = {
    ...baselineRecord,
    id: 'sim-after',
    ph: after.ph,
    temperature: after.temperature,
    ammonia: after.ammonia,
    nitrite: after.nitrite,
    nitrate: after.nitrate,
    salinity: after.salinity,
    alkalinity: after.alkalinity,
    calcium: after.calcium,
    magnesium: after.magnesium,
    phosphate: after.phosphate,
    notes: 'Simulated outcome',
  };

  const healthBefore = computeAquariumHealthScore(
    tank,
    rawTests,
    tankLivestock,
    tankTasks,
    tankEquipment,
    latest ? baselineRecord : null
  );
  const healthAfter = computeAquariumHealthScore(
    tank,
    rawTests,
    tankLivestock,
    tankTasks,
    tankEquipment,
    simulatedRecord
  );

  const formulas = [
    {
      name: 'Net Water Volume (with Hardscape Displacement)',
      equation: 'V_net = ((L × W × H) / 1000) × (1 - d / 100)',
      substituted: `((${tank.length_cm} × ${tank.width_cm} × ${tank.height_cm}) / 1000) × (1 - ${displacement}/100)`,
      result: `${netVolumeLiters} L (Gross ${grossVolumeLiters} L)`,
      assumption: `Assumes ${displacement}% internal volume displaced by live rock, driftwood, and substrate.`,
    },
    {
      name: 'Replacement Water Volume',
      equation: 'V_replace = V_net × (WC% / 100)',
      substituted: `${netVolumeLiters} L × (${wcPct}% / 100)`,
      result: `${replaceVolumeLiters} L (${(replaceVolumeLiters * 0.264172).toFixed(1)} US gal)`,
      assumption: 'Assumes homogeneous mixing after water replacement.',
    },
    {
      name: 'Mass-Balance Nitrate Dilution',
      equation: 'NO3_after = NO3_before × (1 - f) + NO3_source × f',
      substituted: `${before.nitrate ?? 0} × (1 - ${f.toFixed(2)}) + ${input.sourceNitratePpm} × ${f.toFixed(2)}`,
      result: `${after.nitrate ?? '—'} ppm`,
      assumption: 'Ignores concurrent biological nitrification/denitrification during the water change.',
    },
    {
      name: 'Alkalinity Buffer Mixing',
      equation: 'KH_after = KH_before × (1 - f) + KH_source × f',
      substituted: `${before.alkalinity ?? 0} × (1 - ${f.toFixed(2)}) + ${input.sourceAlkalinityDkh} × ${f.toFixed(2)}`,
      result: `${after.alkalinity ?? '—'} dKH`,
      assumption: `Assumes freshly mixed water at ${input.sourceAlkalinityDkh} dKH without abiotic precipitation.`,
    },
    {
      name: 'Thermal Equilibrium Mixing',
      equation: 'T_after = T_tank × (1 - f) + T_new × f',
      substituted: `${before.temperature ?? 25} × (1 - ${f.toFixed(2)}) + ${input.sourceTempC} × ${f.toFixed(2)}`,
      result: `${after.temperature ?? '—'} °C`,
      assumption: 'Neglects ambient room heat loss during pump transfer.',
    },
  ];

  if (tank.category !== 'freshwater') {
    formulas.push({
      name: 'Marine Salt Mix Requirement',
      equation: 'm_salt = V_replace × 38.2 g/L × (S_ppt / 35)',
      substituted: `${replaceVolumeLiters} L × 38.2 × (${targetSalinityPpt.toFixed(1)} / 35)`,
      result: `${(saltGrams35Ppt / 1000).toFixed(2)} kg (${saltGrams35Ppt} g)`,
      assumption: 'Based on ~38.2 g/L hydrated synthetic reef salt yield at 25 °C; verify with calibrated refractometer.',
    });
  }

  return {
    grossVolumeLiters,
    netVolumeLiters,
    replaceVolumeLiters,
    saltGrams35Ppt,
    before,
    after,
    isBaselineEstimated,
    healthBefore,
    healthAfter,
    formulas,
    assumptions: [
      'All simulations run in an isolated sandbox and never overwrite actual recorded water tests.',
      'Mass-balance dilution assumes complete mixing and zero biological uptake during replacement.',
      'pH estimation reflects partial carbonate equilibration; dissolved CO₂ levels can shift pH independently.',
      tank.category === 'freshwater'
        ? 'Freshwater simulation excludes marine salinity, calcium, and magnesium parameters.'
        : 'Marine specific gravity assumes 25 °C temperature-compensated refractometer measurement.',
    ],
  };
}
