import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AIMessage,
  Aquarium,
  AquariumNotification,
  EquipmentItem,
  ExpenseRecord,
  JournalEntry,
  LivestockItem,
  MaintenanceHistoryLog,
  MaintenanceTask,
  PassportPrivacySettings,
  PublicPassportPayload,
  UserProfile,
  WaterTestRecord,
} from '../types/aquatrack';
import {
  DEMO_AQUARIUMS,
  DEMO_EQUIPMENT,
  DEMO_EXPENSES,
  DEMO_JOURNAL,
  DEMO_LIVESTOCK,
  DEMO_MAINTENANCE_HISTORY,
  DEMO_MAINTENANCE_TASKS,
  DEMO_NOTIFICATIONS,
  DEMO_USER,
  DEMO_WATER_TESTS,
} from '../data/demoData';
import {
  evaluateParameterStatus,
  getAlertsForRecord,
  getPrimaryParametersForCategory,
  PARAMETER_RANGES_BY_CATEGORY,
} from '../data/waterChemistry';
import { clearAuthTokens, djangoApi, IS_API_CONFIGURED, setAuthTokens } from '../services/api';
import {
  computeAquariumHealthScore,
  DEFAULT_PASSPORT_PRIVACY,
  sortWaterTestsAsc,
} from '../utils/aquariumIntelligence';

const PASSPORT_STORAGE_KEY = 'aquatrack_public_passports_v1';

function buildPublicPassportSnapshot(
  tank: Aquarium,
  tests: WaterTestRecord[],
  tankLivestock: LivestockItem[],
  tankHistory: MaintenanceHistoryLog[],
  tankTasks: MaintenanceTask[],
  tankEquipment: EquipmentItem[],
  owner: UserProfile | null
): PublicPassportPayload {
  const privacy = tank.passport_privacy ?? DEFAULT_PASSPORT_PRIVACY;
  const sortedTests = sortWaterTestsAsc(tests);
  const health = computeAquariumHealthScore(tank, sortedTests, tankLivestock, tankTasks, tankEquipment);

  return {
    passport_token: tank.passport_token || `aqp-${tank.id}`,
    aquarium: {
      id: tank.id,
      name: tank.name,
      category: tank.category,
      length_cm: tank.length_cm,
      width_cm: tank.width_cm,
      height_cm: tank.height_cm,
      volume_liters: tank.volume_liters,
      setup_date: tank.setup_date,
      description: tank.description,
      photo_url: tank.photo_url,
      is_demo: tank.is_demo,
      ...(privacy.show_location ? { location: tank.location } : {}),
      ...(privacy.show_owner_name && owner
        ? { owner_display_name: `${owner.first_name} ${owner.last_name}`.trim() || owner.username }
        : {}),
    },
    privacy,
    health,
    water_tests: privacy.show_water_history ? sortedTests : [],
    livestock: privacy.show_livestock ? tankLivestock : [],
    maintenance_history: privacy.show_maintenance ? tankHistory : [],
    equipment: privacy.show_equipment ? tankEquipment : [],
    generated_at: new Date().toISOString(),
  };
}

function generateClientPassportToken(tankName: string): string {
  const slug = tankName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 18);
  const rand = Math.random().toString(36).slice(2, 8);
  return `aqp-${slug || 'tank'}-${rand}`;
}

export type SessionMode = 'unauthenticated' | 'demo' | 'django_live';

interface AquaTrackContextValue {
  mode: SessionMode;
  user: UserProfile | null;
  aquariums: Aquarium[];
  selectedAquariumId: string;
  selectedAquarium: Aquarium | null;
  waterTests: WaterTestRecord[];
  livestock: LivestockItem[];
  maintenanceTasks: MaintenanceTask[];
  maintenanceHistory: MaintenanceHistoryLog[];
  equipment: EquipmentItem[];
  expenses: ExpenseRecord[];
  journalEntries: JournalEntry[];
  aiMessagesByTank: Record<string, AIMessage[]>;
  notifications: AquariumNotification[];
  toastMessage: { id: string; text: string; tone: 'info' | 'success' | 'warning' } | null;

