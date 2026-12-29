import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  isCloudReady,
  fetchUserWorkspace,
  upsertProfileDb,
  createProjectDb,
  updateProjectDb,
  deleteProjectDb,
  createExpenseDb,
  deleteExpenseDb,
  saveEstimateDb,
  deleteEstimateDb,
  createCalculationDb,
  deleteCalculationDb,
  clearCalculationsDb,
  createMaterialPriceDb,
  updateMaterialPriceDb,
  deleteMaterialPriceDb,
  createActivityDb,
  markActivityReadDb,
  markAllActivitiesReadDb,
  createFeedbackDb,
} from '../lib/supabaseDb';
import { SAMPLE_MATERIAL_PRICES } from '../data/referenceData';
import { uid } from '../lib/formatters';

const AppContext = createContext(null);
const STORAGE_KEY = 'structura_platform_state_v1';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEFAULT_SETTINGS = {
  currency: 'NGN',
  unitSystem: 'metric',
  theme: 'light',
  notifications: {
    projectUpdates: true,
    savedEstimates: true,
    priceChanges: true,
    reportGeneration: true,
    accountActivity: true,
  },
};

const DEFAULT_USER = {
  id: 'local_user',
  fullName: 'Engr. Tunde Adebayo',
  email: 'tunde.adebayo@structura-demo.ng',
  role: 'Civil Engineer / Quantity Surveyor',
  company: 'BuildRight Advisory Ltd.',
  phone: '+234 800 000 0000',
  location: 'Lagos, Nigeria',
  isDemo: true,
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        user: parsed.user ?? null,
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        estimates: Array.isArray(parsed.estimates) ? parsed.estimates : [],
        calculations: Array.isArray(parsed.calculations) ? parsed.calculations : [],
        materialPrices:
          Array.isArray(parsed.materialPrices) && parsed.materialPrices.length
            ? parsed.materialPrices
            : SAMPLE_MATERIAL_PRICES,
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          notifications: {
            ...DEFAULT_SETTINGS.notifications,
            ...(parsed.settings?.notifications || {}),
          },
        },
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    user: null,
    projects: [],
    estimates: [],
    calculations: [],
    materialPrices: SAMPLE_MATERIAL_PRICES,
    activities: [
      {
        id: uid('act'),
        type: 'system',
        title: 'Welcome to STRUCTURA',
        detail: 'Your workspace is ready. Start by creating a project or running a construction calculator.',
        read: false,
        createdAt: new Date().toISOString(),
      },
    ],
    feedbacks: [],
    settings: DEFAULT_SETTINGS,
  };
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [activeCalculator, setActiveCalculator] = useState('concrete');
  const [editingEstimateId, setEditingEstimateId] = useState(null);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const hydratedUserRef = useRef(null);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable
    }
  }, [state]);

  // Apply theme attribute to document element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme || 'light');
  }, [state.settings.theme]);

  const showToast = useCallback((message, type = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate full workspace from Supabase PostgreSQL
  const hydrateFromCloud = useCallback(
    async (authUser) => {
      if (!authUser?.id || hydratedUserRef.current === authUser.id) return;
      hydratedUserRef.current = authUser.id;
      setCloudSyncing(true);
      try {
        const res = await fetchUserWorkspace(authUser.id);
        if (res.error) {
          showToast(`Cloud sync warning: ${res.error}`, 'warning');
          return;
        }
        const d = res.data;
        setState((prev) => ({
          ...prev,
          user: {
            id: authUser.id,
            email: authUser.email,
            fullName: d.profile?.full_name || authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Structura User',
            role: d.profile?.role || authUser.user_metadata?.role || 'Civil Engineer / Quantity Surveyor',
            company: d.profile?.company || authUser.user_metadata?.company || '',
            phone: d.profile?.phone || authUser.user_metadata?.phone || '',
            location: d.profile?.location || authUser.user_metadata?.location || 'Lagos, Nigeria',
            isDemo: false,
          },
          projects: d.projects,
          estimates: d.estimates,
          calculations: d.calculations,
          materialPrices: d.materialPrices.length ? d.materialPrices : SAMPLE_MATERIAL_PRICES,
          activities: d.activities.length ? d.activities : prev.activities,
          settings: {
            currency: d.profile?.preferred_currency || prev.settings.currency,
            unitSystem: d.profile?.measurement_unit || prev.settings.unitSystem,
            theme: d.profile?.theme || prev.settings.theme,
            notifications: {
              ...DEFAULT_SETTINGS.notifications,
              ...(d.profile?.notifications || {}),
            },
          },
        }));
        if (!d.profile) {
          await upsertProfileDb(
            authUser.id,
            {
              fullName: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Structura User',
              role: authUser.user_metadata?.role || 'Civil Engineer / Quantity Surveyor',
              company: authUser.user_metadata?.company || '',
              location: 'Lagos, Nigeria',
            },
            DEFAULT_SETTINGS
          );
        }
      } finally {
        setCloudSyncing(false);
      }
    },
    [showToast]
  );

  // Optional Supabase auth listener
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      if (data?.session?.user) {
        await hydrateFromCloud(data.session.user);
      }
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          await hydrateFromCloud(session.user);
        }
      } else if (event === 'SIGNED_OUT') {
        hydratedUserRef.current = null;
      }
    });

    return () => listener?.subscription?.unsubscribe();
  }, [hydrateFromCloud]);

  const logActivity = useCallback(
    (type, title, detail = '') => {
      const tempId = uid('act');
      const entry = {
        id: tempId,
        type,
        title,
        detail,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        activities: [entry, ...prev.activities].slice(0, 60),
      }));
      if (isCloudReady(state.user)) {
        createActivityDb(state.user.id, entry).then(({ data }) => {
          if (data?.id) {
            setState((prev) => ({
              ...prev,
              activities: prev.activities.map((a) => (a.id === tempId ? { ...a, id: data.id } : a)),
            }));
          }
        });
      }
    },
    [state.user]
  );

  // Navigation helper
  const navigate = useCallback((page, options = {}) => {
    setActivePage(page);
    if (options.projectId !== undefined) setSelectedProjectId(options.projectId);
    if (options.calculator) setActiveCalculator(options.calculator);
    if (options.estimateId !== undefined) setEditingEstimateId(options.estimateId);
    if (options.openNewProject) setNewProjectModalOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // AUTH ACTIONS
  const signInLocal = useCallback(
    (profileOverrides = {}) => {
      const user = { ...DEFAULT_USER, ...profileOverrides, id: uid('usr') };
      setState((prev) => ({ ...prev, user }));
      showToast(`Welcome back, ${user.fullName.split(' ')[0]}!`);
    },
    [showToast]
  );

  const signIn = useCallback(
    async ({ email, password }) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error: error.message };
        if (data?.user) await hydrateFromCloud(data.user);
        showToast('Signed in successfully via Supabase.');
        return { ok: true };
      }
      const displayName = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      signInLocal({ email, fullName: displayName, isDemo: false });
      return { ok: true };
    },
    [hydrateFromCloud, signInLocal, showToast]
  );

  const signUp = useCallback(
    async ({ fullName, email, password, role, company }) => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, role, company } },
        });
        if (error) return { error: error.message };
        showToast('Account created! Please check your email to confirm if required.');
        return { ok: true };
      }
      signInLocal({ fullName, email, role: role || 'Civil Engineer', company: company || '', isDemo: false });
      return { ok: true };
    },
    [signInLocal, showToast]
  );

  const resetPassword = useCallback(async (email) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/?mode=reset`,
      });
      if (error) return { error: error.message };
      return { ok: true, message: 'Password reset link sent to your email.' };
    }
    return {
      ok: true,
      message: 'Supabase auth is not connected yet. Connect Supabase in Settings to send real password reset emails.',
    };
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    hydratedUserRef.current = null;
    setState((prev) => ({ ...prev, user: null }));
    setSelectedProjectId(null);
    setActivePage('dashboard');
    showToast('You have been signed out.', 'info');
  }, [showToast]);

  const updateProfile = useCallback(
    (updates) => {
      setState((prev) => {
        const nextUser = prev.user ? { ...prev.user, ...updates } : prev.user;
        if (isCloudReady(nextUser)) {
          upsertProfileDb(nextUser.id, nextUser, prev.settings).then(({ error }) => {
            if (error) showToast(`Profile sync failed: ${error.message}`, 'warning');
          });
        }
        return { ...prev, user: nextUser };
      });
      logActivity('account', 'Profile updated', 'Your personal details have been saved.');
      showToast('Profile settings saved.');
    },
    [logActivity, showToast]
  );

  const updateSettings = useCallback(
    (updates) => {
      setState((prev) => {
        const nextSettings = {
          ...prev.settings,
          ...updates,
          notifications: updates.notifications
            ? { ...prev.settings.notifications, ...updates.notifications }
            : prev.settings.notifications,
        };
        if (isCloudReady(prev.user)) {
          upsertProfileDb(prev.user.id, prev.user, nextSettings).then(({ error }) => {
            if (error) showToast(`Settings sync failed: ${error.message}`, 'warning');
          });
        }
        return { ...prev, settings: nextSettings };
      });
      showToast('Preferences updated.');
    },
    [showToast]
  );

  // PROJECT ACTIONS
  const addProject = useCallback(
    (data) => {
      const tempId = uid('prj');
      const project = {
        id: tempId,
        name: data.name.trim(),
        clientName: data.clientName?.trim() || '',
        location: data.location || 'Lagos',
        projectType: data.projectType || 'Residential Building',
        status: data.status || 'Planning',
        progress: Number(data.progress) || 0,
        budget: Number(data.budget) || 0,
        estimatedCost: Number(data.estimatedCost) || Number(data.budget) || 0,
        startDate: data.startDate || new Date().toISOString().slice(0, 10),
        targetEndDate: data.targetEndDate || '',
        description: data.description || '',
        notes: data.notes || '',
        expenses: [],
        history: [{ id: uid('h'), text: 'Project created', date: new Date().toISOString() }],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, projects: [project, ...prev.projects] }));

      if (isCloudReady(state.user)) {
        createProjectDb(state.user.id, project).then(({ data: row, error }) => {
          if (error) showToast(`Cloud save failed: ${error.message}`, 'warning');
          else if (row?.id) {
            setState((prev) => ({
              ...prev,
              projects: prev.projects.map((p) => (p.id === tempId ? { ...p, id: row.id } : p)),
            }));
          }
        });
      }

      logActivity('project', `Created project: ${project.name}`, `${project.location} • ${project.status}`);
      showToast(`Project "${project.name}" created.`);
      return project;
    },
    [state.user, logActivity, showToast]
  );

  const updateProject = useCallback(
    (id, updates, noteText) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== id) return p;
          const nextHistory = noteText
            ? [{ id: uid('h'), text: noteText, date: new Date().toISOString() }, ...(p.history || [])]
            : p.history || [];
          return { ...p, ...updates, history: nextHistory, updatedAt: new Date().toISOString() };
        }),
      }));

      if (isCloudReady(state.user) && UUID_RE.test(id)) {
        updateProjectDb(state.user.id, id, updates).then(({ error }) => {
          if (error) showToast(`Cloud update failed: ${error.message}`, 'warning');
        });
      }

      if (noteText) logActivity('project', noteText, updates.name || '');
      showToast('Project updated.');
    },
    [state.user, logActivity, showToast]
  );

  const deleteProject = useCallback(
    (id) => {
      const proj = state.projects.find((p) => p.id === id);
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      if (selectedProjectId === id) setSelectedProjectId(null);

      if (isCloudReady(state.user) && UUID_RE.test(id)) {
        deleteProjectDb(state.user.id, id).then(({ error }) => {
          if (error) showToast(`Cloud delete failed: ${error.message}`, 'warning');
        });
      }

      if (proj) logActivity('project', `Deleted project: ${proj.name}`, 'Removed from workspace');
      showToast('Project deleted.', 'info');
    },
    [state.projects, state.user, selectedProjectId, logActivity, showToast]
  );

  const addProjectExpense = useCallback(
    (projectId, expense) => {
      const tempId = uid('exp');
      const entry = {
        id: tempId,
        title: expense.title.trim(),
        category: expense.category || 'Materials',
        amount: Number(expense.amount) || 0,
        date: expense.date || new Date().toISOString().slice(0, 10),
        notes: expense.notes || '',
      };
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            expenses: [entry, ...(p.expenses || [])],
            history: [
              { id: uid('h'), text: `Recorded expense: ${entry.title}`, date: new Date().toISOString() },
              ...(p.history || []),
            ],
            updatedAt: new Date().toISOString(),
          };
        }),
      }));

      if (isCloudReady(state.user) && UUID_RE.test(projectId)) {
        createExpenseDb(state.user.id, projectId, entry).then(({ data: row, error }) => {
          if (error) showToast(`Expense sync failed: ${error.message}`, 'warning');
          else if (row?.id) {
            setState((prev) => ({
              ...prev,
              projects: prev.projects.map((p) =>
                p.id !== projectId
                  ? p
                  : { ...p, expenses: (p.expenses || []).map((e) => (e.id === tempId ? { ...e, id: row.id } : e)) }
              ),
            }));
          }
        });
      }

      logActivity('expense', `Expense recorded: ${entry.title}`, `${entry.category}`);
      showToast('Expense added to project.');
    },
    [state.user, logActivity, showToast]
  );

  const deleteProjectExpense = useCallback(
    (projectId, expenseId) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            expenses: (p.expenses || []).filter((e) => e.id !== expenseId),
            updatedAt: new Date().toISOString(),
          };
        }),
      }));

      if (isCloudReady(state.user) && UUID_RE.test(expenseId)) {
        deleteExpenseDb(state.user.id, expenseId).then(({ error }) => {
          if (error) showToast(`Cloud delete failed: ${error.message}`, 'warning');
        });
      }

      showToast('Expense removed.', 'info');
    },
    [state.user, showToast]
  );

  // ESTIMATE ACTIONS
  const saveEstimate = useCallback(
    (estimateData) => {
      const now = new Date().toISOString();
      const isExisting = Boolean(estimateData.id);
      const tempId = estimateData.id || uid('est');

      if (isExisting) {
        setState((prev) => ({
          ...prev,
          estimates: prev.estimates.map((e) => (e.id === tempId ? { ...e, ...estimateData, updatedAt: now } : e)),
        }));
        logActivity('estimate', `Updated estimate: ${estimateData.projectName}`, 'Saved changes to BOQ');
        showToast('Estimate updated.');
      } else {
        const est = { ...estimateData, id: tempId, createdAt: now, updatedAt: now };
        setState((prev) => ({ ...prev, estimates: [est, ...prev.estimates] }));
        logActivity('estimate', `Saved estimate: ${est.projectName}`, `${est.items?.length || 0} line items`);
        showToast('Cost estimate saved.');
      }

      if (estimateData.projectId) {
        setState((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === estimateData.projectId
              ? { ...p, estimatedCost: Number(estimateData.grandTotal) || p.estimatedCost, updatedAt: now }
              : p
          ),
        }));
      }

      if (isCloudReady(state.user)) {
        const isUuid = UUID_RE.test(tempId);
        const cloudProjectId = UUID_RE.test(estimateData.projectId || '') ? estimateData.projectId : null;
        saveEstimateDb(state.user.id, { ...estimateData, id: tempId, projectId: cloudProjectId }, isUuid).then(
          ({ data: row, error }) => {
            if (error) showToast(`Estimate sync failed: ${error.message}`, 'warning');
            else if (row?.id && row.id !== tempId) {
              setState((prev) => ({
                ...prev,
                estimates: prev.estimates.map((e) => (e.id === tempId ? { ...e, id: row.id } : e)),
              }));
            }
          }
        );
        if (cloudProjectId) {
          updateProjectDb(state.user.id, cloudProjectId, { estimatedCost: Number(estimateData.grandTotal) || 0 });
        }
      }

      return tempId;
    },
    [state.user, logActivity, showToast]
  );

  const deleteEstimate = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        estimates: prev.estimates.filter((e) => e.id !== id),
      }));
      if (editingEstimateId === id) setEditingEstimateId(null);

      if (isCloudReady(state.user) && UUID_RE.test(id)) {
        deleteEstimateDb(state.user.id, id).then(({ error }) => {
          if (error) showToast(`Cloud delete failed: ${error.message}`, 'warning');
        });
      }

      showToast('Estimate deleted.', 'info');
    },
    [state.user, editingEstimateId, showToast]
  );

  // CALCULATION HISTORY
  const saveCalculation = useCallback(
    (calc) => {
      const tempId = uid('calc');
      const entry = {
        id: tempId,
        calculatorType: calc.calculatorType,
        title: calc.title,
        inputs: calc.inputs,
        result: calc.result,
        formula: calc.formula,
        assumptions: calc.assumptions,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        calculations: [entry, ...prev.calculations].slice(0, 100),
      }));

      if (isCloudReady(state.user)) {
        createCalculationDb(state.user.id, entry).then(({ data: row, error }) => {
          if (error) showToast(`Calculation sync failed: ${error.message}`, 'warning');
          else if (row?.id) {
            setState((prev) => ({
              ...prev,
              calculations: prev.calculations.map((c) => (c.id === tempId ? { ...c, id: row.id } : c)),
            }));
          }
        });
      }

      logActivity('calculation', `Calculated: ${calc.title}`, calc.result?.primaryValue || '');
      showToast('Calculation saved to history.');
      return entry;
    },
    [state.user, logActivity, showToast]
  );

  const deleteCalculation = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        calculations: prev.calculations.filter((c) => c.id !== id),
      }));
      if (isCloudReady(state.user) && UUID_RE.test(id)) {
        deleteCalculationDb(state.user.id, id);
      }
      showToast('Calculation removed.', 'info');
    },
    [state.user, showToast]
  );

  const clearCalculations = useCallback(() => {
    setState((prev) => ({ ...prev, calculations: [] }));
    if (isCloudReady(state.user)) {
      clearCalculationsDb(state.user.id);
    }
    showToast('Calculation history cleared.', 'info');
  }, [state.user, showToast]);

  // MATERIAL PRICES
  const addMaterialPrice = useCallback(
    (item) => {
      const monthShort = new Date().toLocaleDateString('en-US', { month: 'short' });
      const tempId = uid('mat');
      const entry = {
        id: tempId,
        name: item.name.trim(),
        category: item.category,
        unit: item.unit,
        price: Number(item.price) || 0,
        supplier: item.supplier?.trim() || 'Manual User Entry',
        location: item.location || 'Lagos',
        updatedAt: new Date().toISOString().slice(0, 10),
        isSample: false,
        history: [{ month: monthShort, price: Number(item.price) || 0 }],
      };
      setState((prev) => ({
        ...prev,
        materialPrices: [entry, ...prev.materialPrices],
      }));

      if (isCloudReady(state.user)) {
        createMaterialPriceDb(state.user.id, entry).then(({ data: row, error }) => {
          if (error) showToast(`Price sync failed: ${error.message}`, 'warning');
          else if (row?.id) {
            setState((prev) => ({
              ...prev,
              materialPrices: prev.materialPrices.map((m) => (m.id === tempId ? { ...m, id: row.id } : m)),
            }));
          }
        });
      }

      logActivity('price', `Added material price: ${entry.name}`, `${entry.location}`);
      showToast('Material price entry added.');
    },
    [state.user, logActivity, showToast]
  );

  const updateMaterialPrice = useCallback(
    (id, updates) => {
      const monthShort = new Date().toLocaleDateString('en-US', { month: 'short' });
      let cloudPayload = null;
      setState((prev) => ({
        ...prev,
        materialPrices: prev.materialPrices.map((m) => {
          if (m.id !== id) return m;
          const nextPrice = Number(updates.price ?? m.price);
          const hist = Array.isArray(m.history) ? [...m.history] : [];
          if (nextPrice !== m.price) {
            const last = hist[hist.length - 1];
            if (last && last.month === monthShort) {
              hist[hist.length - 1] = { month: monthShort, price: nextPrice };
            } else {
              hist.push({ month: monthShort, price: nextPrice });
            }
          }
          const updated = {
            ...m,
            ...updates,
            price: nextPrice,
            isSample: false,
            updatedAt: new Date().toISOString().slice(0, 10),
            history: hist.slice(-12),
          };
          cloudPayload = updated;
          return updated;
        }),
      }));

      if (isCloudReady(state.user) && cloudPayload && UUID_RE.test(id)) {
        updateMaterialPriceDb(state.user.id, id, cloudPayload).then(({ error }) => {
          if (error) showToast(`Price update sync failed: ${error.message}`, 'warning');
        });
      }

      logActivity('price', `Updated price: ${updates.name || 'Material'}`, 'Manual supplier quote update');
      showToast('Material price updated.');
    },
    [state.user, logActivity, showToast]
  );

  const deleteMaterialPrice = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        materialPrices: prev.materialPrices.filter((m) => m.id !== id),
      }));
      if (isCloudReady(state.user) && UUID_RE.test(id)) {
        deleteMaterialPriceDb(state.user.id, id);
      }
      showToast('Price entry removed.', 'info');
    },
    [state.user, showToast]
  );

  const resetSamplePrices = useCallback(() => {
    setState((prev) => ({
      ...prev,
      materialPrices: [
        ...prev.materialPrices.filter((m) => !m.isSample),
        ...SAMPLE_MATERIAL_PRICES,
      ],
    }));
    showToast('Sample reference prices restored.', 'info');
  }, [showToast]);

  // NOTIFICATIONS
  const markAllRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => ({ ...a, read: true })),
    }));
    if (isCloudReady(state.user)) {
      markAllActivitiesReadDb(state.user.id);
    }
  }, [state.user]);

  const markActivityRead = useCallback(
    (id) => {
      setState((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (a.id === id ? { ...a, read: true } : a)),
      }));
      if (isCloudReady(state.user) && UUID_RE.test(id)) {
        markActivityReadDb(state.user.id, id);
      }
    },
    [state.user]
  );

  // FEEDBACK
  const submitFeedback = useCallback(
    (data) => {
      const entry = {
        id: uid('fb'),
        ...data,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        feedbacks: [entry, ...prev.feedbacks],
      }));
      if (isSupabaseConfigured && supabase) {
        createFeedbackDb(isCloudReady(state.user) ? state.user.id : null, data);
      }
      logActivity('support', `Feedback sent: ${data.subject}`, data.category);
      showToast('Thank you! Your feedback has been recorded.');
    },
    [state.user, logActivity, showToast]
  );

  // Load demo sample projects if user requests it from empty dashboard
  const loadDemoProjects = useCallback(() => {
    const now = new Date();
    const demoProjects = [
      {
        id: uid('prj'),
        name: '4-Bedroom Semi-Detached Duplex (Sample)',
        clientName: 'Sample Client',
        location: 'Lagos',
        projectType: 'Duplex / Terrace',
        status: 'In Progress',
        progress: 48,
        budget: 65000000,
        estimatedCost: 62400000,
        startDate: '2026-08-12',
        targetEndDate: '2027-04-30',
        description: 'Sample residential project illustrating budgeting, expenses, and progress tracking.',
        notes: 'Clearly labelled illustrative sample project. Replace or delete anytime.',
        isSample: true,
        expenses: [
          { id: uid('exp'), title: 'Substructure & Blinding Concrete', category: 'Foundation', amount: 8200000, date: '2026-09-05', notes: 'Sample entry' },
          { id: uid('exp'), title: 'Sandcrete Blocks (9" & 6")', category: 'Blockwork', amount: 4650000, date: '2026-10-12', notes: 'Sample entry' },
          { id: uid('exp'), title: 'Y12 & Y16 Reinforcement Bars', category: 'Concrete works', amount: 5900000, date: '2026-11-04', notes: 'Sample entry' },
          { id: uid('exp'), title: 'Site Labour & Supervision', category: 'Labour', amount: 3400000, date: '2026-12-01', notes: 'Sample entry' },
        ],
        history: [{ id: uid('h'), text: 'Sample project loaded for preview', date: now.toISOString() }],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: uid('prj'),
        name: 'Commercial Strip Plaza (Sample)',
        clientName: 'Sample Developer',
        location: 'Abuja (FCT)',
        projectType: 'Commercial Plaza',
        status: 'Planning',
        progress: 15,
        budget: 145000000,
        estimatedCost: 138500000,
        startDate: '2026-11-01',
        targetEndDate: '2027-11-30',
        description: 'Two-storey neighbourhood retail plaza — preliminary cost planning stage.',
        notes: 'Sample illustrative project.',
        isSample: true,
        expenses: [
          { id: uid('exp'), title: 'Soil Test & Topographic Survey', category: 'Site preparation', amount: 2100000, date: '2026-11-18', notes: 'Sample entry' },
        ],
        history: [{ id: uid('h'), text: 'Sample project loaded', date: now.toISOString() }],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ];
    setState((prev) => ({
      ...prev,
      projects: [...demoProjects, ...prev.projects],
    }));
    logActivity('project', 'Loaded sample projects', 'Clearly marked illustrative records added');
    showToast('Sample projects added (marked as Sample).');
  }, [logActivity, showToast]);

  const value = {
    user: state.user,
    projects: state.projects,
    estimates: state.estimates,
    calculations: state.calculations,
    materialPrices: state.materialPrices,
    activities: state.activities,
    feedbacks: state.feedbacks,
    settings: state.settings,
    isSupabaseConfigured,
    cloudSyncing,
    authLoading,
    activePage,
    selectedProjectId,
    activeCalculator,
    editingEstimateId,
    newProjectModalOpen,
    setNewProjectModalOpen,
    setSelectedProjectId,
    setActiveCalculator,
    setEditingEstimateId,
    navigate,
    toasts,
    showToast,
    dismissToast,
    logActivity,
    signIn,
    signUp,
    signInLocal,
    signOut,
    resetPassword,
    updateProfile,
    updateSettings,
    addProject,
    updateProject,
    deleteProject,
    addProjectExpense,
    deleteProjectExpense,
    saveEstimate,
    deleteEstimate,
    saveCalculation,
    deleteCalculation,
    clearCalculations,
    addMaterialPrice,
    updateMaterialPrice,
    deleteMaterialPrice,
    resetSamplePrices,
    markAllRead,
    markActivityRead,
    submitFeedback,
    loadDemoProjects,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
