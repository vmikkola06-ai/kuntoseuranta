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

function uid() {
  return (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)) + Date.now().toString(36);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function dayLabel(key) {
  return DAYS.find(d => d.key === key)?.label || key;
}

// ---------- Oletusdata ----------

function defaultProgram() {
  return {
    ma: [
      { id: uid(), name: 'Penkkipunnerrus', sets: 4, reps: 8 },
      { id: uid(), name: 'Pystypunnerrus', sets: 3, reps: 10 },
      { id: uid(), name: 'Dippi', sets: 3, reps: 10 },
    ],
    ti: [],
    ke: [
      { id: uid(), name: 'Leuanveto', sets: 4, reps: 8 },
      { id: uid(), name: 'Soutu taljassa', sets: 3, reps: 10 },
      { id: uid(), name: 'Hauiskääntö', sets: 3, reps: 12 },
    ],
    to: [],
    pe: [
      { id: uid(), name: 'Kyykky', sets: 4, reps: 6 },
      { id: uid(), name: 'Maastaveto', sets: 3, reps: 6 },
      { id: uid(), name: 'Pohjenousu', sets: 3, reps: 15 },
    ],
    la: [],
    su: [],
  };
}

function defaultMealPlan() {
  const plan = {};
  DAYS.forEach(d => {
    plan[d.key] = { aamiainen: '', lounas: '', paivallinen: '', valipala: '' };
  });
  return plan;
}

// ---------- Tila ----------

const state = {
  program: load('kt_program', defaultProgram()),
  workoutLog: load('kt_workoutLog', []),
  dietTargets: load('kt_dietTargets', { kcal: 2200, protein: 150, carbs: 220, fat: 70 }),
  mealPlan: load('kt_mealPlan', defaultMealPlan()),
  foodLog: load('kt_foodLog', []),
  weightLog: load('kt_weightLog', []),
};

let selectedProgramDay = 'ma';
let selectedMealDay = 'ma';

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
      <input type="number" value="${ex.reps}" min="1" data-field="reps" title="Toistot">
      <button class="btn danger" data-action="remove">Poista</button>
    `;
    row.querySelector('[data-field="name"]').addEventListener('input', (e) => {
      ex.name = e.target.value;
      save('kt_program', state.program);
      refreshLogDaySelect();
    });
    row.querySelector('[data-field="sets"]').addEventListener('input', (e) => {
      ex.sets = Number(e.target.value) || 1;
      save('kt_program', state.program);
    });
    row.querySelector('[data-field="reps"]').addEventListener('input', (e) => {
      ex.reps = Number(e.target.value) || 1;
      save('kt_program', state.program);
    });
    row.querySelector('[data-action="remove"]').addEventListener('click', () => {
      state.program[selectedProgramDay] = exercises.filter(x => x.id !== ex.id);
      save('kt_program', state.program);
      renderProgramEditor();
      renderLogExercises();
    });
    el.appendChild(row);
  });
}

document.getElementById('addExerciseBtn').addEventListener('click', () => {
  if (!state.program[selectedProgramDay]) state.program[selectedProgramDay] = [];
  state.program[selectedProgramDay].push({ id: uid(), name: 'Uusi liike', sets: 3, reps: 10 });
  save('kt_program', state.program);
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
    row.dataset.exerciseId = ex.id;
    row.dataset.exerciseName = ex.name;
    row.innerHTML = `
      <div class="name">${escapeHtml(ex.name)} <span class="target">(tavoite ${ex.sets} x ${ex.reps})</span></div>
      <div class="form-row">
        <label>Paino (kg)<input type="number" step="0.5" min="0" data-field="weight"></label>
        <label>Toistot<input type="number" min="0" data-field="reps" value="${ex.reps}"></label>
        <label>Sarjat<input type="number" min="0" data-field="sets" value="${ex.sets}"></label>
      </div>
    `;
    el.appendChild(row);
  });
}

document.getElementById('logDay').addEventListener('change', renderLogExercises);

document.getElementById('saveWorkoutLogBtn').addEventListener('click', () => {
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
  state.workoutLog.unshift({ id: uid(), date, day, entries });
  save('kt_workoutLog', state.workoutLog);
  renderWorkoutHistory();
});

function renderWorkoutHistory() {
  const el = document.getElementById('workoutHistory');
  el.innerHTML = '';
  const sorted = [...state.workoutLog].sort((a, b) => b.date.localeCompare(a.date));
  if (sorted.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei vielä kirjattuja treenejä.</div>';
    return;
  }
  sorted.forEach(entry => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const list = entry.entries.map(ex =>
      `<li>${escapeHtml(ex.name)}: ${ex.sets ?? '-'} x ${ex.reps ?? '-'}${ex.weight ? ` @ ${ex.weight} kg` : ''}</li>`
    ).join('');
    item.innerHTML = `
      <div class="row">
        <strong>${formatDate(entry.date)} — ${dayLabel(entry.day)}</strong>
        <button class="btn danger" data-action="remove">Poista</button>
      </div>
      <ul>${list}</ul>
    `;
    item.querySelector('[data-action="remove"]').addEventListener('click', () => {
      state.workoutLog = state.workoutLog.filter(e => e.id !== entry.id);
      save('kt_workoutLog', state.workoutLog);
      renderWorkoutHistory();
    });
    el.appendChild(item);
  });
}

// ---------- RUOKAVALIO ----------

function renderTargets() {
  document.getElementById('targetKcal').value = state.dietTargets.kcal;
  document.getElementById('targetProtein').value = state.dietTargets.protein;
  document.getElementById('targetCarbs').value = state.dietTargets.carbs;
  document.getElementById('targetFat').value = state.dietTargets.fat;
}

document.getElementById('saveTargetsBtn').addEventListener('click', () => {
  state.dietTargets = {
    kcal: Number(document.getElementById('targetKcal').value) || 0,
    protein: Number(document.getElementById('targetProtein').value) || 0,
    carbs: Number(document.getElementById('targetCarbs').value) || 0,
    fat: Number(document.getElementById('targetFat').value) || 0,
  };
  save('kt_dietTargets', state.dietTargets);
  renderMacroProgress();
});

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
    wrap.querySelector('input').addEventListener('input', (e) => {
      state.mealPlan[selectedMealDay][slot.key] = e.target.value;
      save('kt_mealPlan', state.mealPlan);
    });
    el.appendChild(wrap);
  });
}

document.getElementById('addFoodBtn').addEventListener('click', () => {
  const name = document.getElementById('foodName').value.trim();
  if (!name) return;
  const date = document.getElementById('diaryDate').value || todayISO();
  const entry = {
    id: uid(),
    date,
    name,
    kcal: Number(document.getElementById('foodKcal').value) || 0,
    protein: Number(document.getElementById('foodProtein').value) || 0,
    carbs: Number(document.getElementById('foodCarbs').value) || 0,
    fat: Number(document.getElementById('foodFat').value) || 0,
  };
  state.foodLog.push(entry);
  save('kt_foodLog', state.foodLog);
  ['foodName', 'foodKcal', 'foodProtein', 'foodCarbs', 'foodFat'].forEach(id => document.getElementById(id).value = '');
  renderFoodDiary();
});

document.getElementById('diaryDate').addEventListener('change', renderFoodDiary);

function renderFoodDiary() {
  const date = document.getElementById('diaryDate').value || todayISO();
  const el = document.getElementById('foodDiaryList');
  const entries = state.foodLog.filter(f => f.date === date);
  el.innerHTML = '';
  if (entries.length === 0) {
    el.innerHTML = '<div class="empty-state">Ei kirjattuja aterioita tälle päivälle.</div>';
  }
  entries.forEach(f => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div class="row">
        <span>${escapeHtml(f.name)}</span>
        <button class="btn danger" data-action="remove">Poista</button>
      </div>
      <div class="meta">${f.kcal} kcal · P ${f.protein} g · H ${f.carbs} g · R ${f.fat} g</div>
    `;
    item.querySelector('[data-action="remove"]').addEventListener('click', () => {
      state.foodLog = state.foodLog.filter(e => e.id !== f.id);
      save('kt_foodLog', state.foodLog);
      renderFoodDiary();
    });
    el.appendChild(item);
  });
  renderMacroProgress();
}

