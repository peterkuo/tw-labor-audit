# TW Labor Pay Audit (`tw-labor-audit`)

**Live URL:** [https://peterkuo.github.io/tw-labor-audit/](https://peterkuo.github.io/tw-labor-audit/) · **Public Directory:** [webApps](https://peterkuo.github.io/webApps/)

An offline-first, zero-upload static Web App for auditing **Taiwan (TW)** Labor Standards Act entitlements (`v001 · Beta`):

- **Overtime Pay (Arts. 24 & 39):** Supports Monthly (`÷ 240`) and Hourly pay bases, Weekday (`1.34 / 1.67` or exact `4/3 · 5/3`), Rest Day (`1.34 / 1.67 / 2.67` or exact `4/3 · 5/3 · 8/3`), and National Holiday (`+1 full day` within 8h for monthly workers; `2.00×` for hourly), plus a multi-entry monthly log and paid-amount shortfall check. Checks against the **2026 Taiwan minimum wage (NT$29,500/mo, NT$196/hr)**.
- **Annual Leave Cash-Out (Art. 38):** Side-by-side comparison of statutory **Anniversary** grants (`6m=3d, 1y=7d, 2y=10d, 3–4y=14d, 5–9y=15d, 10y+=16–30d`) vs **Calendar-year** prorated totals, highlighting separation top-up gaps and unused-day cash-out.
- **New-System Severance & Notice Period (LPA Art. 12 & LSA Art. 16):** Computes exact calendar service tenure, `0.5` month/year severance base (capped at `6` months), statutory notice (`10 / 20 / 30` days), short-notice pay, and combined separation total.
- **Exportable Check Card:** Copies a plain-text breakdown or downloads a crisp 2× PNG check card generated locally via `<canvas>`.

> **Disclaimer:** For local calculation reference only; not formal legal or tax advice.

## Regional Classification & Languages

- **Class (A) Region-Specific App (`TW`):** Bound to Taiwan labor statutes.
- **UI Languages (Beta):** `zh-TW` and `en`, with automatic fallback to `en` for other locales. Public directory listings (`tools/directory-names.json`) include all 18 languages.

## Privacy, Updates & Offline Use

- **100% Local Processing:** Salary inputs and logs stay in your browser (`localStorage`), never uploaded or sent in URL parameters.
- **Page Views:** On the official GitHub Pages origin, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under `/tw-labor-audit/` without user inputs or URL query parameters.
- **Offline HTML:** Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to save a standalone `offline.html` copy.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
