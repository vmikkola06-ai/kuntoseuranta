// ---------- Supabase-yhteys ----------
// Project URL ja anon-avain ovat turvallisia pitää selaimen koodissa:
// oikeuksien rajaus tehdään tietokannassa Row Level Securityllä (ks. supabase/schema.sql),
// ei tässä tiedostossa.

const SUPABASE_URL = 'https://nhwdxheacxkboaznptuu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5od2R4aGVhY3hrYm9hem5wdHV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU0MDQ2MTUsImV4cCI6MjEwMDk4MDYxNX0.-Cj5n9LUYLbBT294VkodzVH6-P-aWubU8QLDQG0FRH4';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------- Yleiset apufunktiot ----------

const DAYS = [
  { key: 'ma', label: 'Ma' },
  { key: 'ti', label: 'Ti' },
  { key: 'ke', label: 'Ke' },
  { key: 'to', label: 'To' },
  { key: 'pe', label: 'Pe' },
  { key: 'la', label: 'La' },
  { key: 'su', label: 'Su' },
];

const MEAL_SLOTS = [
  { key: 'aamiainen', label: 'Aamiainen' },
  { key: 'lounas', label: 'Lounas' },
  { key: 'paivallinen', label: 'Päivällinen' },
  { key: 'valipala', label: 'Välipala' },
];

const YLAKROPPA = [
  { name: 'Vinopenkki', sets: 2, reps: '6-8' },
  { name: 'Ylätalja', sets: 2, reps: '8-10' },
  { name: 'Peck Deck', sets: 2, reps: '8-10' },
  { name: 'Alasoutu / T-soutu vuorotellen', sets: 2, reps: '8-10' },
  { name: 'Ojentajapunnerrus taljassa', sets: 1, reps: '8-12' },
  { name: 'Vipunostot taljassa', sets: 3, reps: '10-14' },
  { name: 'Hauislaite', sets: 1, reps: '10-12' },
  { name: 'Vatsat', sets: 2, reps: '15-20' },
];

const ALAKROPPA_KADET = [
  { name: 'Hauislaite', sets: 2, reps: '8-12' },
  { name: 'Ojentajapunnerrus', sets: 2, reps: '8-12' },
  { name: 'Jalan koukistus', sets: 2, reps: '8-12' },
  { name: 'Pendulum Squat', sets: 2, reps: '6-10' },
  { name: 'Romanian Deadlift (RDL)', sets: 2, reps: '6-10' },
  { name: 'Jalan ojennus', sets: 2, reps: '6-10' },
  { name: 'Jalan loitonnus', sets: 2, reps: '8-12' },
  { name: 'Pohkeet', sets: 2, reps: '15-20' },
];

function dayProgram(day, exercises) {
  return exercises.map((ex, i) => ({ day, ...ex, position: i }));
}