function renderMacroProgress() {
  const date = document.getElementById('diaryDate').value || todayISO();
  const entries = state.foodLog.filter(f => f.date === date);
  const totals = entries.reduce((acc, f) => {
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

document.getElementById('addWeightBtn').addEventListener('click', () => {
  const date = document.getElementById('weightDate').value || todayISO();
  const value = Number(document.getElementById('weightValue').value);
  if (!value) return;
  const note = document.getElementById('weightNote').value.trim();
  state.weightLog.push({ id: uid(), date, weight: value, note });
  save('kt_weightLog', state.weightLog);
  document.getElementById('weightValue').value = '';
  document.getElementById('weightNote').value = '';
  renderWeightSection();
});

function renderWeightHistory() {
  const el = document.getElementById('weightHistory');
  const sorted = [...state.weightLog].sort((a, b) => b.date.localeCompare(a.date));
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
        <span><strong>${w.weight} kg</strong> — ${formatDate(w.date)}${w.note ? ` · ${escapeHtml(w.note)}` : ''}</span>
        <button class="btn danger" data-action="remove">Poista</button>
      </div>
    `;
    item.querySelector('[data-action="remove"]').addEventListener('click', () => {
      state.weightLog = state.weightLog.filter(e => e.id !== w.id);
      save('kt_weightLog', state.weightLog);
      renderWeightSection();
    });
    el.appendChild(item);
  });
}

function renderWeightStats() {
  const el = document.getElementById('weightStats');
  const sorted = [...state.weightLog].sort((a, b) => a.date.localeCompare(b.date));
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

  const sorted = [...state.weightLog].sort((a, b) => a.date.localeCompare(b.date));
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

  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--accent') || '#2563eb';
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

// ---------- Turvallinen HTML-escape ----------

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function escapeAttr(str) {
  return escapeHtml(str);
}

// ---------- Alustus ----------

function init() {
  document.getElementById('logDate').value = todayISO();
  document.getElementById('diaryDate').value = todayISO();
  document.getElementById('weightDate').value = todayISO();

  renderDayTabs();
  renderProgramEditor();
  refreshLogDaySelect();
  renderLogExercises();
  renderWorkoutHistory();

  renderTargets();
  renderMealDayTabs();
  renderMealPlanEditor();
  renderFoodDiary();

  renderWeightSection();
}

init();