  // Session actions
  enterDemoMode: () => void;
  loginWithDjango: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerWithDjango: (payload: {
    username: string;
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    experience_level: UserProfile['experience_level'];
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;

  // Domain CRUD
  setSelectedAquariumId: (id: string) => void;
  addAquarium: (tank: Omit<Aquarium, 'id' | 'created_at' | 'updated_at'>) => Promise<Aquarium>;
  updateAquarium: (id: string, patch: Partial<Aquarium>) => Promise<void>;
  deleteAquarium: (id: string) => Promise<void>;

  addWaterTest: (record: Omit<WaterTestRecord, 'id'>) => Promise<WaterTestRecord>;
  updateWaterTest: (id: string, patch: Partial<WaterTestRecord>) => Promise<void>;
  deleteWaterTest: (id: string) => Promise<void>;

  addLivestock: (item: Omit<LivestockItem, 'id'>) => Promise<void>;
  deleteLivestock: (id: string) => Promise<void>;

  addMaintenanceTask: (task: Omit<MaintenanceTask, 'id' | 'last_completed_at'>) => Promise<void>;
  completeMaintenanceTask: (taskId: string, notes?: string) => Promise<void>;
  deleteMaintenanceTask: (taskId: string) => Promise<void>;

  addEquipment: (item: Omit<EquipmentItem, 'id'>) => Promise<void>;
  updateEquipmentStatus: (id: string, status: EquipmentItem['status']) => void;
  deleteEquipment: (id: string) => void;

  addExpense: (item: Omit<ExpenseRecord, 'id'>) => Promise<void>;
  deleteExpense: (id: string) => void;

  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => Promise<void>;
  deleteJournalEntry: (id: string) => void;

  sendAIMessage: (aquariumId: string, prompt: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'warning') => void;

  // Aquarium Passport actions
  updatePassportPrivacy: (aquariumId: string, patch: Partial<PassportPrivacySettings>) => Promise<void>;
  regeneratePassportToken: (aquariumId: string) => Promise<string>;
  getPublicPassportSnapshot: (token: string) => Promise<{ ok: boolean; data?: PublicPassportPayload; privateOrMissing?: boolean }>;
}

const AquaTrackContext = createContext<AquaTrackContextValue | null>(null);

function generateDemoLocalAnalysis(
  prompt: string,
  tank: Aquarium,
  tests: WaterTestRecord[],
  tankLivestock: LivestockItem[],
  tankTasks: MaintenanceTask[]
): string {
  const sorted = [...tests].sort(
    (a, b) => new Date(b.tested_at).getTime() - new Date(a.tested_at).getTime()
  );
  const latest = sorted[0];
  const previous = sorted[1];
  const lower = prompt.toLowerCase();

  if (!latest) {
    return (
      `[Demo Sandbox Analysis — connect Django backend for live Gemini API]\n\n` +
      `No water test records are logged yet for ${tank.name} (${tank.category}, ${tank.volume_liters} L). ` +
      `Start by recording a baseline water test so I can evaluate ${tank.category}-specific parameter ranges without guessing values.`
    );
  }

  const alerts = getAlertsForRecord(latest, tank.category);
  const primaryKeys = getPrimaryParametersForCategory(tank.category);
  const missingKeys = primaryKeys.filter((k) => latest[k] === null || latest[k] === undefined);

  if (lower.includes('checklist') || lower.includes('maintenance')) {
    const overdue = tankTasks.filter((t) => t.status === 'overdue');
    const pending = tankTasks.filter((t) => t.status === 'pending');
    return (
      `[Demo Sandbox Analysis — connect Django backend for live Gemini API]\n\n` +
      `Maintenance Checklist for ${tank.name} (${tank.category}, ${tank.volume_liters} L):\n\n` +
      `1. Immediate Priorities (${overdue.length} overdue):\n` +
      (overdue.length > 0
        ? overdue.map((t) => `   - ${t.title} (due ${t.due_date}): ${t.notes}`).join('\n')
        : '   - No overdue tasks currently recorded.') +
      `\n\n2. Upcoming Scheduled Care (${pending.length} pending):\n` +
      (pending.length > 0
        ? pending.map((t) => `   - ${t.title} (${t.recurrence}, due ${t.due_date})`).join('\n')
        : '   - Schedule a routine 15–20% water change and glass wipe.') +
      `\n\n3. Chemistry Verification:\n` +
      (missingKeys.length > 0
        ? `   - Retest missing parameters: ${missingKeys
            .map((k) => PARAMETER_RANGES_BY_CATEGORY[tank.category][k].label)
            .join(', ')}.\n`
        : '   - All primary parameters were logged in the latest test.\n') +
      `   - Verify refractometer/thermometer calibration before adjusting filtration or water changes.`
    );
  }

  const lines: string[] = [
    `[Demo Sandbox Analysis — connect Django backend for live Gemini API]`,
    ``,
    `Aquarium Context: ${tank.name} (${tank.category.toUpperCase()}, ${tank.volume_liters} L, ${tankLivestock.length} livestock groups logged).`,
    `Latest Test Date: ${new Date(latest.tested_at).toLocaleDateString()}`,
    ``,
  ];

  if (alerts.length > 0) {
    lines.push(`Recorded Readings Outside ${tank.category.toUpperCase()} Reference Range:`);
    for (const a of alerts) {
      lines.push(`• ${a.label}: ${a.value} ${a.unit} (target ${a.rangeText}) — ${a.severity.toUpperCase()}`);
    }
    lines.push('');
  } else {
    lines.push(
      `All recorded parameters in the latest test are within recommended ${tank.category} reference ranges.`
    );
    lines.push('');
  }

  if (previous) {
    lines.push(`Historical Trend Comparison (vs ${new Date(previous.tested_at).toLocaleDateString()}):`);
    for (const key of ['alkalinity', 'nitrate', 'phosphate', 'ph', 'salinity'] as const) {
      const cur = latest[key];
      const prev = previous[key];
      if (cur !== null && prev !== null && primaryKeys.includes(key)) {
        const diff = Number((cur - prev).toFixed(3));
        const dir = diff > 0 ? `+${diff}` : `${diff}`;
        const label = PARAMETER_RANGES_BY_CATEGORY[tank.category][key].label;
        lines.push(`• ${label}: ${prev} → ${cur} (${dir})`);
      }
    }
    lines.push('');
  }

  if (missingKeys.length > 0) {
    lines.push(
      `Missing Data Flag: ${missingKeys
        .map((k) => PARAMETER_RANGES_BY_CATEGORY[tank.category][k].label)
        .join(', ')} was not recorded on the latest test.`
    );
    lines.push('');
  }

  lines.push(
    `Safe Guidance Note: Confirm unusual values with a second reagent check before making adjustments, perform gradual water changes matched to temperature and salinity, and consult manufacturer dosing instructions rather than aggressive chemical corrections.`
  );

  return lines.join('\n');
}

export function AquaTrackProvider({ children }: { children: React.ReactNode }) {
  // Default to unauthenticated on landing page; entering Demo Mode loads isolated Hackathon Demo data
  const [mode, setMode] = useState<SessionMode>('demo');
  const [user, setUser] = useState<UserProfile | null>(DEMO_USER);
  const [aquariums, setAquariums] = useState<Aquarium[]>(DEMO_AQUARIUMS);
  const [selectedAquariumId, setSelectedAquariumId] = useState<string>(DEMO_AQUARIUMS[0].id);
  const [waterTests, setWaterTests] = useState<WaterTestRecord[]>(DEMO_WATER_TESTS);
  const [livestock, setLivestock] = useState<LivestockItem[]>(DEMO_LIVESTOCK);
  const [maintenanceTasks, setMaintenanceTasks] = useState<MaintenanceTask[]>(DEMO_MAINTENANCE_TASKS);
  const [maintenanceHistory, setMaintenanceHistory] = useState<MaintenanceHistoryLog[]>(DEMO_MAINTENANCE_HISTORY);
  const [equipment, setEquipment] = useState<EquipmentItem[]>(DEMO_EQUIPMENT);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(DEMO_EXPENSES);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(DEMO_JOURNAL);
  const [notifications, setNotifications] = useState<AquariumNotification[]>(DEMO_NOTIFICATIONS);
  const [toastMessage, setToastMessage] = useState<AquaTrackContextValue['toastMessage']>(null);

  const [aiMessagesByTank, setAiMessagesByTank] = useState<Record<string, AIMessage[]>>({
    'demo-tank-reef': [
      {
        id: 'ai-welcome-reef',
        role: 'assistant',
        content:
          'Welcome to AquaTrack Copilot. I have context for Coral Spire 340L Reef (6 water tests, 5 livestock entries, 3 maintenance tasks). Ask me to explain your latest reef readings, summarize historical trends, or generate a maintenance checklist.',
        created_at: '2026-12-08T09:00:00Z',
        source_mode: 'demo_local_analysis',
      },
    ],
  });

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    const id = `toast-${Date.now()}`;
    setToastMessage({ id, text, tone });
    window.setTimeout(() => {
      setToastMessage((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const enterDemoMode = useCallback(() => {
    clearAuthTokens();
    setMode('demo');
    setUser(DEMO_USER);
    setAquariums(DEMO_AQUARIUMS);
    setSelectedAquariumId(DEMO_AQUARIUMS[0].id);
    setWaterTests(DEMO_WATER_TESTS);
    setLivestock(DEMO_LIVESTOCK);
    setMaintenanceTasks(DEMO_MAINTENANCE_TASKS);
    setMaintenanceHistory(DEMO_MAINTENANCE_HISTORY);
    setEquipment(DEMO_EQUIPMENT);
    setExpenses(DEMO_EXPENSES);
    setJournalEntries(DEMO_JOURNAL);
    setNotifications(DEMO_NOTIFICATIONS);
    showToast('Hackathon Demo Sandbox active (sample data isolated from real accounts).', 'info');
  }, [showToast]);

  const hydrateFromDjango = useCallback(async () => {
    const [profileRes, tanksRes, testsRes, liveRes, tasksRes, eqRes, expRes, jnRes] =
      await Promise.all([
        djangoApi.getProfile(),
        djangoApi.listAquariums(),
        djangoApi.listWaterTests(),
        djangoApi.listLivestock(),
        djangoApi.listMaintenanceTasks(),
        djangoApi.listEquipment(),
        djangoApi.listExpenses(),
        djangoApi.listJournalEntries(),
      ]);

    setUser(profileRes.data);
    const loadedTanks: Aquarium[] = tanksRes.data.results ?? tanksRes.data ?? [];
    setAquariums(loadedTanks);
    setSelectedAquariumId(loadedTanks[0]?.id ?? '');
    setWaterTests(testsRes.data.results ?? testsRes.data ?? []);
    setLivestock(liveRes.data.results ?? liveRes.data ?? []);
    setMaintenanceTasks(tasksRes.data.results ?? tasksRes.data ?? []);
    setEquipment(eqRes.data.results ?? eqRes.data ?? []);
    setExpenses(expRes.data.results ?? expRes.data ?? []);
    setJournalEntries(jnRes.data.results ?? jnRes.data ?? []);
    setNotifications([]);
  }, []);

  const loginWithDjango = useCallback(
    async (username: string, password: string) => {
      if (!IS_API_CONFIGURED) {
        return {
          ok: false,
          error:
            'Backend API URL is not configured (set VITE_API_BASE_URL in deployment environment) or use Demo Mode.',
        };
      }
      try {
        const res = await djangoApi.login(username, password);
        setAuthTokens(res.data.access, res.data.refresh);
        setMode('django_live');
        await hydrateFromDjango();
        showToast('Signed in to Django API backend.', 'success');
        return { ok: true };
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { detail?: string } }; message?: string })?.response?.data
            ?.detail ||
          'Unable to reach Django API at VITE_API_BASE_URL. Verify backend deployment or use Demo Mode.';
        return { ok: false, error: message };
      }
    },
    [hydrateFromDjango, showToast]
  );

  const registerWithDjango = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      first_name: string;
      last_name: string;
      experience_level: UserProfile['experience_level'];
    }) => {
      if (!IS_API_CONFIGURED) {
        return {
          ok: false,
          error:
            'Backend API URL is not configured (set VITE_API_BASE_URL in deployment environment) or use Demo Mode.',
        };
      }
      try {
        await djangoApi.register(payload);
        return await loginWithDjango(payload.username, payload.password);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
          'Registration failed — verify your Django API is reachable and username/email are unique.';
        return { ok: false, error: message };
      }
    },
    [loginWithDjango]
  );