const DEFAULT_PROGRAM = [
  ...dayProgram('ma', YLAKROPPA),
  ...dayProgram('ti', ALAKROPPA_KADET),
  ...dayProgram('to', YLAKROPPA),
  ...dayProgram('pe', ALAKROPPA_KADET),
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function dayLabel(key) {
  return DAYS.find(d => d.key === key)?.label || key;
}

function emptyProgramByDay() {
  const obj = {};
  DAYS.forEach(d => { obj[d.key] = []; });
  return obj;
}

function emptyMealPlan() {
  const plan = {};
  DAYS.forEach(d => {
    plan[d.key] = { aamiainen: '', lounas: '', paivallinen: '', valipala: '' };
  });
  return plan;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
const escapeAttr = escapeHtml;

function showAuthMessage(text, type) {
  const el = document.getElementById('authMessage');
  el.textContent = text;
  el.className = 'auth-message' + (type ? ` ${type}` : '');
}

// ---------- Tila (muistissa, ladataan Supabasesta kirjautumisen jälkeen) ----------

let currentUser = null;
const state = {
  program: emptyProgramByDay(),
  workoutLog: [],
  dietTargets: { kcal: 2200, protein: 150, carbs: 220, fat: 70 },
  mealPlan: emptyMealPlan(),
  foodLog: [],
  savedFoods: [],
  weightLog: [],
};

let selectedProgramDay = 'ma';
let selectedMealDay = 'ma';

// ---------- Autentikointi ----------

document.getElementById('signUpBtn').addEventListener('click', async () => {
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  if (!email || !password) return showAuthMessage('Täytä sähköposti ja salasana.', 'error');
  const { error } = await sb.auth.signUp({ email, password });
  if (error) return showAuthMessage(error.message, 'error');
  showAuthMessage('Tili luotu! Tarkista sähköpostisi ja vahvista tili, kirjaudu sitten sisään.', 'success');
});

document.getElementById('signInBtn').addEventListener('click', async () => {
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  if (!email || !password) return showAuthMessage('Täytä sähköposti ja salasana.', 'error');
  showAuthMessage('Kirjaudutaan...', '');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return showAuthMessage(error.message, 'error');
  showAuthMessage('', '');
});

document.getElementById('signOutBtn').addEventListener('click', async () => {
  await sb.auth.signOut();
});

document.getElementById('forgotPasswordBtn').addEventListener('click', async () => {
  const email = document.getElementById('authEmail').value.trim();
  if (!email) return showAuthMessage('Kirjoita ensin sähköpostisi yllä olevaan kenttään.', 'error');
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.href.split('#')[0],
  });
  if (error) return showAuthMessage(error.message, 'error');
  showAuthMessage('Tarkista sähköpostisi ja klikkaa palautuslinkkiä.', 'success');
});

document.getElementById('updatePasswordBtn').addEventListener('click', async () => {
  const password = document.getElementById('newPassword').value;
  const msgEl = document.getElementById('resetMessage');
  if (!password || password.length < 6) {
    msgEl.textContent = 'Salasanan pitää olla vähintään 6 merkkiä.';
    msgEl.className = 'auth-message error';
    return;
  }
  const { error } = await sb.auth.updateUser({ password });
  if (error) {
    msgEl.textContent = error.message;
    msgEl.className = 'auth-message error';
    return;
  }
  msgEl.textContent = '';
  showApp(currentUser);
});

let loadedForUserId = null;

function showApp(user) {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('appScreen').style.display = 'block';
  document.getElementById('currentUserEmail').textContent = user.email;
  // Supabase voi laukaista onAuthStateChangen useasti samalle käyttäjälle
  // (esim. token-päivitys) - ladataan data vain kerran per kirjautuminen,
  // ettei oletusohjelma tupla-asetu.
  if (loadedForUserId !== user.id) {
    loadedForUserId = user.id;
    loadEverything();
  }
}

function showLogin() {
  loadedForUserId = null;
  document.getElementById('appScreen').style.display = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('loginCard').style.display = 'flex';
  document.getElementById('resetPasswordCard').style.display = 'none';
}

function showResetPassword() {
  document.getElementById('appScreen').style.display = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('loginCard').style.display = 'none';
  document.getElementById('resetPasswordCard').style.display = 'flex';
}

sb.auth.onAuthStateChange((event, session) => {
  currentUser = session?.user ?? null;
  if (event === 'PASSWORD_RECOVERY') {
    showResetPassword();
  } else if (currentUser) {
    showApp(currentUser);
  } else {
    showLogin();
  }
});

// ---------- Välilehdet (ylätaso) ----------

document.getElementById('tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(btn.dataset.tab).classList.add('active');
});

// ---------- TREENI ----------

async function loadProgram() {
  const { data, error } = await sb.from('program_exercises').select('*').order('position', { ascending: true });
  if (error) { console.error(error); return; }
  if (data.length === 0) {
    await sb.from('program_exercises').insert(DEFAULT_PROGRAM);
    return loadProgram();
  }
  const byDay = emptyProgramByDay();
  data.forEach(ex => byDay[ex.day]?.push(ex));
  state.program = byDay;
}

