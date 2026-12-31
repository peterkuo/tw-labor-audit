'use strict';

// Taiwan Labor Standards Act (Arts. 16, 24, 38, 39) & Labor Pension Act (Art. 12)
// Pure calculation engine — zero DOM dependencies, deterministic UTC date math.
(function (root) {
  const LAW_META = Object.freeze({
    region: 'TW',
    taxYear: '2027',
    effectiveFrom: '2026-01-01',
    effectiveTo: '2027-12-31',
    reviewDue: '2027-12-31',
    authority: '勞動部',
    officialUrl: 'https://www.mol.gov.tw/1607/28162/28166/28180/99861/28184/29016/post'
  });

  // Annual data checkpoint, not a certification of current rates.
  function isLawReviewDue(now = new Date()) {
    const day = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    return day > Number(LAW_META.reviewDue.replaceAll('-', ''));
  }

  const TW_LABOR_2026 = Object.freeze({
    year: 2026,
    rocYear: 115,
    effectiveDate: '2026-01-01',
    minMonthlyWage: 29500,
    minHourlyWage: 196,
    monthDays: 30,
    dailyHours: 8,
    monthHours: 240,
    maxSeveranceMonths: 6
  });

  const TW_LABOR_2027 = Object.freeze({
    year: 2027,
    rocYear: 116,
    effectiveDate: '2027-01-01',
    minMonthlyWage: 30900,
    minHourlyWage: 205,
    monthDays: 30,
    dailyHours: 8,
    monthHours: 240,
    maxSeveranceMonths: 6
  });

  function getMinWageForDate(dateOrYear) {
    const s = String(dateOrYear ?? '2026');
    if (s.startsWith('2027')) return TW_LABOR_2027;
    return TW_LABOR_2026;
  }

  function roundMoneyCeil(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    return Math.ceil(amount - 1e-9);
  }

  function round2(n) {
    return Math.round((n + 1e-12) * 100) / 100;
  }

  function round4(n) {
    return Math.round((n + 1e-12) * 10000) / 10000;
  }

  function calcHourlyRate(input) {
    const payType = input?.payType === 'hourly' ? 'hourly' : 'monthly';
    const monthlyWage = Math.max(0, Number(input?.monthlyWage) || 0);
    const hourlyInput = Math.max(0, Number(input?.hourlyWage) || 0);
    const rule = getMinWageForDate(input?.evaluationDate || input?.lawYear);

    if (payType === 'hourly') {
      return {
        payType,
        lawYear: rule.year,
        baseInput: hourlyInput,
        hourlyRate: hourlyInput,
        dailyRate: hourlyInput * rule.dailyHours,
        belowMinimum: hourlyInput > 0 && hourlyInput < rule.minHourlyWage,
        minimumAmount: rule.minHourlyWage
      };
    }

    const hourlyRate = monthlyWage / rule.monthHours;
    return {
      payType,
      lawYear: rule.year,
      baseInput: monthlyWage,
      hourlyRate,
      dailyRate: monthlyWage / rule.monthDays,
      belowMinimum: monthlyWage > 0 && monthlyWage < rule.minMonthlyWage,
      minimumAmount: rule.minMonthlyWage
    };
  }

  function getMultipliers(mode) {
    if (mode === 'decimal') {
      return {
        mode: 'decimal',
        m1: 1.34,
        m2: 1.67,
        m3: 2.67,
        labels: { m1: '1.34', m2: '1.67', m3: '2.67' }
      };
    }
    return {
      mode: 'exact',
      m1: 4 / 3,
      m2: 5 / 3,
      m3: 8 / 3,
      labels: { m1: '4/3', m2: '5/3', m3: '8/3' }
    };
  }

  function calcOvertimeEntry(params) {
    const rateInfo = calcHourlyRate(params);
    const hours = Math.max(0, Math.min(24, Number(params?.hours) || 0));
    const dayType = ['weekday', 'restday', 'holiday'].includes(params?.dayType) ? params.dayType : 'weekday';
    const mult = getMultipliers(params?.multiplierMode);
    const h = rateInfo.hourlyRate;
    const tiers = [];
    let rawPay = 0;
    let exceedsDailyLimit = false;

    if (hours > 0 && h > 0) {
      if (dayType === 'weekday') {
        const h1 = Math.min(hours, 2);
        const h2 = Math.max(0, Math.min(hours - 2, 2));
        const hOver = Math.max(0, hours - 4);
        if (h1 > 0) tiers.push({ tier: 'weekday_t1', hours: h1, rate: mult.m1, rateLabel: mult.labels.m1, amount: h * mult.m1 * h1 });
        if (h2 > 0) tiers.push({ tier: 'weekday_t2', hours: h2, rate: mult.m2, rateLabel: mult.labels.m2, amount: h * mult.m2 * h2 });
        if (hOver > 0) {
          exceedsDailyLimit = true;
          tiers.push({ tier: 'weekday_over4', hours: hOver, rate: mult.m2, rateLabel: mult.labels.m2, amount: h * mult.m2 * hOver });
        }
      } else if (dayType === 'restday') {
        const h1 = Math.min(hours, 2);
        const h2 = Math.max(0, Math.min(hours - 2, 6));
        const h3 = Math.max(0, Math.min(hours - 8, 4));
        const hOver = Math.max(0, hours - 12);
        if (h1 > 0) tiers.push({ tier: 'restday_t1', hours: h1, rate: mult.m1, rateLabel: mult.labels.m1, amount: h * mult.m1 * h1 });
        if (h2 > 0) tiers.push({ tier: 'restday_t2', hours: h2, rate: mult.m2, rateLabel: mult.labels.m2, amount: h * mult.m2 * h2 });
        if (h3 > 0) tiers.push({ tier: 'restday_t3', hours: h3, rate: mult.m3, rateLabel: mult.labels.m3, amount: h * mult.m3 * h3 });
        if (hOver > 0) {
          exceedsDailyLimit = true;
          tiers.push({ tier: 'restday_over12', hours: hOver, rate: mult.m3, rateLabel: mult.labels.m3, amount: h * mult.m3 * hOver });
        }
      } else {
        // National holiday (Art. 39): monthly workers get +1 full day (8h) even if <= 8h; hourly workers get 2x per hour up to 8h
        if (rateInfo.payType === 'monthly') {
          const within8 = Math.min(hours, 8);
          tiers.push({
            tier: 'holiday_day',
            hours: 8,
            workedHours: within8,
            rate: 1,
            rateLabel: '8h (+1d)',
            amount: h * 8
          });
        } else {
          const within8 = Math.min(hours, 8);
          tiers.push({
            tier: 'holiday_hourly',
            hours: within8,
            workedHours: within8,
            rate: 2,
            rateLabel: '2.00',
            amount: h * 2 * within8
          });
        }
        const h9_10 = Math.max(0, Math.min(hours - 8, 2));
        const h11_12 = Math.max(0, Math.min(hours - 10, 2));
        const hOver = Math.max(0, hours - 12);
        if (h9_10 > 0) tiers.push({ tier: 'holiday_t1', hours: h9_10, rate: mult.m1, rateLabel: mult.labels.m1, amount: h * mult.m1 * h9_10 });
        if (h11_12 > 0) tiers.push({ tier: 'holiday_t2', hours: h11_12, rate: mult.m2, rateLabel: mult.labels.m2, amount: h * mult.m2 * h11_12 });
        if (hOver > 0) {
          exceedsDailyLimit = true;
          tiers.push({ tier: 'holiday_over12', hours: hOver, rate: mult.m2, rateLabel: mult.labels.m2, amount: h * mult.m2 * hOver });
        }
      }
      rawPay = tiers.reduce((sum, t) => sum + t.amount, 0);
    }

    return {
      dayType,
      hours,
      multiplierMode: mult.mode,
      hourlyRate: rateInfo.hourlyRate,
      belowMinimum: rateInfo.belowMinimum,
      minimumAmount: rateInfo.minimumAmount,
      exceedsDailyLimit,
      tiers,
      rawPay,
      totalPay: roundMoneyCeil(rawPay)
    };
  }

  function parseIsoDate(str) {
    if (typeof str !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return dt;
  }

  function formatIsoDate(dt) {
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addUtcDays(dt, days) {
    return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() + days));
  }

  function addUtcMonthsClamped(dt, months) {
    const targetMonth = dt.getUTCMonth() + months;
    const y = dt.getUTCFullYear() + Math.floor(targetMonth / 12);
    const m = ((targetMonth % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(dt.getUTCDate(), lastDay)));
  }

  function diffDays(a, b) {
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  // Inclusive employment period: [startDate, endDate] -> effectiveEnd = addUtcDays(endDate, 1)
  function calcServiceTenure(startDateStr, endDateStr) {
    const start = parseIsoDate(startDateStr);
    const end = parseIsoDate(endDateStr);
    if (!start || !end) return { valid: false, error: 'invalid_date' };
    if (end.getTime() < start.getTime()) return { valid: false, error: 'end_before_start' };

    const effectiveEnd = addUtcDays(end, 1);
    const totalDays = diffDays(start, effectiveEnd);

    // Compute calendar years & months without overshoot
    let years = 0;
    while (addUtcMonthsClamped(start, (years + 1) * 12).getTime() <= effectiveEnd.getTime()) {
      years++;
    }
    let months = 0;
    while (addUtcMonthsClamped(start, years * 12 + months + 1).getTime() <= effectiveEnd.getTime()) {
      months++;
    }
    const anchor = addUtcMonthsClamped(start, years * 12 + months);
    const days = diffDays(anchor, effectiveEnd);

    // MOL new-system tenure ratio: years + (months + days/30) / 12
    const molDecimalYears = years + (months + days / 30) / 12;

    return {
      valid: true,
      startDate: formatIsoDate(start),
      endDate: formatIsoDate(end),
      effectiveEnd: formatIsoDate(effectiveEnd),
      totalDays,
      years,
      months,
      days,
      molDecimalYears
    };
  }

  function statutoryDaysForYear(serviceYear) {
    if (serviceYear === 0.5) return 3;
    if (serviceYear === 1) return 7;
    if (serviceYear === 2) return 10;
    if (serviceYear === 3 || serviceYear === 4) return 14;
    if (serviceYear >= 5 && serviceYear <= 9) return 15;
    if (serviceYear >= 10) return Math.min(30, 15 + (serviceYear - 9));
    return 0;
  }

  function calcAnnualLeaveAudit(params) {
    const tenure = calcServiceTenure(params?.startDate, params?.endDate);
    if (!tenure.valid) return { valid: false, error: tenure.error };

    const start = parseIsoDate(tenure.startDate);
    const effectiveEnd = parseIsoDate(tenure.effectiveEnd);
    const rateInfo = calcHourlyRate(params);
    const dailyWage = Math.max(0, Number(params?.dailyWageOverride) > 0 ? Number(params.dailyWageOverride) : rateInfo.dailyRate);
    const usedDays = Math.max(0, Number(params?.usedDays) || 0);

    // Build anniversary grants up to effectiveEnd (and peek at the next upcoming grant)
    const grants = [];
    const sixMonthDate = addUtcMonthsClamped(start, 6);
    const oneYearDate = addUtcMonthsClamped(start, 12);

    const schedule = [
      { key: '0.5', labelYears: 0.5, start: sixMonthDate, windowEnd: oneYearDate, days: 3 }
    ];
    for (let y = 1; ; y++) {
      const gStart = addUtcMonthsClamped(start, y * 12);
      const gNext = addUtcMonthsClamped(start, (y + 1) * 12);
      schedule.push({ key: String(y), labelYears: y, start: gStart, windowEnd: gNext, days: statutoryDaysForYear(y) });
      if (gStart.getTime() > effectiveEnd.getTime() && y >= 1) break;
      if (y > 60) break;
    }

    let nextMilestone = null;
    for (const item of schedule) {
      if (item.start.getTime() <= effectiveEnd.getTime()) {
        grants.push({
          key: item.key,
          labelYears: item.labelYears,
          grantDate: formatIsoDate(item.start),
          periodEnd: formatIsoDate(addUtcDays(item.windowEnd, -1)),
          days: item.days
        });
      } else if (!nextMilestone) {
        nextMilestone = {
          labelYears: item.labelYears,
          grantDate: formatIsoDate(item.start),
          days: item.days
        };
      }
    }

    const anniversaryTotalDays = grants.reduce((s, g) => s + g.days, 0);
    const currentGrant = grants.length ? grants[grants.length - 1] : null;

    // Calendar year conversion (Jan 1 - Dec 31) across each calendar year from hire year to end year
    const startYear = start.getUTCFullYear();
    const endYear = parseIsoDate(tenure.endDate).getUTCFullYear();
    const calendarYears = [];

    for (let y = startYear; y <= endYear; y++) {
      const yStart = new Date(Date.UTC(y, 0, 1));
      const yEndExcl = y === endYear ? effectiveEnd : new Date(Date.UTC(y + 1, 0, 1));
      let earnedInYear = 0;

      for (const item of schedule) {
        const wStart = item.start.getTime();
        const wEnd = item.windowEnd.getTime();
        const wTotal = wEnd - wStart;
        if (wTotal <= 0) continue;
        const overlapStart = Math.max(wStart, yStart.getTime());
        const overlapEnd = Math.min(wEnd, yEndExcl.getTime());
        if (overlapEnd > overlapStart) {
          earnedInYear += item.days * ((overlapEnd - overlapStart) / wTotal);
        }
      }

      // Check cumulative calendar vs anniversary as of Dec 31 of year y (or endDate for final year)
      calendarYears.push({
        year: y,
        days: round2(earnedInYear),
        rawDays: earnedInYear
      });
    }

    const calendarFullTotalDays = round2(calendarYears.reduce((s, r) => s + r.rawDays, 0));
    // Under LSA Art. 38 & Enforcement Rules Art. 24, employer must ensure total leave granted >= statutory anniversary entitlement at termination
    const terminationTopUpDays = round2(Math.max(0, anniversaryTotalDays - calendarFullTotalDays));
    const unusedStatutoryDays = round2(Math.max(0, anniversaryTotalDays - usedDays));
    const overusedDays = round2(Math.max(0, usedDays - anniversaryTotalDays));
    const cashOutAmount = roundMoneyCeil(unusedStatutoryDays * dailyWage);

    return {
      valid: true,
      tenure,
      dailyWage,
      usedDays,
      grants,
      currentGrant,
      nextMilestone,
      anniversaryTotalDays,
      calendarYears,
      calendarFullTotalDays,
      terminationTopUpDays,
      unusedStatutoryDays,
      overusedDays,
      cashOutAmount
    };
  }

  function statutoryNoticeDays(tenure) {
    if (!tenure?.valid) return 0;
    // < 3 months -> 0; 3m <= t < 1y -> 10; 1y <= t < 3y -> 20; >= 3y -> 30
    const totalMonths = tenure.years * 12 + tenure.months;
    if (tenure.years >= 3) return 30;
    if (tenure.years >= 1) return 20;
    if (totalMonths >= 3) return 10;
    return 0;
  }

  function calcSeveranceAudit(params) {
    const tenure = calcServiceTenure(params?.startDate, params?.endDate);
    if (!tenure.valid) return { valid: false, error: tenure.error };

    const avgMonthlyWage = Math.max(0, Number(params?.avgMonthlyWage) || 0);
    const statutoryNotice = statutoryNoticeDays(tenure);

    let actualNoticeDays = Math.max(0, Math.floor(Number(params?.actualNoticeDays) || 0));
    if (params?.noticeDate) {
      const nDate = parseIsoDate(params.noticeDate);
      const eDate = parseIsoDate(tenure.endDate);
      if (nDate && eDate) {
        actualNoticeDays = Math.max(0, diffDays(nDate, eDate));
      }
    }

    const rawBaseMonths = tenure.molDecimalYears * 0.5;
    const capped = rawBaseMonths > TW_LABOR_2026.maxSeveranceMonths;
    const baseMonths = Math.min(TW_LABOR_2026.maxSeveranceMonths, rawBaseMonths);
    const rawSeverance = avgMonthlyWage * baseMonths;
    const severancePay = roundMoneyCeil(rawSeverance);

    const shortNoticeDays = Math.max(0, statutoryNotice - actualNoticeDays);
    const dailyAvgWage = avgMonthlyWage / TW_LABOR_2026.monthDays;
    const noticePay = roundMoneyCeil(dailyAvgWage * shortNoticeDays);
    const jobSearchDaysPerWeek = statutoryNotice > 0 ? 2 : 0;

    return {
      valid: true,
      tenure,
      avgMonthlyWage,
      dailyAvgWage,
      rawBaseMonths: round4(rawBaseMonths),
      baseMonths: round4(baseMonths),
      capped,
      severancePay,
      statutoryNoticeDays: statutoryNotice,
      actualNoticeDays,
      shortNoticeDays,
      noticePay,
      jobSearchDaysPerWeek,
      totalSeveranceAndNotice: severancePay + noticePay
    };
  }

  const api = {
    LAW_META,
    isLawReviewDue,
    TW_LABOR_2026,
    TW_LABOR_2027,
    getMinWageForDate,
    calcHourlyRate,
    getMultipliers,
    calcOvertimeEntry,
    calcServiceTenure,
    statutoryDaysForYear,
    calcAnnualLeaveAudit,
    statutoryNoticeDays,
    calcSeveranceAudit,
    roundMoneyCeil,
    round2,
    round4
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LaborEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
