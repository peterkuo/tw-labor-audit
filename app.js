'use strict';

(function () {
  const el = id => document.getElementById(id);
  const storageLangKey = 'tw-labor-audit.language';
  const storageStateKey = 'tw-labor-audit.state.v1';
  const calcEngine = CalculatorKit.createCalculatorEngine(CalculatorDescriptor);
  const bigToNum = v => Number(typeof v === 'bigint' ? v : BigInt(v || 0));
  const evalDateForYear = year => year === '2026' ? '2026-06-01' : '2027-01-01';

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndoBtn = el('toastUndoBtn');

  let toastTimer = 0;
  let undoCallback = null;
  let currentLang = 'en';

  function showToast(message, durationMs = 2000, onUndo = null) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    undoCallback = typeof onUndo === 'function' ? onUndo : null;
    toastText.textContent = String(message ?? '');
    if (toastUndoBtn) {
      toastUndoBtn.hidden = !undoCallback;
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      hideToast();
    }, durationMs);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    undoCallback = null;
    if (toastUndoBtn) toastUndoBtn.hidden = true;
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  if (toastUndoBtn) {
    toastUndoBtn.onclick = () => {
      const fn = undoCallback;
      hideToast();
      if (fn) fn();
    };
  }

  // Global error escape hatch
  function handleFatalError() {
    const box = el('errorFallback');
    if (!box) return;
    const t = messages[currentLang] || messages.en;
    box.textContent = t.errorFallback || 'Something went wrong. Please reload or reset.';
    box.hidden = false;
  }
  window.addEventListener('error', handleFatalError);
  window.addEventListener('unhandledrejection', handleFatalError);

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function defaultState() {
    const today = todayIso();
    return {
      schemaVersion: 1,
      lawYear: '2027',
      activeTab: 'overtime',
      payType: 'monthly',
      monthlyWage: 36000,
      hourlyWage: 200,
      dayType: 'weekday',
      otHours: 2,
      multiplierMode: 'exact',
      paidAmount: '',
      otLog: [],
      startDate: '2024-03-15',
      endDate: today,
      usedDays: 7,
      avgWage: 36000,
      avgWageCustom: false,
      noticeDate: today
    };
  }

  function sanitizeState(raw) {
    const def = defaultState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;
    const s = { ...def };
    if (raw.lawYear === '2026' || raw.lawYear === '2027') s.lawYear = raw.lawYear;
    if (['overtime', 'leave', 'severance'].includes(raw.activeTab)) s.activeTab = raw.activeTab;
    if (raw.payType === 'hourly' || raw.payType === 'monthly') s.payType = raw.payType;
    if (Number.isFinite(Number(raw.monthlyWage)) && Number(raw.monthlyWage) >= 0) s.monthlyWage = Number(raw.monthlyWage);
    if (Number.isFinite(Number(raw.hourlyWage)) && Number(raw.hourlyWage) >= 0) s.hourlyWage = Number(raw.hourlyWage);
    if (['weekday', 'restday', 'holiday'].includes(raw.dayType)) s.dayType = raw.dayType;
    if (Number.isFinite(Number(raw.otHours)) && Number(raw.otHours) >= 0 && Number(raw.otHours) <= 24) s.otHours = Number(raw.otHours);
    if (raw.multiplierMode === 'exact' || raw.multiplierMode === 'decimal') s.multiplierMode = raw.multiplierMode;
    else if (Object.hasOwn(raw, 'schemaVersion')) s.multiplierMode = 'exact';
    if (raw.paidAmount !== undefined && raw.paidAmount !== null && String(raw.paidAmount).trim() !== '' && Number.isFinite(Number(raw.paidAmount))) {
      s.paidAmount = String(Math.max(0, Number(raw.paidAmount)));
    }
    if (Array.isArray(raw.otLog)) {
      s.otLog = raw.otLog.filter(item =>
        item && typeof item === 'object' &&
        ['weekday', 'restday', 'holiday'].includes(item.dayType) &&
        Number.isFinite(Number(item.hours)) && Number(item.hours) > 0 &&
        Number.isFinite(Number(item.totalPay)) && Number(item.totalPay) >= 0
      ).map((item, index) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id : 'legacy-' + index,
        dayType: item.dayType,
        hours: Number(item.hours),
        multiplierMode: item.multiplierMode === 'exact' ? 'exact' : 'decimal',
        totalPay: Math.round(Number(item.totalPay))
      }));
    }
    if (typeof raw.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)) s.startDate = raw.startDate;
    if (typeof raw.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate)) s.endDate = raw.endDate;
    if (Number.isFinite(Number(raw.usedDays)) && Number(raw.usedDays) >= 0) s.usedDays = Number(raw.usedDays);
    if (typeof raw.avgWageCustom === 'boolean') s.avgWageCustom = raw.avgWageCustom;
    if (Number.isFinite(Number(raw.avgWage)) && Number(raw.avgWage) >= 0) s.avgWage = Number(raw.avgWage);
    if (!s.avgWageCustom) s.avgWage = s.monthlyWage;
    if (typeof raw.noticeDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.noticeDate)) s.noticeDate = raw.noticeDate;
    return s;
  }

  function loadState() {
    try {
      const text = localStorage.getItem(storageStateKey);
      if (!text) return defaultState();
      return sanitizeState(JSON.parse(text));
    } catch {
      return defaultState();
    }
  }

  let state = loadState();

  // All changes, including unrelated form saves, re-read storage inside the same lock.
  function equal(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
  }
  const form = ({otLog, ...fields}) => fields;
  let lastForm = form(state);

  // A Web Lock can be granted before another renderer sees the previous write.
  // Hold a revision marker while the writer is alive; never write past a stale view.
  const marker = storageStateKey + ':revision:';
  let retire;
  async function advertise(revision) {
    const previous = retire;
    await new Promise((ready, reject) => {
      navigator.locks.request(marker + revision, {mode: 'shared'}, () =>
        new Promise(release => {
          retire = release;
          previous?.();
          ready();
        })
      ).catch(reject);
    });
  }

  async function readCurrent() {
    const {held} = await navigator.locks.query();
    const required = Math.max(0, ...held.filter(x => x.name.startsWith(marker))
      .map(x => Number(x.name.slice(marker.length))));
    for (let i = 0; i < 10; i++) {
      const raw = localStorage.getItem(storageStateKey);
      let value = null;
      if (raw !== null) {
        try {
          value = JSON.parse(raw);
        } catch {
          throw new Error('Unreadable log. Original data retained.');
        }
        if (!value || typeof value !== 'object' || Array.isArray(value) ||
            (value.otLog !== undefined && (!Array.isArray(value.otLog) ||
             sanitizeState(value).otLog.length !== value.otLog.length))) {
          throw new Error('Unexpected log format. Original data retained.');
        }
      }
      const revision = Number.isSafeInteger(value?.revision) ? value.revision : 0;
      if (revision >= required) return {...sanitizeState(value), revision};
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    throw new Error('Log revision unavailable');
  }

  function saveState(change = null, replaceForm = false) {
    const draft = form(state);
    const patch = Object.fromEntries(Object.entries(draft).filter(([k,v]) => replaceForm || lastForm[k] !== v));
    lastForm = draft;
    const fail = () => {
      if (lastForm === draft) lastForm = {};
      showToast((messages[currentLang] || messages.en).logSaveFailed, 4500);
      return false;
    };
    if (!navigator.locks?.request || !navigator.locks.query) return Promise.resolve(fail());
    return navigator.locks.request(storageStateKey, async () => {
      try {
        const latest = await readCurrent();
        const rows = change ? change(latest.otLog) : latest.otLog;
        if (!rows) {
          state.otLog = latest.otLog;
          renderAll();
          showToast((messages[currentLang] || messages.en).logConflict, 4500);
          return false;
        }
        const next = {...latest, ...patch, otLog: rows, revision: latest.revision + 1};
        localStorage.setItem(storageStateKey, JSON.stringify(next));
        await advertise(next.revision);
        if (!equal(rows, state.otLog)) {
          state.otLog = rows;
          renderAll();
        }
        return true;
      } catch { return fail(); }
    }).catch(fail);
  }

  window.addEventListener('storage', event => {
    if ((event.key !== null && event.key !== storageStateKey) || !navigator.locks) return;
    navigator.locks.request(storageStateKey, async () => {
      let rows;
      try {
        rows = (await readCurrent()).otLog;
      } catch { return; }
      if (!equal(rows, state.otLog)) {
        state.otLog = rows;
        renderAll();
      }
    });
  });

  async function replaceState(next, expected) {
    const previous = state;
    state = next;
    const ok = await saveState(rows => equal(rows, expected) ? next.otLog : null, true);
    if (!ok) {
      state = {...previous, otLog: state.otLog};
      lastForm = form(state);
    }
    syncInputsFromState();
    renderAll();
    return ok;
  }

  window.hasUnsavedWork = () => state.otLog.length > 0;

  // Language setup
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(storageLangKey)); } catch {}
  if (el('version')) el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  const formatNtd = n => 'NT$' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const formatDec = n => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const publicEntry = 'https://peterkuo.github.io/tw-labor-audit/';
  const shareEntry = () => publicEntry + '?lang=' + currentLang;

  function translate() {
    const code = choice || detectLanguage(navigator.languages, navigator.language);
    currentLang = messages[code] ? code : 'en';
    const t = messages[currentLang];
    document.documentElement.lang = currentLang;
    el('lawReview').hidden = !LaborEngine.isLawReviewDue();
    document.documentElement.dir = 'ltr';
    document.title = t.pageTitle;
    document.querySelector('meta[name="description"]').content = t.summary;
    const entry = matchLanguage(new URLSearchParams(location.search).get('lang')) ? shareEntry() : publicEntry;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', entry);
    for (const [key, value] of Object.entries({url: entry, title: t.pageTitle, description: t.summary,
      locale: currentLang === 'zh-TW' ? 'zh_TW' : 'en_US'})) {
      document.querySelector('meta[property="og:' + key + '"]')?.setAttribute('content', value);
    }
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      const node = el(id);
      if (node) node.setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (Object.hasOwn(t, key)) node.textContent = t[key];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'tw-labor-audit', v: ver, lang: currentLang });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderAll();
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(storageLangKey, choice);
      else localStorage.removeItem(storageLangKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').onclick = () => dialog.showModal();
  document.addEventListener('keydown', event => {
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (dialog && !dialog.open) {
        event.preventDefault();
        dialog.showModal();
      }
    }
  });

  function syncInputsFromState() {
    if (el('lawYearSelect')) el('lawYearSelect').value = state.lawYear;
    el('wageInput').value = state.payType === 'monthly' ? state.monthlyWage : state.hourlyWage;
    el('otHours').value = state.otHours;
    el('paidAmount').value = state.paidAmount;
    el('leaveStartDate').value = state.startDate;
    el('leaveEndDate').value = state.endDate;
    el('leaveUsedDays').value = state.usedDays;
    el('sevStartDate').value = state.startDate;
    el('sevEndDate').value = state.endDate;
    el('sevAvgWage').value = state.avgWage;
    el('sevNoticeDate').value = state.noticeDate;
  }

  if (el('lawYearSelect')) {
    el('lawYearSelect').onchange = () => {
      state.lawYear = el('lawYearSelect').value === '2026' ? '2026' : '2027';
      saveState();
      renderAll();
    };
  }

  function setActiveTab(tab) {
    state.activeTab = tab;
    const map = {
      overtime: ['tabOvertime', 'panelOvertime'],
      leave: ['tabLeave', 'panelLeave'],
      severance: ['tabSeverance', 'panelSeverance']
    };
    for (const [k, [btnId, panelId]] of Object.entries(map)) {
      const active = k === tab;
      el(btnId).setAttribute('aria-selected', String(active));
      el(panelId).hidden = !active;
    }
    saveState();
  }

  el('tabOvertime').onclick = () => setActiveTab('overtime');
  el('tabLeave').onclick = () => setActiveTab('leave');
  el('tabSeverance').onclick = () => setActiveTab('severance');

  function setSeg(activeId, inactiveIds) {
    el(activeId).classList.add('active');
    el(activeId).setAttribute('aria-pressed', 'true');
    for (const id of inactiveIds) {
      el(id).classList.remove('active');
      el(id).setAttribute('aria-pressed', 'false');
    }
  }

  el('payMonthly').onclick = () => {
    state.payType = 'monthly';
    el('wageInput').value = state.monthlyWage;
    saveState();
    renderAll();
  };
  el('payHourly').onclick = () => {
    state.payType = 'hourly';
    el('wageInput').value = state.hourlyWage;
    saveState();
    renderAll();
  };
  el('wageInput').oninput = () => {
    const val = Math.max(0, Number(el('wageInput').value) || 0);
    if (state.payType === 'monthly') {
      state.monthlyWage = val;
      if (!state.avgWageCustom) {
        state.avgWage = val;
        el('sevAvgWage').value = val;
      }
    } else {
      state.hourlyWage = val;
    }
    saveState();
    renderAll();
  };

  el('dayWeekday').onclick = () => { state.dayType = 'weekday'; saveState(); renderAll(); };
  el('dayRestday').onclick = () => { state.dayType = 'restday'; saveState(); renderAll(); };
  el('dayHoliday').onclick = () => { state.dayType = 'holiday'; saveState(); renderAll(); };

  el('multDecimal').onclick = () => { state.multiplierMode = 'decimal'; saveState(); renderAll(); };
  el('multExact').onclick = () => { state.multiplierMode = 'exact'; saveState(); renderAll(); };

  el('otHours').oninput = () => {
    state.otHours = Math.max(0, Math.min(24, Number(el('otHours').value) || 0));
    saveState();
    renderAll();
  };
  for (const chip of document.querySelectorAll('.hour-chip')) {
    chip.onclick = () => {
      state.otHours = Number(chip.dataset.hours) || 0;
      el('otHours').value = state.otHours;
      saveState();
      renderAll();
    };
  }
  el('paidAmount').oninput = () => {
    state.paidAmount = el('paidAmount').value.trim();
    saveState();
    renderAll();
  };

  function syncDates(start, end) {
    state.startDate = start;
    state.endDate = end;
    el('leaveStartDate').value = start;
    el('leaveEndDate').value = end;
    el('sevStartDate').value = start;
    el('sevEndDate').value = end;
    saveState();
    renderAll();
  }

  el('leaveStartDate').onchange = () => syncDates(el('leaveStartDate').value, state.endDate);
  el('leaveEndDate').onchange = () => syncDates(state.startDate, el('leaveEndDate').value);
  el('sevStartDate').onchange = () => syncDates(el('sevStartDate').value, state.endDate);
  el('sevEndDate').onchange = () => syncDates(state.startDate, el('sevEndDate').value);

  el('leaveUsedDays').oninput = () => {
    state.usedDays = Math.max(0, Number(el('leaveUsedDays').value) || 0);
    saveState();
    renderAll();
  };
  el('sevAvgWage').oninput = () => {
    state.avgWageCustom = true;
    state.avgWage = Math.max(0, Number(el('sevAvgWage').value) || 0);
    saveState();
    renderAll();
  };
  el('sevNoticeDate').onchange = () => {
    state.noticeDate = el('sevNoticeDate').value;
    saveState();
    renderAll();
  };

  function tierLabel(t, tier) {
    const map = {
      weekday_t1: 'tierWeekday1',
      weekday_t2: 'tierWeekday2',
      weekday_over4: 'tierWeekdayOver',
      restday_t1: 'tierRest1',
      restday_t2: 'tierRest2',
      restday_t3: 'tierRest3',
      restday_over12: 'tierRestOver',
      holiday_day: 'tierHolidayDay',
      holiday_hourly: 'tierHolidayHourly',
      holiday_t1: 'tierHoliday1',
      holiday_t2: 'tierHoliday2',
      holiday_over12: 'tierHolidayOver'
    };
    const template = t[map[tier.tier]] || tier.tier;
    return template.replace('{rate}', tier.rateLabel);
  }

  function dayTypeLabel(t, dayType) {
    if (dayType === 'restday') return t.dayRestday;
    if (dayType === 'holiday') return t.dayHoliday;
    return t.dayWeekday;
  }

  function computeCurrentAudits() {
    const evalDate = evalDateForYear(state.lawYear);
    const tenure = LaborEngine.calcServiceTenure(state.startDate, state.endDate);
    const baseOt = LaborEngine.calcOvertimeEntry({
      payType: state.payType,
      monthlyWage: state.monthlyWage,
      hourlyWage: state.hourlyWage,
      dayType: state.dayType,
      hours: state.otHours,
      multiplierMode: state.multiplierMode,
      evaluationDate: evalDate
    });
    const baseLeave = LaborEngine.calcAnnualLeaveAudit({
      payType: state.payType,
      monthlyWage: state.monthlyWage,
      hourlyWage: state.hourlyWage,
      startDate: state.startDate,
      endDate: state.endDate,
      usedDays: state.usedDays
    });
    const baseSev = LaborEngine.calcSeveranceAudit({
      startDate: state.startDate,
      endDate: state.endDate,
      avgMonthlyWage: state.avgWage,
      noticeDate: state.noticeDate
    });

    const kitRes = calcEngine.evaluate({
      payType: state.payType,
      monthlyWage: String(Math.round(Math.max(0, Number(state.monthlyWage) || 0))),
      hourlyWage: String(Math.round(Math.max(0, Number(state.hourlyWage) || 0))),
      dayType: state.dayType,
      otHours: String(Number(state.otHours || 0).toFixed(2).replace(/\.?0+$/, '') || '0'),
      multiplierMode: state.multiplierMode,
      tenureYears: String(tenure.valid ? Math.min(80, tenure.years) : 0),
      tenureMonths: String(tenure.valid ? tenure.months : 0),
      tenureDays: String(tenure.valid ? Math.min(30, tenure.days) : 0),
      usedDays: String(Number(state.usedDays || 0).toFixed(2).replace(/\.?0+$/, '') || '0'),
      avgMonthlyWage: String(Math.round(Math.max(0, Number(state.avgWage) || 0))),
      actualNoticeDays: String(baseSev.valid ? Math.min(3650, baseSev.actualNoticeDays) : 0)
    }, { evaluationDate: evalDate });

    const out = kitRes.actionsAllowed ? kitRes.snapshot.outputs : null;
    const rateInfo = LaborEngine.calcHourlyRate({ ...state, evaluationDate: evalDate });
    if (out) {
      rateInfo.minimumAmount = bigToNum(out.minWageThreshold);
      rateInfo.belowMinimum = Boolean(out.belowMinimum);
    }

    const ot = out ? {
      ...baseOt,
      belowMinimum: Boolean(out.belowMinimum),
      minimumAmount: bigToNum(out.minWageThreshold),
      exceedsDailyLimit: Boolean(out.exceedsDailyLimit),
      totalPay: bigToNum(out.otPayTwd)
    } : { ...baseOt, totalPay: 0 };

    const logSum = state.otLog.reduce((s, x) => s + x.totalPay, 0);
    const leave = (baseLeave.valid && out) ? {
      ...baseLeave,
      anniversaryTotalDays: bigToNum(out.anniversaryTotalDays),
      unusedStatutoryDays: bigToNum(out.unusedDaysCenti) / 100,
      cashOutAmount: bigToNum(out.leaveCashOutTwd)
    } : baseLeave;

    const sev = (baseSev.valid && out) ? {
      ...baseSev,
      capped: Boolean(out.severanceCapped),
      baseMonths: bigToNum(out.sevBaseMonths10k) / 10000,
      severancePay: bigToNum(out.severancePayTwd),
      statutoryNoticeDays: bigToNum(out.statutoryNoticeDays),
      shortNoticeDays: bigToNum(out.shortNoticeDays),
      noticePay: bigToNum(out.noticePayTwd),
      totalSeveranceAndNotice: bigToNum(out.totalSeveranceAndNoticeTwd)
    } : baseSev;

    const combinedTotal = (sev.valid ? sev.totalSeveranceAndNotice : 0) +
      (leave.valid ? leave.cashOutAmount : 0) + logSum;
    return { rateInfo, ot, logSum, leave, sev, combinedTotal, kitValid: Boolean(out) };
  }

  function formatTenure(t, tenure) {
    if (!tenure?.valid) return '—';
    return currentLang === 'zh-TW'
      ? `${tenure.years} 年 ${tenure.months} 月 ${tenure.days} 日`
      : `${tenure.years}y ${tenure.months}m ${tenure.days}d`;
  }

  function renderAll() {
    const t = messages[currentLang] || messages.en;
    const { rateInfo, ot, logSum, leave, sev, combinedTotal, kitValid } = computeCurrentAudits();

    // Active tab & law year state
    setActiveTab(state.activeTab);
    if (el('lawYearSelect')) el('lawYearSelect').value = state.lawYear;
    if (el('regionPill')) {
      el('regionPill').textContent = state.lawYear === '2026' ? t.regionPill2026 : t.regionPill2027;
    }

    // Wage section
    if (state.payType === 'monthly') {
      setSeg('payMonthly', ['payHourly']);
      el('wageInputLabel').textContent = t.monthlyWageLabel;
    } else {
      setSeg('payHourly', ['payMonthly']);
      el('wageInputLabel').textContent = t.hourlyWageLabel;
    }
    el('derivedHourlyVal').textContent = 'NT$' + formatDec(rateInfo.hourlyRate) + (currentLang === 'zh-TW' ? ' / 時' : ' / hr');
    el('derivedDailyVal').textContent = `${t.derivedDaily}: NT$${formatDec(rateInfo.dailyRate)}`;
    const minWarn = el('minWageWarn');
    if (rateInfo.belowMinimum) {
      const tpl = state.payType === 'monthly' ? t.minWageWarnMonthly : t.minWageWarnHourly;
      minWarn.textContent = tpl
        .replace('{year}', String(state.lawYear))
        .replace('{amount}', Number(rateInfo.minimumAmount).toLocaleString('en-US'));
      minWarn.hidden = false;
    } else {
      minWarn.hidden = true;
    }

    // Overtime section
    if (state.dayType === 'weekday') setSeg('dayWeekday', ['dayRestday', 'dayHoliday']);
    else if (state.dayType === 'restday') setSeg('dayRestday', ['dayWeekday', 'dayHoliday']);
    else setSeg('dayHoliday', ['dayWeekday', 'dayRestday']);

    if (state.multiplierMode === 'decimal') setSeg('multDecimal', ['multExact']);
    else setSeg('multExact', ['multDecimal']);

    for (const chip of document.querySelectorAll('.hour-chip')) {
      const active = Number(chip.dataset.hours) === Number(state.otHours);
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', String(active));
    }

    el('otResultValue').textContent = kitValid ? formatNtd(ot.totalPay) : '—';
    el('dailyLimitWarn').hidden = !ot.exceedsDailyLimit;

    const breakdownList = el('otBreakdown');
    breakdownList.replaceChildren();
    for (const tier of ot.tiers) {
      const li = document.createElement('li');
      const left = document.createElement('span');
      left.textContent = `${tierLabel(t, tier)} · ${tier.hours}h`;
      const right = document.createElement('strong');
      right.className = 'mono';
      right.dir = 'ltr';
      right.textContent = `NT$${formatDec(tier.amount)}`;
      li.append(left, right);
      breakdownList.append(li);
    }

    const paidRaw = state.paidAmount;
    const shortfallRow = el('otShortfallRow');
    if (paidRaw !== '' && Number.isFinite(Number(paidRaw))) {
      const paid = Number(paidRaw);
      const target = state.otLog.length > 0 ? logSum : ot.totalPay;
      const diff = paid - target;
      shortfallRow.hidden = false;
      shortfallRow.classList.toggle('underpaid', diff < 0);
      el('otShortfallVal').textContent = diff < 0
        ? `${t.shortfallUnder}${Math.abs(diff).toLocaleString('en-US')}`
        : t.shortfallOk.replace('{amount}', diff.toLocaleString('en-US'));
    } else {
      shortfallRow.hidden = true;
    }

    // Overtime monthly log
    el('logTotalVal').textContent = formatNtd(logSum);
    el('clearLogBtn').hidden = state.otLog.length === 0;
    el('otLogEmpty').hidden = state.otLog.length > 0;
    const logList = el('otLogList');
    logList.replaceChildren();
    state.otLog.forEach((item, idx) => {
      const li = document.createElement('li');
      const meta = document.createElement('div');
      meta.className = 'log-item-meta';
      const title = document.createElement('span');
      title.textContent = `${dayTypeLabel(t, item.dayType)} · ${item.hours}h`;
      const sub = document.createElement('small');
      sub.textContent = item.multiplierMode === 'exact' ? t.multExact : t.multDecimal;
      meta.append(title, sub);

      const right = document.createElement('div');
      right.className = 'log-item-right';
      const amt = document.createElement('strong');
      amt.className = 'mono';
      amt.dir = 'ltr';
      amt.textContent = formatNtd(item.totalPay);
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'log-remove';
      rm.textContent = '×';
      rm.setAttribute('aria-label', `${t.clear} #${idx + 1}`);
      rm.onclick = () => {
        saveState(rows => {
          const current = rows.find(row => row.id === item.id);
          return equal(current, item) ? rows.filter(row => row.id !== item.id) : null;
        });
      };
      right.append(amt, rm);
      li.append(meta, right);
      logList.append(li);
    });

    // Annual leave section
    el('leaveDateError').hidden = leave.valid;
    if (leave.valid) {
      const dayUnit = currentLang === 'zh-TW' ? ' 天' : ' d';
      el('leaveCashOutVal').textContent = formatNtd(leave.cashOutAmount);
      el('anniversaryTotalVal').textContent = leave.anniversaryTotalDays + dayUnit;
      el('calendarTotalVal').textContent = leave.calendarFullTotalDays + dayUnit;
      el('unusedDaysVal').textContent = leave.unusedStatutoryDays + dayUnit;
      el('topUpDaysVal').textContent = leave.terminationTopUpDays > 0
        ? '+' + leave.terminationTopUpDays + dayUnit
        : '0' + dayUnit;
      el('nextMilestoneNote').textContent = leave.nextMilestone
        ? `${t.nextMilestoneLabel}: ${leave.nextMilestone.grantDate} (+${leave.nextMilestone.days}${dayUnit})`
        : '';

      const annBody = el('anniversaryTableBody');
      annBody.replaceChildren();
      for (const g of leave.grants) {
        const tr = document.createElement('tr');
        const td1 = document.createElement('td');
        td1.textContent = g.labelYears === 0.5
          ? (currentLang === 'zh-TW' ? '滿半年' : '6 mo')
          : (currentLang === 'zh-TW' ? `滿 ${g.labelYears} 年` : `${g.labelYears} yr`);
        const td2 = document.createElement('td');
        td2.textContent = g.grantDate;
        const td3 = document.createElement('td');
        td3.className = 'num';
        td3.textContent = String(g.days);
        tr.append(td1, td2, td3);
        annBody.append(tr);
      }

      const calBody = el('calendarTableBody');
      calBody.replaceChildren();
      for (const row of leave.calendarYears) {
        const tr = document.createElement('tr');
        const td1 = document.createElement('td');
        td1.textContent = String(row.year);
        const td2 = document.createElement('td');
        td2.className = 'num';
        td2.textContent = Number(row.days).toFixed(2);
        tr.append(td1, td2);
        calBody.append(tr);
      }
    } else {
      el('leaveCashOutVal').textContent = '—';
      el('anniversaryTotalVal').textContent = '—';
      el('calendarTotalVal').textContent = '—';
      el('unusedDaysVal').textContent = '—';
      el('topUpDaysVal').textContent = '—';
      el('nextMilestoneNote').textContent = '';
      el('anniversaryTableBody').replaceChildren();
      el('calendarTableBody').replaceChildren();
    }

    // Severance section
    el('sevDateError').hidden = sev.valid;
    if (sev.valid) {
      const dayUnit = currentLang === 'zh-TW' ? ' 天' : ' d';
      const moUnit = currentLang === 'zh-TW' ? ' 個月' : ' mo';
      el('actualNoticeReadout').textContent = `${t.actualNoticeLabel}: ${sev.actualNoticeDays}${dayUnit}`;
      el('sevTotalVal').textContent = formatNtd(sev.totalSeveranceAndNotice);
      el('sevTenureVal').textContent = formatTenure(t, sev.tenure);
      el('sevBaseVal').textContent = sev.baseMonths.toFixed(4) + moUnit;
      el('sevPayVal').textContent = formatNtd(sev.severancePay);
      el('sevNoticeStatVal').textContent = sev.statutoryNoticeDays + dayUnit;
      el('sevNoticePayVal').textContent = formatNtd(sev.noticePay);
      el('sevCombinedVal').textContent = formatNtd(combinedTotal);
    } else {
      el('actualNoticeReadout').textContent = '';
      el('sevTotalVal').textContent = '—';
      el('sevTenureVal').textContent = '—';
      el('sevBaseVal').textContent = '—';
      el('sevPayVal').textContent = '—';
      el('sevNoticeStatVal').textContent = '—';
      el('sevNoticePayVal').textContent = '—';
      el('sevCombinedVal').textContent = '—';
    }
  }

  el('addLogBtn').onclick = () => {
    const evalDate = evalDateForYear(state.lawYear);
    const kitRes = calcEngine.evaluate({
      payType: state.payType,
      monthlyWage: String(Math.round(Math.max(0, Number(state.monthlyWage) || 0))),
      hourlyWage: String(Math.round(Math.max(0, Number(state.hourlyWage) || 0))),
      dayType: state.dayType,
      otHours: String(Number(state.otHours || 0).toFixed(2).replace(/\.?0+$/, '') || '0'),
      multiplierMode: state.multiplierMode,
      tenureYears: '0',
      tenureMonths: '0',
      tenureDays: '0',
      usedDays: '0',
      avgMonthlyWage: String(Math.round(Math.max(0, Number(state.avgWage) || 0))),
      actualNoticeDays: '0'
    }, { evaluationDate: evalDate });
    if (!kitRes.actionsAllowed) return;
    const totalPay = bigToNum(kitRes.snapshot.outputs.otPayTwd);
    const hours = Number(state.otHours) || 0;
    if (hours <= 0 || totalPay <= 0) return;
    const entry = {
      id: crypto.randomUUID(),
      dayType: state.dayType,
      hours,
      multiplierMode: state.multiplierMode,
      totalPay
    };
    saveState(rows => [...rows, entry]);
  };

  el('clearLogBtn').onclick = async () => {
    if (state.otLog.length === 0) return;
    const prevLog = state.otLog.slice();
    if (!await saveState(rows => equal(rows, prevLog) ? [] : null)) return;
    const t = messages[currentLang] || messages.en;
    showToast(t.toastReset, 4500, async () => {
      if (!await saveState(rows => rows.length ? null : prevLog)) return;
      showToast((messages[currentLang] || messages.en).toastRestored, 1800);
    });
  };

  el('sampleBtn').onclick = async () => {
    const today = todayIso();
    const sample = {
      schemaVersion: 1,
      lawYear: state.lawYear,
      activeTab: state.activeTab,
      payType: 'monthly',
      monthlyWage: 42000,
      hourlyWage: 220,
      dayType: 'restday',
      otHours: 4,
      multiplierMode: 'exact',
      paidAmount: '1500',
      otLog: [
        { dayType: 'weekday', hours: 2, multiplierMode: 'exact', totalPay: 467 },
        { dayType: 'restday', hours: 4, multiplierMode: 'exact', totalPay: 1050 },
        { dayType: 'holiday', hours: 6, multiplierMode: 'exact', totalPay: 1400 }
      ],
      startDate: '2023-07-01',
      endDate: today,
      usedDays: 5,
      avgWage: 43500,
      avgWageCustom: true,
      noticeDate: today
    };
    sample.otLog.forEach(row => { row.id = crypto.randomUUID(); });
    if (!await replaceState(sample, state.otLog)) return;
    showToast((messages[currentLang] || messages.en).toastSample, 1800);
  };

  el('resetBtn').onclick = async () => {
    const snapshot = JSON.parse(JSON.stringify(state));
    if (!await replaceState({...defaultState(), activeTab: snapshot.activeTab}, snapshot.otLog)) return;
    const t = messages[currentLang] || messages.en;
    showToast(t.toastReset, 4500, async () => {
      if (!await replaceState(sanitizeState(snapshot), [])) return;
      showToast((messages[currentLang] || messages.en).toastRestored, 1800);
    });
  };

  function buildAuditReportLines() {
    const t = messages[currentLang] || messages.en;
    const { rateInfo, ot, logSum, leave, sev, combinedTotal } = computeCurrentAudits();
    const dateStamp = todayIso();
    const lines = [
      `${t.appTitle} (${typeof RELEASE === 'string' ? RELEASE : 'v001'} · TW)`,
      `Date: ${dateStamp}`,
      `${t.wageSection}: ${state.payType === 'monthly' ? `${t.payTypeMonthly} ${formatNtd(state.monthlyWage)}` : `${t.payTypeHourly} ${formatNtd(state.hourlyWage)}`} (${t.derivedHourly}: NT$${formatDec(rateInfo.hourlyRate)})`,
      '---'
    ];
    if (state.activeTab === 'overtime') {
      lines.push(`${t.tabOvertime}: ${dayTypeLabel(t, ot.dayType)} · ${ot.hours}h (${ot.multiplierMode === 'exact' ? t.multExact : t.multDecimal})`);
      for (const tier of ot.tiers) {
        lines.push(`  • ${tierLabel(t, tier)} × ${tier.hours}h = NT$${formatDec(tier.amount)}`);
      }
      lines.push(`${t.otResultLabel}: ${formatNtd(ot.totalPay)}`);
      if (state.otLog.length > 0) {
        lines.push(`${t.logTotalLabel} (${state.otLog.length}): ${formatNtd(logSum)}`);
      }
    } else if (state.activeTab === 'leave' && leave.valid) {
      lines.push(`${t.tabLeave}: ${leave.tenure.startDate} → ${leave.tenure.endDate} (${formatTenure(t, leave.tenure)})`);
      lines.push(`${t.anniversaryTotalLabel}: ${leave.anniversaryTotalDays}d | ${t.calendarTotalLabel}: ${leave.calendarFullTotalDays}d`);
      lines.push(`${t.usedLeaveLabel}: ${leave.usedDays}d | ${t.unusedDaysLabel}: ${leave.unusedStatutoryDays}d`);
      lines.push(`${t.leaveResultLabel}: ${formatNtd(leave.cashOutAmount)}`);
    } else if (sev.valid) {
      lines.push(`${t.tabSeverance}: ${sev.tenure.startDate} → ${sev.tenure.endDate} (${formatTenure(t, sev.tenure)})`);
      lines.push(`${t.avgWageLabel}: ${formatNtd(sev.avgMonthlyWage)} | ${t.baseMonthsLabel}: ${sev.baseMonths.toFixed(4)}`);
      lines.push(`${t.severancePayLabel}: ${formatNtd(sev.severancePay)}`);
      lines.push(`${t.statutoryNoticeLabel}: ${sev.statutoryNoticeDays}d (${t.actualNoticeLabel}: ${sev.actualNoticeDays}d) → ${t.shortNoticeLabel}: ${formatNtd(sev.noticePay)}`);
      lines.push(`${t.combinedTotalLabel}: ${formatNtd(combinedTotal)}`);
    }
    lines.push('---');
    lines.push(t.disclaimer);
    return lines;
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  el('copySummaryBtn').onclick = async () => {
    const text = buildAuditReportLines().join('\n');
    const ok = await copyTextSafe(text);
    const t = messages[currentLang] || messages.en;
    showToast(ok ? t.toastCopied : t.shareFailed, 1800);
  };

  if (el('share')) {
    el('share').onclick = async () => {
      const t = messages[currentLang] || messages.en;
      const url = shareEntry();
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: t.pageTitle, url });
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }
      const ok = await copyTextSafe(url);
      showToast(ok ? t.shareCopied : t.shareFailed, 2000);
    };
  }

  function wrapCanvasLines(ctx, text, maxWidth) {
    const words = text.split(/(?<=[\s,，。．·])|\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const next = current + w;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current.trim());
        current = w.trimStart();
      } else {
        current = next;
      }
    }
    if (current.trim()) lines.push(current.trim());
    return lines;
  }

  el('exportCardBtn').onclick = async () => {
    const t = messages[currentLang] || messages.en;
    const lines = buildAuditReportLines();
    const width = 1080;
    const pad = 64;
    const innerW = width - pad * 2;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.font = '500 28px system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif';
    const bodyLines = [];
    for (let i = 1; i < lines.length - 1; i++) {
      if (lines[i] === '---') { bodyLines.push({ sep: true }); continue; }
      for (const wrapped of wrapCanvasLines(ctx, lines[i], innerW - 48)) {
        bodyLines.push({ text: wrapped });
      }
    }
    ctx.font = '400 22px system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif';
    const discLines = wrapCanvasLines(ctx, lines[lines.length - 1], innerW - 48);

    const height = Math.max(620, 220 + bodyLines.length * 44 + discLines.length * 32 + 90);
    canvas.width = width;
    canvas.height = height;

    // Paper background & Muji card
    ctx.fillStyle = '#f5f3ec';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fffef9';
    ctx.strokeStyle = '#d8d5c9';
    ctx.lineWidth = 2;
    ctx.fillRect(pad, pad, innerW, height - pad * 2);
    ctx.strokeRect(pad, pad, innerW, height - pad * 2);

    // Accent bar
    ctx.fillStyle = '#345747';
    ctx.fillRect(pad, pad, innerW, 18);

    // Header
    ctx.fillStyle = '#2c382f';
    ctx.font = '700 36px system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText(lines[0], pad + 32, pad + 78);

    let y = pad + 132;
    for (const item of bodyLines) {
      if (item.sep) {
        ctx.strokeStyle = '#e2e0d6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pad + 32, y - 14);
        ctx.lineTo(width - pad - 32, y - 14);
        ctx.stroke();
        y += 16;
        continue;
      }
      ctx.fillStyle = '#2c382f';
      ctx.font = '500 28px system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif';
      ctx.fillText(item.text, pad + 32, y);
      y += 44;
    }

    y += 18;
    ctx.fillStyle = '#5a665d';
    ctx.font = '400 22px system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif';
    for (const dLine of discLines) {
      ctx.fillText(dLine, pad + 32, y);
      y += 32;
    }

    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `tw-labor-audit-${state.activeTab}-${todayIso()}.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(t.toastExported, 2000);
    }, 'image/png');
  };

  syncInputsFromState();
  translate();
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