function renderDayTabs() {
  const el = document.getElementById('dayTabs');
  el.innerHTML = '';
  DAYS.forEach(d => {
    const chip = document.createElement('button');
    chip.className = 'day-chip' + (d.key === selectedProgramDay ? ' active' : '');
    chip.textContent = d.label;
    chip.addEventListener('click', () => {
      selectedProgramDay = d.key;
      renderDayTabs();
      renderProgramEditor();
    });
    el.appendChild(chip);
  });
}

function renderProgramEditor() {
  const el = document.getElementById('programEditor');
  const exercises = state.program[selectedProgramDay] || [];
  el.innerHTML = '';
  if (exercises.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei liikkeitä tälle päivälle. Lisää liike alta.</div>';
  }
  exercises.forEach(ex => {
    const row = document.createElement('div');
    row.className = 'exercise-row';
    row.innerHTML = `
      <input type="text" value="${escapeAttr(ex.name)}" data-field="name">
      <input type="number" value="${ex.sets}" min="1" data-field="sets" title="Sarjat">
      <input type="text" value="${escapeAttr(ex.reps)}" data-field="reps" title="Toistot (esim. 8 tai 6-8)">
      <button class="btn danger" data-action="remove">Poista</button>
    `;
    row.querySelector('[data-field="name"]').addEventListener('change', async (e) => {
      await sb.from('program_exercises').update({ name: e.target.value }).eq('id', ex.id);
      ex.name = e.target.value;
      refreshLogDaySelect();
      renderLogExercises();
    });
    row.querySelector('[data-field="sets"]').addEventListener('change', async (e) => {
      const sets = Number(e.target.value) || 1;
      await sb.from('program_exercises').update({ sets }).eq('id', ex.id);
      ex.sets = sets;
    });
    row.querySelector('[data-field="reps"]').addEventListener('change', async (e) => {
      const reps = e.target.value.trim() || '10';
      await sb.from('program_exercises').update({ reps }).eq('id', ex.id);
      ex.reps = reps;
    });
    row.querySelector('[data-action="remove"]').addEventListener('click', async () => {
      await sb.from('program_exercises').delete().eq('id', ex.id);
      state.program[selectedProgramDay] = exercises.filter(x => x.id !== ex.id);
      renderProgramEditor();
      renderLogExercises();
    });
    el.appendChild(row);
  });
}

document.getElementById('addExerciseBtn').addEventListener('click', async () => {
  const exercises = state.program[selectedProgramDay] || [];
  const position = exercises.length;
  const { data, error } = await sb.from('program_exercises')
    .insert({ day: selectedProgramDay, name: 'Uusi liike', sets: 3, reps: '10', position })
    .select().single();
  if (error) { console.error(error); return; }
  if (!state.program[selectedProgramDay]) state.program[selectedProgramDay] = [];
  state.program[selectedProgramDay].push(data);
  renderProgramEditor();
});

function refreshLogDaySelect() {
  const sel = document.getElementById('logDay');
  const prev = sel.value || selectedProgramDay;
  sel.innerHTML = DAYS.map(d => `<option value="${d.key}">${d.label}</option>`).join('');
  sel.value = DAYS.some(d => d.key === prev) ? prev : 'ma';
}

function renderLogExercises() {
  const day = document.getElementById('logDay').value;
  const exercises = state.program[day] || [];
  const el = document.getElementById('logExercises');
  el.innerHTML = '';
  if (exercises.length === 0) {
    el.innerHTML = '<div class="empty-state">Tälle päivälle ei ole ohjelmoitu liikkeitä.</div>';
    return;
  }
  exercises.forEach(ex => {
    const row = document.createElement('div');
    row.className = 'log-exercise';
    row.dataset.exerciseName = ex.name;
    row.innerHTML = `
      <div class="name">${escapeHtml(ex.name)} <span class="target">(tavoite ${ex.sets} x ${ex.reps})</span></div>
      <div class="form-row compact-row">
        <label>Paino (kg)<input type="number" step="0.5" min="0" data-field="weight"></label>
        <label>Toistot<input type="number" min="0" data-field="reps"></label>
        <label>Sarjat<input type="number" min="0" data-field="sets" value="${ex.sets}"></label>
      </div>
    `;
    el.appendChild(row);
  });
}

