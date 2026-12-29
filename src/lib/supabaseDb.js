// STRUCTURA Supabase PostgreSQL CRUD Layer
// Safely executes queries only when Supabase is configured and a user session is active.
// Maps cleanly between snake_case DB columns (supabase/schema.sql) and camelCase UI state.

import { supabase, isSupabaseConfigured } from './supabase';

export function isCloudReady(user) {
  return Boolean(isSupabaseConfigured && supabase && user?.id && !user.isDemo && !String(user.id).startsWith('local_') && !String(user.id).startsWith('usr_'));
}

// ---------- Mapping helpers ----------

function mapProjectFromDb(row, expenses = []) {
  return {
    id: row.id,
    name: row.name,
    clientName: row.client_name || '',
    location: row.location || 'Lagos',
    projectType: row.project_type || 'Residential Building',
    status: row.status || 'Planning',
    progress: Number(row.progress) || 0,
    budget: Number(row.budget) || 0,
    estimatedCost: Number(row.estimated_cost) || 0,
    startDate: row.start_date || '',
    targetEndDate: row.target_end_date || '',
    description: row.description || '',
    notes: row.notes || '',
    expenses: expenses.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category || 'Materials',
      amount: Number(e.amount) || 0,
      date: e.expense_date || '',
      notes: e.notes || '',
    })),
    history: [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEstimateFromDb(row) {
  return {
    id: row.id,
    projectId: row.project_id || '',
    projectName: row.project_name,
    location: row.location || 'Lagos',
    projectType: row.project_type || 'Residential Building',
    description: row.description || '',
    dimensions: row.dimensions || '',
    items: Array.isArray(row.items) ? row.items : [],
    allowances: row.allowances || {
      wastagePct: 5,
      labourPct: 18,
      transportPct: 4,
      contingencyPct: 10,
      otherExpenses: 0,
    },
    subtotal: Number(row.subtotal) || 0,
    grandTotal: Number(row.grand_total) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCalculationFromDb(row) {
  return {
    id: row.id,
    calculatorType: row.calculator_type,
    title: row.title,
    inputs: row.inputs || {},
    result: row.results || {},
    formula: row.formula || '',
    assumptions: row.assumptions || '',
    createdAt: row.created_at,
  };
}

function mapMaterialFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    unit: row.unit,
    price: Number(row.price) || 0,
    supplier: row.supplier || 'Manual Entry',
    location: row.location || 'Lagos',
    isSample: Boolean(row.is_sample),
    isVerified: Boolean(row.is_verified),
    history: Array.isArray(row.history) ? row.history : [],
    updatedAt: row.updated_at ? String(row.updated_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

function mapActivityFromDb(row) {
  return {
    id: row.id,
    type: row.type || 'system',
    title: row.title,
    detail: row.detail || '',
    read: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

// ---------- Initial Full Hydrate ----------

export async function fetchUserWorkspace(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return { error: 'Supabase not active' };

  const [
    profileRes,
    projectsRes,
    expensesRes,
    estimatesRes,
    calcsRes,
    pricesRes,
    activitiesRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('projects').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
    supabase.from('project_expenses').select('*').eq('user_id', userId).order('expense_date', { ascending: false }),
    supabase.from('estimates').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
    supabase.from('calculations').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('material_prices').select('*').or(`user_id.eq.${userId},is_sample.eq.true,is_verified.eq.true`).order('updated_at', { ascending: false }),
    supabase.from('activities').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(60),
  ]);

  const firstErr = [
    profileRes.error,
    projectsRes.error,
    expensesRes.error,
    estimatesRes.error,
    calcsRes.error,
    pricesRes.error,
    activitiesRes.error,
  ].find(Boolean);

  if (firstErr) return { error: firstErr.message };

  const expensesByProject = {};
  (expensesRes.data || []).forEach((exp) => {
    if (!expensesByProject[exp.project_id]) expensesByProject[exp.project_id] = [];
    expensesByProject[exp.project_id].push(exp);
  });

  return {
    data: {
      profile: profileRes.data || null,
      projects: (projectsRes.data || []).map((p) => mapProjectFromDb(p, expensesByProject[p.id] || [])),
      estimates: (estimatesRes.data || []).map(mapEstimateFromDb),
      calculations: (calcsRes.data || []).map(mapCalculationFromDb),
      materialPrices: (pricesRes.data || []).map(mapMaterialFromDb),
      activities: (activitiesRes.data || []).map(mapActivityFromDb),
    },
  };
}

// ---------- Profile & Settings ----------

export async function upsertProfileDb(userId, profile, settings) {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const payload = {
    id: userId,
    full_name: profile.fullName || '',
    role: profile.role || 'Civil Engineer / Quantity Surveyor',
    company: profile.company || '',
    phone: profile.phone || '',
    location: profile.location || 'Lagos, Nigeria',
    preferred_currency: settings?.currency || 'NGN',
    measurement_unit: settings?.unitSystem || 'metric',
    theme: settings?.theme || 'light',
    notifications: settings?.notifications || {},
    updated_at: new Date().toISOString(),
  };
  return supabase.from('profiles').upsert(payload);
}

// ---------- Projects ----------

export async function createProjectDb(userId, project) {
  return supabase
    .from('projects')
    .insert({
      user_id: userId,
      name: project.name,
      client_name: project.clientName || '',
      location: project.location || 'Lagos',
      project_type: project.projectType || 'Residential Building',
      status: project.status || 'Planning',
      progress: Number(project.progress) || 0,
      budget: Number(project.budget) || 0,
      estimated_cost: Number(project.estimatedCost) || 0,
      start_date: project.startDate || null,
      target_end_date: project.targetEndDate || null,
      description: project.description || '',
      notes: project.notes || '',
    })
    .select()
    .single();
}

export async function updateProjectDb(userId, projectId, updates) {
  const payload = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.clientName !== undefined) payload.client_name = updates.clientName;
  if (updates.location !== undefined) payload.location = updates.location;
  if (updates.projectType !== undefined) payload.project_type = updates.projectType;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.progress !== undefined) payload.progress = Number(updates.progress) || 0;
  if (updates.budget !== undefined) payload.budget = Number(updates.budget) || 0;
  if (updates.estimatedCost !== undefined) payload.estimated_cost = Number(updates.estimatedCost) || 0;
  if (updates.startDate !== undefined) payload.start_date = updates.startDate || null;
  if (updates.targetEndDate !== undefined) payload.target_end_date = updates.targetEndDate || null;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.notes !== undefined) payload.notes = updates.notes;

  return supabase.from('projects').update(payload).eq('id', projectId).eq('user_id', userId);
}

export async function deleteProjectDb(userId, projectId) {
  return supabase.from('projects').delete().eq('id', projectId).eq('user_id', userId);
}

// ---------- Project Expenses ----------

export async function createExpenseDb(userId, projectId, expense) {
  return supabase
    .from('project_expenses')
    .insert({
      user_id: userId,
      project_id: projectId,
      title: expense.title,
      category: expense.category || 'Materials',
      amount: Number(expense.amount) || 0,
      expense_date: expense.date || new Date().toISOString().slice(0, 10),
      notes: expense.notes || '',
    })
    .select()
    .single();
}

export async function deleteExpenseDb(userId, expenseId) {
  return supabase.from('project_expenses').delete().eq('id', expenseId).eq('user_id', userId);
}

// ---------- Estimates ----------

export async function saveEstimateDb(userId, estimate, isUuidId) {
  const payload = {
    user_id: userId,
    project_id: estimate.projectId || null,
    project_name: estimate.projectName,
    location: estimate.location || '',
    project_type: estimate.projectType || 'Residential Building',
    description: estimate.description || '',
    dimensions: estimate.dimensions || '',
    items: estimate.items || [],
    allowances: estimate.allowances || {},
    subtotal: Number(estimate.subtotal) || 0,
    grand_total: Number(estimate.grandTotal) || 0,
    updated_at: new Date().toISOString(),
  };

  if (isUuidId && estimate.id) {
    return supabase
      .from('estimates')
      .update(payload)
      .eq('id', estimate.id)
      .eq('user_id', userId)
      .select()
      .single();
  }
  return supabase.from('estimates').insert(payload).select().single();
}

export async function deleteEstimateDb(userId, estimateId) {
  return supabase.from('estimates').delete().eq('id', estimateId).eq('user_id', userId);
}

// ---------- Calculations ----------

export async function createCalculationDb(userId, calc) {
  return supabase
    .from('calculations')
    .insert({
      user_id: userId,
      calculator_type: calc.calculatorType,
      title: calc.title,
      inputs: calc.inputs || {},
      results: calc.result || {},
      formula: calc.formula || '',
      assumptions: calc.assumptions || '',
    })
    .select()
    .single();
}

export async function deleteCalculationDb(userId, calcId) {
  return supabase.from('calculations').delete().eq('id', calcId).eq('user_id', userId);
}

export async function clearCalculationsDb(userId) {
  return supabase.from('calculations').delete().eq('user_id', userId);
}

// ---------- Material Prices ----------

export async function createMaterialPriceDb(userId, item) {
  return supabase
    .from('material_prices')
    .insert({
      user_id: userId,
      name: item.name,
      category: item.category,
      unit: item.unit,
      price: Number(item.price) || 0,
      supplier: item.supplier || 'Manual Entry',
      location: item.location || 'Lagos',
      is_sample: false,
      is_verified: false,
      history: item.history || [],
    })
    .select()
    .single();
}

export async function updateMaterialPriceDb(userId, priceId, updates) {
  return supabase
    .from('material_prices')
    .update({
      name: updates.name,
      category: updates.category,
      unit: updates.unit,
      price: Number(updates.price),
      supplier: updates.supplier,
      location: updates.location,
      is_sample: false,
      history: updates.history,
      updated_at: new Date().toISOString(),
    })
    .eq('id', priceId)
    .eq('user_id', userId);
}

export async function deleteMaterialPriceDb(userId, priceId) {
  return supabase.from('material_prices').delete().eq('id', priceId).eq('user_id', userId);
}

// ---------- Activities / Notifications ----------

export async function createActivityDb(userId, entry) {
  return supabase
    .from('activities')
    .insert({
      user_id: userId,
      type: entry.type || 'system',
      title: entry.title,
      detail: entry.detail || '',
      is_read: false,
    })
    .select()
    .single();
}

export async function markActivityReadDb(userId, activityId) {
  return supabase.from('activities').update({ is_read: true }).eq('id', activityId).eq('user_id', userId);
}

export async function markAllActivitiesReadDb(userId) {
  return supabase.from('activities').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
}

// ---------- Feedback ----------

export async function createFeedbackDb(userId, data) {
  return supabase.from('feedback').insert({
    user_id: userId || null,
    name: data.name,
    email: data.email,
    category: data.category || 'General',
    subject: data.subject,
    message: data.message,
  });
}
