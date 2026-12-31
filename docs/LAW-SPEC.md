# LAW-SPEC: Taiwan Labor Standards Act 2026 Audit (Min Wage, OT, Annual Leave & Severance) (`tw-labor-audit`)

## 1. Metadata & Effective Window
- **App Slug**: `tw-labor-audit`
- **Jurisdiction**: Taiwan (TW — Ministry of Labor / 勞動部)
- **Statute / Scheme**: Labor Standards Act (勞動基準法 Art. 24 OT / Art. 38 Annual Leave), Minimum Wage Act (2026: NT$29,500/mo, NT$196/hr), & Labor Pension Act Art. 12 (New-System Severance 0.5 mo/yr Capped at 6 Months)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: TWD (NT$); OT pay rounded up to nearest integer dollar (`ceil` or `round0` per MOL guidance).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Ministry of Labor Taiwan (勞動部) | 2026年（115年）最低工資月薪29,500元、時薪196元及勞基法第24條加班費倍率 | https://www.mol.gov.tw/ |
| S2 | Ministry of Labor Taiwan (勞動部) | 勞基法第38條特別休假日數表與勞工退休金條例第12條新制資遣費試算 | https://calcr2.mol.gov.tw/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `monthlySalaryTwd` | integer | `> 0` | `48000` | Regular monthly wage in TWD (2026 statutory floor `NT$29,500`; `hourly = monthlySalaryTwd / 240`). |
| `otDayType` | enum | `weekday` \| `rest_day` | `weekday` | Weekday OT (`4/3` for h1–2, `5/3` for h3–4) vs Rest Day (`4/3` for h1–2, `5/3` for h3–8, `8/3` for h9–12). |
| `otHours` | number | `0..12` | `3` | Overtime hours worked. |
| `serviceYears` | number | `>= 0` | `5` | Years of continuous service for Art. 38 annual leave and new-system severance. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **2026 Minimum Wage (effective `2026-01-01`, S1)**: Monthly **`NT$29,500`**, Hourly **`NT$196`**.
2. **Overtime Multipliers (Art. 24, S1)**: `hourly = monthlySalaryTwd / 240`.
   - Weekday: first 2h `× (4/3)` (~1.3333), next 2h `× (5/3)` (~1.6667).
   - Rest day: h1–2 `× (4/3)`, h3–8 `× (5/3)`, h9–12 `× (8/3)` (~2.6667).
3. **Annual Leave (Art. 38, S2)**: `>=0.5y`: 3d; `>=1y`: 7d; `>=2y`: 10d; `>=3y`: 14d; `>=5y`: 15d; `>=10y`: `min(30, 15 + floor(serviceYears) - 9)`.
4. **New-System Severance (Labor Pension Act Art. 12, S2)**: `min(6, serviceYears * 0.5) * monthlySalaryTwd`.

### 3.3 Exact Calculation Algorithm
```text
hourly = monthlySalaryTwd / 240
minWageCompliant = (monthlySalaryTwd >= 29500)
# Weekday OT: min(h,2)*(4/3) + max(0,h-2)*(5/3)
# Rest Day OT: min(h,2)*(4/3) + clamp(h-2,0,6)*(5/3) + max(0,h-8)*(8/3)
severanceTwd = round0(min(6, serviceYears * 0.5) * monthlySalaryTwd)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (2026 Minimum Wage Check NT$29,500/mo -> Compliant; NT$28,590 -> Non-compliant)**: `monthlySalaryTwd=29500, minWageCompliant=true` (S1).
2. **Case 2 (NT$48,000/mo -> NT$200/h, 3h Weekday OT -> 200×(4/3)×2 + 200×(5/3)×1 = NT$867)**: `monthlySalaryTwd=48000, otDayType=weekday, otHours=3, otPayTwd=867` (S1).
3. **Case 3 (NT$48,000/mo -> NT$200/h, 8h Rest Day -> 200×(4/3)×2 + 200×(5/3)×6 = NT$2,534)**: `monthlySalaryTwd=48000, otDayType=rest_day, otHours=8, otPayTwd=2534` (S1).
4. **Case 4 (Service 5 years -> 15 annual leave days; 15 years -> 21 days)**: `serviceYears=5, annualLeaveDays=15` (S2).
5. **Case 5 (New-system severance: NT$48,000/mo, 14 yrs -> capped at 6 months = NT$288,000)**: `monthlySalaryTwd=48000, serviceYears=14, severanceMonths=6, severanceTwd=288000` (S2).

## 5. Uncertainties & Open Questions
- **Runtime MISMATCH (MED)**: 2026 min wage NT$29,500/NT$196, Art. 38 leave, Art. 12 severance, and `'exact'` OT mode match, but `app.js:77` and `index.html:94` default `multiplierMode` to `'decimal'` (`1.34/1.67/2.67` instead of exact `4/3, 5/3, 8/3`), producing NT$870 and NT$2,540 instead of NT$867 and NT$2,534 on Cases 2-3.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Taiwan 2026 minimum wage (NT$29,500/NT$196), Art. 24 OT (4/3, 5/3, 8/3), Art. 38 annual leave, and Art. 12 new-system severance (6-mo cap) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B14 | `implementation-bug` | Runtime defaults `multiplierMode` to `'decimal'` (`1.34/1.67/2.67`) instead of exact statutory fractions (`4/3, 5/3, 8/3`), diverging on Cases 2-3; kept as DRAFT (MED priority). | S1, S2 |