document.getElementById('logDay').addEventListener('change', renderLogExercises);

document.getElementById('saveWorkoutLogBtn').addEventListener('click', async () => {
  const day = document.getElementById('logDay').value;
  const date = document.getElementById('logDate').value || todayISO();
  const rows = document.querySelectorAll('#logExercises .log-exercise');
  const entries = [];
  rows.forEach(row => {
    const weight = row.querySelector('[data-field="weight"]').value;
    const reps = row.querySelector('[data-field="reps"]').value;
    const sets = row.querySelector('[data-field="sets"]').value;
    entries.push({
      name: row.dataset.exerciseName,
      weight: weight ? Number(weight) : null,
      reps: reps ? Number(reps) : null,
      sets: sets ? Number(sets) : null,
    });
  });
  if (entries.length === 0) return;

  const { data: log, error } = await sb.from('workout_logs').insert({ log_date: date, day }).select().single();
  if (error) { console.error(error); return; }
  const entryRows = entries.map(e => ({ workout_log_id: log.id, name: e.name, weight: e.weight, reps: e.reps, sets: e.sets }));
  await sb.from('workout_log_entries').insert(entryRows);

  await loadWorkoutLog();
  renderWorkoutHistory();
});

async function loadWorkoutLog() {
  const { data, error } = await sb
    .from('workout_logs')
    .select('*, workout_log_entries(*)')
    .order('log_date', { ascending: false });
  if (error) { console.error(error); return; }
  state.workoutLog = data;
}

function renderWorkoutHistory() {
  const el = document.getElementById('workoutHistory');
  el.innerHTML = '';
  if (state.workoutLog.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei vielä kirjattuja treenejä.</div>';
    return;
  }
  state.workoutLog.forEach(entry => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const list = entry.workout_log_entries.map(ex =>
      `<li>${escapeHtml(ex.name)}: ${ex.sets ?? '-'} x ${ex.reps ?? '-'}${ex.weight ? ` @ ${ex.weight} kg` : ''}</li>`
    ).join('');
    item.innerHTML = `
      <div class="row">
        <strong>${formatDate(entry.log_date)} — ${dayLabel(entry.day)}</strong>
        <button class="btn danger" data-action="remove">Poista</button>
      </div>
      <ul>${list}</ul>
    `;
    item.querySelector('[data-action="remove"]').addEventListener('click', async () => {
      await sb.from('workout_logs').delete().eq('id', entry.id);
      state.workoutLog = state.workoutLog.filter(e => e.id !== entry.id);
      renderWorkoutHistory();
    });
    el.appendChild(item);
  });
}

// ---------- RUOKAVALIO ----------

async function loadDietTargets() {
  let { data } = await sb.from('diet_targets').select('*').maybeSingle();
  if (!data) {
    const { data: inserted } = await sb.from('diet_targets').insert({}).select().single();
    data = inserted;
  }
  state.dietTargets = data;
}

function renderTargets() {
  document.getElementById('targetKcal').value = state.dietTargets.kcal;
  document.getElementById('targetProtein').value = state.dietTargets.protein;
  document.getElementById('targetCarbs').value = state.dietTargets.carbs;
  document.getElementById('targetFat').value = state.dietTargets.fat;
}

document.getElementById('saveTargetsBtn').addEventListener('click', async () => {
  const targets = {
    kcal: Number(document.getElementById('targetKcal').value) || 0,
    protein: Number(document.getElementById('targetProtein').value) || 0,
    carbs: Number(document.getElementById('targetCarbs').value) || 0,
    fat: Number(document.getElementById('targetFat').value) || 0,
  };
  await sb.from('diet_targets').update(targets).eq('user_id', currentUser.id);
  state.dietTargets = targets;
  renderMacroProgress();
});