  const logout = useCallback(() => {
    if (mode === 'django_live') {
      djangoApi.logout().catch(() => {});
    }
    clearAuthTokens();
    setMode('unauthenticated');
    setUser(null);
    showToast('Signed out of AquaTrack.', 'info');
  }, [mode, showToast]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (mode === 'django_live') {
        const res = await djangoApi.updateProfile(patch as Record<string, unknown>);
        setUser(res.data);
      } else {
        setUser((prev) => (prev ? { ...prev, ...patch } : prev));
      }
      showToast('Profile preferences saved.', 'success');
    },
    [mode, showToast]
  );

  const addAquarium = useCallback(
    async (tank: Omit<Aquarium, 'id' | 'created_at' | 'updated_at'>) => {
      const now = new Date().toISOString();
      if (mode === 'django_live') {
        const res = await djangoApi.createAquarium(tank as Record<string, unknown>);
        const created: Aquarium = res.data;
        setAquariums((prev) => [created, ...prev]);
        setSelectedAquariumId(created.id);
        showToast(`Created aquarium "${created.name}".`, 'success');
        return created;
      }
      const created: Aquarium = {
        ...tank,
        id: `demo-tank-${Date.now()}`,
        passport_token: tank.passport_token || generateClientPassportToken(tank.name),
        passport_privacy: tank.passport_privacy || { ...DEFAULT_PASSPORT_PRIVACY },
        is_demo: true,
        created_at: now,
        updated_at: now,
      };
      setAquariums((prev) => [created, ...prev]);
      setSelectedAquariumId(created.id);
      showToast(`Created aquarium "${created.name}" in Demo Sandbox.`, 'success');
      return created;
    },
    [mode, showToast]
  );

  const updateAquarium = useCallback(
    async (id: string, patch: Partial<Aquarium>) => {
      if (mode === 'django_live') {
        await djangoApi.updateAquarium(id, patch as Record<string, unknown>);
      }
      setAquariums((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...patch, updated_at: new Date().toISOString() } : a))
      );
      showToast('Aquarium details updated.', 'success');
    },
    [mode, showToast]
  );

  const deleteAquarium = useCallback(
    async (id: string) => {
      if (mode === 'django_live') {
        await djangoApi.deleteAquarium(id);
      }
      setAquariums((prev) => {
        const next = prev.filter((a) => a.id !== id);
        if (selectedAquariumId === id) {
          setSelectedAquariumId(next[0]?.id ?? '');
        }
        return next;
      });
      showToast('Aquarium removed.', 'info');
    },
    [mode, selectedAquariumId, showToast]
  );

  const addWaterTest = useCallback(
    async (record: Omit<WaterTestRecord, 'id'>) => {
      let created: WaterTestRecord;
      if (mode === 'django_live') {
        const res = await djangoApi.createWaterTest(record as Record<string, unknown>);
        created = res.data;
      } else {
        created = { ...record, id: `wt-${Date.now()}` };
      }
      setWaterTests((prev) => [...prev, created]);

      // Check for out-of-range alerts on the selected tank
      const tank = aquariums.find((a) => a.id === record.aquarium_id);
      if (tank) {
        const alerts = getAlertsForRecord(created, tank.category);
        if (alerts.length > 0) {
          const first = alerts[0];
          const newNote: AquariumNotification = {
            id: `nt-${Date.now()}`,
            aquarium_id: tank.id,
            severity: first.severity === 'critical' ? 'alert' : 'warning',
            title: `${first.label} Outside Range (${first.value} ${first.unit})`,
            message: `${tank.name} logged ${alerts.length} parameter alert(s). Target for ${first.label}: ${first.rangeText}.`,
            created_at: new Date().toISOString(),
            read: false,
          };
          setNotifications((prev) => [newNote, ...prev]);
          showToast(`Water test saved with ${alerts.length} parameter alert(s).`, 'warning');
          return created;
        }
      }
      showToast('Water test recorded and charts updated.', 'success');
      return created;
    },
    [aquariums, mode, showToast]
  );

  const updateWaterTest = useCallback(
    async (id: string, patch: Partial<WaterTestRecord>) => {
      if (mode === 'django_live') {
        await djangoApi.updateWaterTest(id, patch as Record<string, unknown>);
      }
      setWaterTests((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
      showToast('Water test updated.', 'success');
    },
    [mode, showToast]
  );

  const deleteWaterTest = useCallback(
    async (id: string) => {
      if (mode === 'django_live') {
        await djangoApi.deleteWaterTest(id);
      }
      setWaterTests((prev) => prev.filter((w) => w.id !== id));
      showToast('Water test deleted.', 'info');
    },
    [mode, showToast]
  );

  const addLivestock = useCallback(
    async (item: Omit<LivestockItem, 'id'>) => {
      if (mode === 'django_live') {
        const res = await djangoApi.createLivestock(item as Record<string, unknown>);
        setLivestock((prev) => [res.data, ...prev]);
      } else {
        setLivestock((prev) => [{ ...item, id: `lv-${Date.now()}` }, ...prev]);
      }
      showToast(`Added ${item.common_name} to livestock inventory.`, 'success');
    },
    [mode, showToast]
  );

  const deleteLivestock = useCallback(
    async (id: string) => {
      if (mode === 'django_live') {
        await djangoApi.deleteLivestock(id);
      }
      setLivestock((prev) => prev.filter((l) => l.id !== id));
      showToast('Livestock record removed.', 'info');
    },
    [mode, showToast]
  );

  const addMaintenanceTask = useCallback(
    async (task: Omit<MaintenanceTask, 'id' | 'last_completed_at'>) => {
      if (mode === 'django_live') {
        const res = await djangoApi.createMaintenanceTask(task as Record<string, unknown>);
        setMaintenanceTasks((prev) => [res.data, ...prev]);
      } else {
        setMaintenanceTasks((prev) => [
          { ...task, id: `mt-${Date.now()}`, last_completed_at: null },
          ...prev,
        ]);
      }
      showToast(`Scheduled "${task.title}".`, 'success');
    },
    [mode, showToast]
  );

  const completeMaintenanceTask = useCallback(
    async (taskId: string, notes = '') => {
      const target = maintenanceTasks.find((t) => t.id === taskId);
      if (!target) return;
      const completedAt = new Date().toISOString();
      if (mode === 'django_live') {
        await djangoApi.completeMaintenanceTask(taskId, notes);
      }
      setMaintenanceTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'completed',
                last_completed_at: completedAt,
              }
            : t
        )
      );
      setMaintenanceHistory((prev) => [
        {
          id: `mh-${Date.now()}`,
          task_id: target.id,
          aquarium_id: target.aquarium_id,
          task_title: target.title,
          category: target.category,
          completed_at: completedAt,
          notes: notes || 'Marked complete.',
        },
        ...prev,
      ]);
      showToast(`Completed "${target.title}".`, 'success');
    },
    [maintenanceTasks, mode, showToast]
  );

  const deleteMaintenanceTask = useCallback(
    async (taskId: string) => {
      setMaintenanceTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast('Maintenance task removed.', 'info');
    },
    [showToast]
  );

  const addEquipment = useCallback(
    async (item: Omit<EquipmentItem, 'id'>) => {
      if (mode === 'django_live') {
        const res = await djangoApi.createEquipment(item as Record<string, unknown>);
        setEquipment((prev) => [res.data, ...prev]);
      } else {
        setEquipment((prev) => [{ ...item, id: `eq-${Date.now()}` }, ...prev]);
      }
      showToast(`Added "${item.name}" to equipment registry.`, 'success');
    },
    [mode, showToast]
  );

  const updateEquipmentStatus = useCallback(
    (id: string, status: EquipmentItem['status']) => {
      setEquipment((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      showToast('Equipment status updated.', 'success');
    },
    [showToast]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      setEquipment((prev) => prev.filter((e) => e.id !== id));
      showToast('Equipment item deleted.', 'info');
    },
    [showToast]
  );

  const addExpense = useCallback(
    async (item: Omit<ExpenseRecord, 'id'>) => {
      if (mode === 'django_live') {
        const res = await djangoApi.createExpense(item as Record<string, unknown>);
        setExpenses((prev) => [res.data, ...prev]);
      } else {
        setExpenses((prev) => [{ ...item, id: `ex-${Date.now()}` }, ...prev]);
      }
      showToast(`Logged expense: $${item.amount.toFixed(2)}.`, 'success');
    },
    [mode, showToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      showToast('Expense removed.', 'info');
    },
    [showToast]
  );

  const addJournalEntry = useCallback(
    async (entry: Omit<JournalEntry, 'id'>) => {
      if (mode === 'django_live') {
        const res = await djangoApi.createJournalEntry(entry as Record<string, unknown>);
        setJournalEntries((prev) => [res.data, ...prev]);
      } else {
        setJournalEntries((prev) => [{ ...entry, id: `jn-${Date.now()}` }, ...prev]);
      }
      showToast('Journal entry published to timeline.', 'success');
    },
    [mode, showToast]
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      setJournalEntries((prev) => prev.filter((j) => j.id !== id));
      showToast('Journal entry deleted.', 'info');
    },
    [showToast]
  );

  const sendAIMessage = useCallback(
    async (aquariumId: string, prompt: string) => {
      const userMsg: AIMessage = {
        id: `ai-u-${Date.now()}`,
        role: 'user',
        content: prompt,
        created_at: new Date().toISOString(),
        source_mode: mode === 'django_live' ? 'django_gemini' : 'demo_local_analysis',
      };

      setAiMessagesByTank((prev) => ({
        ...prev,
        [aquariumId]: [...(prev[aquariumId] ?? []), userMsg],
      }));

      if (mode === 'django_live') {
        try {
          const res = await djangoApi.askCopilot({ aquarium_id: aquariumId, message: prompt });
          const reply: AIMessage = {
            id: `ai-a-${Date.now()}`,
            role: 'assistant',
            content: res.data.reply,
            created_at: res.data.created_at ?? new Date().toISOString(),
            source_mode: 'django_gemini',
          };
          setAiMessagesByTank((prev) => ({
            ...prev,
            [aquariumId]: [...(prev[aquariumId] ?? []), reply],
          }));
          return;
        } catch (err: unknown) {
          const detail =
            (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
            'Gemini API request through Django failed. Verify GEMINI_API_KEY in your backend server environment.';
          const errorReply: AIMessage = {
            id: `ai-e-${Date.now()}`,
            role: 'assistant',
            content: `Error communicating with Django Gemini service: ${detail}`,
            created_at: new Date().toISOString(),
            source_mode: 'django_gemini',
          };
          setAiMessagesByTank((prev) => ({
            ...prev,
            [aquariumId]: [...(prev[aquariumId] ?? []), errorReply],
          }));
          return;
        }
      }

      // Demo Mode transparent local water chemistry analysis (never masquerades as live Gemini)
      const tank = aquariums.find((a) => a.id === aquariumId) ?? aquariums[0];
      const tankTests = waterTests.filter((w) => w.aquarium_id === aquariumId);
      const tankLivestock = livestock.filter((l) => l.aquarium_id === aquariumId);
      const tankTasks = maintenanceTasks.filter((t) => t.aquarium_id === aquariumId);
      const analysis = generateDemoLocalAnalysis(prompt, tank, tankTests, tankLivestock, tankTasks);

      const reply: AIMessage = {
        id: `ai-a-${Date.now()}`,
        role: 'assistant',
        content: analysis,
        created_at: new Date().toISOString(),
        source_mode: 'demo_local_analysis',
      };
      setAiMessagesByTank((prev) => ({
        ...prev,
        [aquariumId]: [...(prev[aquariumId] ?? []), reply],
      }));
    },
    [aquariums, livestock, maintenanceTasks, mode, waterTests]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  // Keep demo public passport snapshots synchronized in localStorage so /passport/:token works across tabs/direct URLs
  useEffect(() => {
    if (mode !== 'demo') return;
    try {
      const registry: Record<string, PublicPassportPayload> = {};
      for (const tank of aquariums) {
        const token = tank.passport_token || `aqp-${tank.id}`;
        const tankTests = waterTests.filter((w) => w.aquarium_id === tank.id);
        const tankLivestock = livestock.filter((l) => l.aquarium_id === tank.id);
        const tankHistory = maintenanceHistory.filter((h) => h.aquarium_id === tank.id);
        const tankTasks = maintenanceTasks.filter((t) => t.aquarium_id === tank.id);
        const tankEquipment = equipment.filter((e) => e.aquarium_id === tank.id);
        registry[token] = buildPublicPassportSnapshot(
          tank,
          tankTests,
          tankLivestock,
          tankHistory,
          tankTasks,
          tankEquipment,
          user
        );
      }
      window.localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(registry));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }, [aquariums, equipment, livestock, maintenanceHistory, maintenanceTasks, mode, user, waterTests]);

  const updatePassportPrivacy = useCallback(
    async (aquariumId: string, patch: Partial<PassportPrivacySettings>) => {
      const target = aquariums.find((a) => a.id === aquariumId);
      const nextPrivacy: PassportPrivacySettings = {
        ...(target?.passport_privacy ?? DEFAULT_PASSPORT_PRIVACY),
        ...patch,
      };
      if (mode === 'django_live') {
        await djangoApi.updatePassportSettings(aquariumId, {
          is_public_passport: nextPrivacy.is_public,
          passport_privacy: nextPrivacy,
        });
      }
      setAquariums((prev) =>
        prev.map((a) =>
          a.id === aquariumId
            ? {
                ...a,
                passport_token: a.passport_token || generateClientPassportToken(a.name),
                passport_privacy: nextPrivacy,
                updated_at: new Date().toISOString(),
              }
            : a
        )
      );
      showToast('Passport privacy preferences updated.', 'success');
    },
    [aquariums, mode, showToast]
  );

  const regeneratePassportToken = useCallback(
    async (aquariumId: string): Promise<string> => {
      const target = aquariums.find((a) => a.id === aquariumId);
      let nextToken = generateClientPassportToken(target?.name ?? 'tank');
      if (mode === 'django_live') {
        const res = await djangoApi.regeneratePassportToken(aquariumId);
        nextToken = res.data.passport_token;
      }
      setAquariums((prev) =>
        prev.map((a) =>
          a.id === aquariumId
            ? { ...a, passport_token: nextToken, updated_at: new Date().toISOString() }
            : a
        )
      );
      showToast('Generated new QR share token. Previous link invalidated.', 'info');
      return nextToken;
    },
    [aquariums, mode, showToast]
  );

  const getPublicPassportSnapshot = useCallback(
    async (
      token: string
    ): Promise<{ ok: boolean; data?: PublicPassportPayload; privateOrMissing?: boolean }> => {
      // 1. Check active in-memory aquariums first if token matches current session
      const activeTank = aquariums.find((a) => (a.passport_token || `aqp-${a.id}`) === token);
      if (activeTank) {
        const privacy = activeTank.passport_privacy ?? DEFAULT_PASSPORT_PRIVACY;
        if (!privacy.is_public) {
          return { ok: false, privateOrMissing: true };
        }
        return {
          ok: true,
          data: buildPublicPassportSnapshot(
            activeTank,
            waterTests.filter((w) => w.aquarium_id === activeTank.id),
            livestock.filter((l) => l.aquarium_id === activeTank.id),
            maintenanceHistory.filter((h) => h.aquarium_id === activeTank.id),
            maintenanceTasks.filter((t) => t.aquarium_id === activeTank.id),
            equipment.filter((e) => e.aquarium_id === activeTank.id),
            user
          ),
        };
      }

      // 2. Try Django public read-only endpoint if backend URL is configured
      if (IS_API_CONFIGURED) {
        try {
          const res = await djangoApi.getPublicPassport(token);
          if (res.data) {
            return { ok: true, data: res.data as PublicPassportPayload };
          }
        } catch {
          // Fallback cleanly to local demo snapshot registry if backend isn't running
        }
      }

      // 3. Check localStorage public snapshot registry for demo mode cross-tab access
      try {
        const raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, PublicPassportPayload>;
          const found = parsed[token];
          if (found) {
            if (!found.privacy.is_public) {
              return { ok: false, privateOrMissing: true };
            }
            return { ok: true, data: found };
          }
        }
      } catch {
        // Ignore storage read errors
      }

      // 4. Built-in demo aquariums fallback for direct cold-load URLs
      const demoTank = DEMO_AQUARIUMS.find((a) => a.passport_token === token);
      if (demoTank) {
        return {
          ok: true,
          data: buildPublicPassportSnapshot(
            demoTank,
            DEMO_WATER_TESTS.filter((w) => w.aquarium_id === demoTank.id),
            DEMO_LIVESTOCK.filter((l) => l.aquarium_id === demoTank.id),
            DEMO_MAINTENANCE_HISTORY.filter((h) => h.aquarium_id === demoTank.id),
            DEMO_MAINTENANCE_TASKS.filter((t) => t.aquarium_id === demoTank.id),
            DEMO_EQUIPMENT.filter((e) => e.aquarium_id === demoTank.id),
            DEMO_USER
          ),
        };
      }

      return { ok: false, privateOrMissing: true };
    },
    [aquariums, equipment, livestock, maintenanceHistory, maintenanceTasks, user, waterTests]
  );

  const selectedAquarium = useMemo(
    () => aquariums.find((a) => a.id === selectedAquariumId) ?? aquariums[0] ?? null,
    [aquariums, selectedAquariumId]
  );

  // Unused helper import check: keep evaluateParameterStatus referenced if needed
  void evaluateParameterStatus;

  return (
    <AquaTrackContext.Provider
      value={{
        mode,
        user,
        aquariums,
        selectedAquariumId,
        selectedAquarium,
        waterTests,
        livestock,
        maintenanceTasks,
        maintenanceHistory,
        equipment,
        expenses,
        journalEntries,
        aiMessagesByTank,
        notifications,
        toastMessage,
        enterDemoMode,
        loginWithDjango,
        registerWithDjango,
        logout,
        updateProfile,
        setSelectedAquariumId,
        addAquarium,
        updateAquarium,
        deleteAquarium,
        addWaterTest,
        updateWaterTest,
        deleteWaterTest,
        addLivestock,
        deleteLivestock,
        addMaintenanceTask,
        completeMaintenanceTask,
        deleteMaintenanceTask,
        addEquipment,
        updateEquipmentStatus,
        deleteEquipment,
        addExpense,
        deleteExpense,
        addJournalEntry,
        deleteJournalEntry,
        sendAIMessage,
        markNotificationRead,
        showToast,
        updatePassportPrivacy,
        regeneratePassportToken,
        getPublicPassportSnapshot,
      }}
    >
      {children}
    </AquaTrackContext.Provider>
  );
}

export function useAquaTrack() {
  const ctx = useContext(AquaTrackContext);
  if (!ctx) throw new Error('useAquaTrack must be used inside AquaTrackProvider');
  return ctx;
}