async function loadMealPlan() {
  const { data, error } = await sb.from('meal_plan').select('*');
  if (error) { console.error(error); return; }
  const plan = emptyMealPlan();
  data.forEach(row => {
    if (plan[row.day]) plan[row.day][row.slot] = row.text;
  });
  state.mealPlan = plan;
}

function renderMealDayTabs() {
  const el = document.getElementById('mealDayTabs');
  el.innerHTML = '';
  DAYS.forEach(d => {
    const chip = document.createElement('button');
    chip.className = 'day-chip' + (d.key === selectedMealDay ? ' active' : '');
    chip.textContent = d.label;
    chip.addEventListener('click', () => {
      selectedMealDay = d.key;
      renderMealDayTabs();
      renderMealPlanEditor();
    });
    el.appendChild(chip);
  });
}

function renderMealPlanEditor() {
  const el = document.getElementById('mealPlanEditor');
  const plan = state.mealPlan[selectedMealDay];
  el.innerHTML = '';
  MEAL_SLOTS.forEach(slot => {
    const wrap = document.createElement('label');
    wrap.style.display = 'block';
    wrap.style.marginBottom = '8px';
    wrap.innerHTML = `${slot.label}<input type="text" data-slot="${slot.key}" value="${escapeAttr(plan[slot.key] || '')}" placeholder="Esim. Kaurapuuro ja rahka" style="width:100%;margin-top:4px;">`;
    wrap.querySelector('input').addEventListener('change', async (e) => {
      const text = e.target.value;
      state.mealPlan[selectedMealDay][slot.key] = text;
      await sb.from('meal_plan').upsert(
        { day: selectedMealDay, slot: slot.key, text },
        { onConflict: 'user_id,day,slot' }
      );
    });
    el.appendChild(wrap);
  });
}

document.getElementById('addFoodBtn').addEventListener('click', async () => {
  const name = document.getElementById('foodName').value.trim();
  if (!name) return;
  const date = document.getElementById('diaryDate').value || todayISO();
  const entry = {
    log_date: date,
    name,
    kcal: Number(document.getElementById('foodKcal').value) || 0,
    protein: Number(document.getElementById('foodProtein').value) || 0,
    carbs: Number(document.getElementById('foodCarbs').value) || 0,
    fat: Number(document.getElementById('foodFat').value) || 0,
  };
  const { error } = await sb.from('food_log').insert(entry);
  if (error) { console.error(error); return; }
  ['foodName', 'foodKcal', 'foodProtein', 'foodCarbs', 'foodFat'].forEach(id => document.getElementById(id).value = '');
  await loadFoodDiary();
  renderFoodDiary();
});

document.getElementById('saveFoodBtn').addEventListener('click', async () => {
  const name = document.getElementById('foodName').value.trim();
  if (!name) return;
  const entry = {
    name,
    kcal: Number(document.getElementById('foodKcal').value) || 0,
    protein: Number(document.getElementById('foodProtein').value) || 0,
    carbs: Number(document.getElementById('foodCarbs').value) || 0,
    fat: Number(document.getElementById('foodFat').value) || 0,
  };
  const { error } = await sb.from('saved_foods').insert(entry);
  if (error) { console.error(error); return; }
  await loadSavedFoods();
  renderSavedFoods();
});

document.getElementById('diaryDate').addEventListener('change', async () => {
  await loadFoodDiary();
  renderFoodDiary();
});

async function loadSavedFoods() {
  const { data, error } = await sb.from('saved_foods').select('*').order('created_at', { ascending: true });
  if (error) { console.error(error); return; }
  state.savedFoods = data;
}

function renderSavedFoods() {
  const el = document.getElementById('savedFoodsList');
  el.innerHTML = '';
  if (state.savedFoods.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei vielä tallennettuja ruokia. Täytä lomake alla ja paina "☆ Tallenna omiin".</div>';
    return;
  }
  state.savedFoods.forEach(f => {
    const chip = document.createElement('div');
    chip.className = 'food-chip';
    chip.innerHTML = `
      <button class="add" title="Lisää päivään">+</button>
      <span>${escapeHtml(f.name)} <span class="kcal">${f.kcal} kcal</span></span>
      <button class="remove" title="Poista omista ruoista">×</button>
    `;
    chip.querySelector('.add').addEventListener('click', async () => {
      const date = document.getElementById('diaryDate').value || todayISO();
      await sb.from('food_log').insert({
        log_date: date, name: f.name, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat,
      });
      await loadFoodDiary();
      renderFoodDiary();
    });
    chip.querySelector('.remove').addEventListener('click', async () => {
      await sb.from('saved_foods').delete().eq('id', f.id);
      state.savedFoods = state.savedFoods.filter(x => x.id !== f.id);
      renderSavedFoods();
    });
    el.appendChild(chip);
  });
}

async function loadFoodDiary() {
  const date = document.getElementById('diaryDate').value || todayISO();
  const { data, error } = await sb.from('food_log').select('*').eq('log_date', date).order('created_at', { ascending: true });
  if (error) { console.error(error); return; }
  state.foodLog = data;
}

function renderFoodDiary() {
  const el = document.getElementById('foodDiaryList');
  el.innerHTML = '';
  if (state.foodLog.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei kirjattuja aterioita tälle päivälle.</div>';
  }
  state.foodLog.forEach(f => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="row">
        <span>${escapeHtml(f.name)}</span>
        <button class="btn danger" data-action="remove">Poista</button>
      </div>
      <div class="meta">${f.kcal} kcal · P ${f.protein} g · H ${f.carbs} g · R ${f.fat} g</div>
    `;
    item.querySelector('[data-action="remove"]').addEventListener('click', async () => {
      await sb.from('food_log').delete().eq('id', f.id);
      state.foodLog = state.foodLog.filter(e => e.id !== f.id);
      renderFoodDiary();
      renderMacroProgress();
    });
    el.appendChild(item);
  });
  renderMacroProgress();
}

function renderMacroProgress() {
  const totals = state.foodLog.reduce((acc, f) => {
    acc.kcal += f.kcal; acc.protein += f.protein; acc.carbs += f.carbs; acc.fat += f.fat;
    return acc;
  }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });

  const el = document.getElementById('macroProgress');
  const targets = state.dietTargets;
  const rows = [
    { label: 'Kalorit', value: totals.kcal, target: targets.kcal, unit: 'kcal' },
    { label: 'Proteiini', value: totals.protein, target: targets.protein, unit: 'g' },
    { label: 'Hiilihydraatit', value: totals.carbs, target: targets.carbs, unit: 'g' },
    { label: 'Rasva', value: totals.fat, target: targets.fat, unit: 'g' },
  ];
  el.innerHTML = rows.map(r => {
    const pct = r.target > 0 ? Math.min(100, (r.value / r.target) * 100) : 0;
    const over = r.target > 0 && r.value > r.target;
    return `
      <div>
        <div class="macro-bar-label"><span>${r.label}</span><span>${r.value} / ${r.target} ${r.unit}</span></div>
        <div class="macro-bar-track"><div class="macro-bar-fill${over ? ' over' : ''}" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');
}

// ---------- PAINO ----------

document.getElementById('addWeightBtn').addEventListener('click', async () => {
  const date = document.getElementById('weightDate').value || todayISO();
  const value = Number(document.getElementById('weightValue').value);
  if (!value) return;
  const note = document.getElementById('weightNote').value.trim();
  const { error } = await sb.from('weight_log').insert({ log_date: date, weight: value, note: note || null });
  if (error) { console.error(error); return; }
  document.getElementById('weightValue').value = '';
  document.getElementById('weightNote').value = '';
  await loadWeightLog();
  renderWeightSection();
});

async function loadWeightLog() {
  const { data, error } = await sb.from('weight_log').select('*').order('log_date', { ascending: true });
  if (error) { console.error(error); return; }
  state.weightLog = data;
}

function renderWeightHistory() {
  const el = document.getElementById('weightHistory');
  const sorted = [...state.weightLog].sort((a, b) => b.log_date.localeCompare(a.log_date));
  el.innerHTML = '';
  if (sorted.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei vielä painomerkintöjä.</div>';
    return;
  }
  sorted.forEach(w => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="row">
        <span><strong>${w.weight} kg</strong> — ${formatDate(w.log_date)}${w.note ? ` · ${escapeHtml(w.note)}` : ''}</span>
        <button class="btn danger" data-action="remove">Poista</button>
      </div>
    `;
    item.querySelector('[data-action="remove"]').addEventListener('click', async () => {
      await sb.from('weight_log').delete().eq('id', w.id);
      state.weightLog = state.weightLog.filter(e => e.id !== w.id);
      renderWeightSection();
    });
    el.appendChild(item);
  });
}

function renderWeightStats() {
  const el = document.getElementById('weightStats');
  const sorted = state.weightLog;
  if (sorted.length === 0) {
    el.innerHTML = '';
    return;
  }
  const latest = sorted[sorted.length - 1];
  const first = sorted[0];
  const diff = (latest.weight - first.weight).toFixed(1);
  const sign = diff > 0 ? '+' : '';
  el.innerHTML = `
    <div><strong>${latest.weight} kg</strong>Viimeisin</div>
    <div><strong>${sign}${diff} kg</strong>Muutos alusta</div>
    <div><strong>${sorted.length}</strong>Merkintää</div>
  `;
}

function renderWeightChart() {
  const canvas = document.getElementById('weightChart');
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const sorted = state.weightLog;
  if (sorted.length < 2) {
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-muted') || '#999';
    ctx.font = '13px sans-serif';
    ctx.fillText('Lisää vähintään kaksi merkintää nähdäksesi kaavion', 16, h / 2);
    return;
  }

  const padding = 30;
  const weights = sorted.map(s => s.weight);
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const range = max - min || 1;

  const x = (i) => padding + (i / (sorted.length - 1)) * (w - padding * 2);
  const y = (val) => h - padding - ((val - min) / range) * (h - padding * 2);

  ctx.strokeStyle = getComputedStyle(document.getElementById('weight')).getPropertyValue('--accent') || '#0d9488';
  ctx.lineWidth = 2;
  ctx.beginPath();
  sorted.forEach((s, i) => {
    const px = x(i), py = y(s.weight);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();

  ctx.fillStyle = ctx.strokeStyle;
  sorted.forEach((s, i) => {
    ctx.beginPath();
    ctx.arc(x(i), y(s.weight), 3, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#9aa1ac';
  ctx.font = '11px sans-serif';
  ctx.fillText(`${max} kg`, 4, padding);
  ctx.fillText(`${min} kg`, 4, h - padding + 4);
}

function renderWeightSection() {
  renderWeightHistory();
  renderWeightStats();
  renderWeightChart();
}

// ---------- Alustus kirjautumisen jälkeen ----------

async function loadEverything() {
  document.getElementById('logDate').value = todayISO();
  document.getElementById('diaryDate').value = todayISO();
  document.getElementById('weightDate').value = todayISO();

  await loadProgram();
  renderDayTabs();
  renderProgramEditor();
  refreshLogDaySelect();
  renderLogExercises();
  await loadWorkoutLog();
  renderWorkoutHistory();

  await loadDietTargets();
  renderTargets();
  await loadMealPlan();
  renderMealDayTabs();
  renderMealPlanEditor();
  await loadSavedFoods();
  renderSavedFoods();
  await loadFoodDiary();
  renderFoodDiary();

  await loadWeightLog();
  renderWeightSection();
}
