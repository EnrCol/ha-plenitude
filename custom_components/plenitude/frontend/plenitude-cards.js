/*
 * Eni Plenitude cards for Home Assistant.
 *
 *   custom:plenitude-consumption-card  consumption chart: default period chosen in the card settings, then
 *                                      day / week / month / year and back and forth on the card
 *   custom:plenitude-billing-card      current billing period (two months from a chosen day): kWh and cost
 *                                      so far, bands, estimate at the end of the period
 *
 * Costs: the cost of the consumption is kWh x (price of the band + costs per kWh), with the percentage costs (VAT)
 * applied to them: the kWh of each band times the price of an hour of that band given by the integration. The
 * integration writes the same numbers in its cost statistic, for the Energy dashboard; the cards do not read it,
 * because it is empty for a moment whenever prices or costs change (it is rewritten) and a card would keep that. The periodic costs entered in the integration (monthly, two-monthly, yearly, per kW per month) count in
 * full, as entered: every month carries 1/12 of their euro per year, split among its days; a billing period
 * carries its months in full, also before it is over (9 euro a month: 18 euro in a two-month bill). The
 * percentages apply to them too, except to the costs marked as excluded (the TV licence fee pays no VAT), and
 * never to each other.
 * Texts in Italian and English, following the language of the user's profile.
 *
 * The statistics change about once a day, when the integration imports new days: what the cards read is kept
 * until the integration's data version changes (plenitude/info), in memory for all the cards of the page (Home
 * Assistant re-creates the cards on every reconnection) and in the browser's localStorage (reloads of the page).
 *
 * Served by the integration (custom_components/plenitude) and loaded by the frontend on every dashboard.
 * Values come from the long-term statistics (recorder/statistics_during_period); the integration's
 * plenitude/info command only says which statistics exist. No external dependencies: plain custom elements
 * and hand-drawn SVG. Text that comes from outside (category names) is always set with textContent.
 */

const CARD_VERSION = "0.8.0b1";

// ------------------------------------------------------------------------------------------- language

const STRINGS = {
  it: {
    invoices_card: "Bollette · Plenitude",
    invoices_card_desc: "Storico delle fatture emesse con download PDF.",
    open_invoice: "Apri PDF",
    invoice_due: "Scade il {due}",
    download_invoice: "Scarica PDF",
    archive_invoices: "Archivia PDF mancanti",
    no_invoices: "Storico delle fatture non disponibile.",
    invoice_loading: "Richiesta a Plenitude in corso…",
    invoice_error: "PDF non disponibile. Riprova tra poco.",
    archive_counts: "Salvati: {saved} · già presenti: {present} · errori: {failed}",
    consumption_card: "Plenitude: consumi",
    consumption_card_desc: "Grafico dei consumi di luce con periodo a scelta, per fascia o per categoria.",
    billing_card: "Plenitude: bolletta in corso",
    billing_card_desc: "Consumi e costo del periodo di fatturazione in corso (bimestre da un giorno a scelta).",
    title: "Titolo",
    entry: "Fornitura",
    period: "Periodo di default",
    view: "Vista di default",
    unit: "Unità di default",
    view_label: "Vista",
    unit_label: "Unità",
    start_date: "Primo giorno di un periodo di fatturazione",
    months: "Durata del periodo",
    day: "Giorno",
    week: "Settimana",
    month: "Mese",
    year: "Anno",
    total: "Totale",
    bands: "Fasce",
    categories: "Categorie",
    kwh: "kWh",
    eur: "€",
    one_month: "1 mese",
    two_months: "2 mesi (bimestre)",
    consumption: "Consumo",
    cost: "Costo",
    default_title: "Consumi luce",
    default_billing_title: "Bolletta in corso",
    previous: "Periodo precedente",
    next: "Periodo successivo",
    latest: "Ultimi dati",
    table: "Tabella",
    chart: "Grafico",
    no_data: "Nessun dato",
    not_configured: "Integrazione Eni Plenitude non configurata o non ancora caricata.",
    loading: "Caricamento…",
    error: "Errore nel leggere le statistiche",
    data_until: "Dati fino al",
    categories_daily: "Le categorie sono stime giornaliere: scegli settimana, mese o anno.",
    categories_kwh_only: "Le categorie sono solo in kWh.",
    no_price: "Per vedere il costo imposta il prezzo nelle opzioni dell'integrazione.",
    period_label: "Periodo",
    so_far: "finora",
    day_of: "giorno {x} di {n}",
    estimate: "Stima di fine periodo · {day}",
    estimate_note: "i giorni mancanti contano {x} al giorno, la media degli ultimi {n} giorni con dati",
    estimate_note_solar: "i giorni mancanti contano {x} al giorno, la media degli ultimi {n} giorni con il fotovoltaico attivo",
    estimate_note_no_solar: "i giorni mancanti contano {x} al giorno, la media degli ultimi {n} giorni con il fotovoltaico fermo",
    estimate_note_jump: "i giorni mancanti contano {x} al giorno, la media degli ultimi {n} giorni con dati, da quando il consumo è aumentato",
    choose_start: "Scegli nelle impostazioni della card il primo giorno di un periodo di fatturazione.",
    cost_note:
      "Il costo è kWh × (prezzo della fascia + costi per kWh), più i costi periodici (mensili, bimestrali, annuali, €/kW al mese) per intero, come impostati nell'integrazione: quelli di tutto il periodo, anche se non è finito. Le percentuali (per esempio l'IVA) si applicano a tutto, tranne ai costi esclusi. È una stima: la bolletta può contenere anche conguagli e letture stimate.",
    future: "periodo futuro",
    period_total: "Totale del periodo",
    when: "Quando",
    fixed_costs: "Costi fissi",
    usage_cost: "Consumi",
    energy_cost: "Energia",
    with_fixed: "di cui costi fissi {x}",
    cost_breakdown: "Composizione del costo",
    billing_coverage: "Consumi acquisiti: {x} giorni su {n}",
    billing_missing: "Giorni senza dati: {days}",
    billing_missing_cost: "Costo storico incompleto per {n} giorni",
    billed_amount: "Importo fatturato",
    billing_estimate: "Costo stimato",
    billing_dispatch_estimate: "Dispacciamento stimato per {months}",
    kind_billing_period: "nel periodo",
    billing_distributor_days: "E-distribuzione: {n} giorni recuperati",
    billing_local_days: "Contatore locale: {n} giorni provvisori",
    billing_supplement_unavailable: "Dati delle fonti di riserva non disponibili",
    kind_monthly: "mensile",
    kind_bimonthly: "bimestrale",
    kind_yearly: "annuale",
    kind_per_kw_monthly: "€/kW al mese",
    kind_per_kwh: "per kWh",
    kind_percent: "percentuale",
    exempt: "escluso dalle percentuali",
    cat_comfort_ambientale: "Comfort ambientale (HVAC)",
    cat_standby: "Standby",
    cat_lavare: "Lavare",
    cat_elettronica_luci: "Elettronica e luci",
    cat_refrigerare: "Refrigerare",
    cat_cucinare: "Cucinare",
    cat_ricarica_elettrica: "Ricarica elettrica",
    cat_altro: "Altro",
  },
  en: {
    invoices_card: "Bills · Plenitude",
    invoices_card_desc: "Issued invoices and PDF downloads.",
    open_invoice: "Open PDF",
    invoice_due: "Due {due}",
    download_invoice: "Download PDF",
    archive_invoices: "Archive missing PDFs",
    no_invoices: "Invoice history is unavailable.",
    invoice_loading: "Contacting Plenitude…",
    invoice_error: "PDF unavailable. Try again shortly.",
    archive_counts: "Saved: {saved} · already present: {present} · failed: {failed}",
    consumption_card: "Plenitude: consumption",
    consumption_card_desc: "Electricity consumption chart with a chosen period, by band or by category.",
    billing_card: "Plenitude: current bill",
    billing_card_desc: "Consumption and cost of the current billing period (two months from a chosen day).",
    title: "Title",
    entry: "Supply",
    period: "Default period",
    view: "Default view",
    unit: "Default unit",
    view_label: "View",
    unit_label: "Unit",
    start_date: "First day of a billing period",
    months: "Length of the period",
    day: "Day",
    week: "Week",
    month: "Month",
    year: "Year",
    total: "Total",
    bands: "Bands",
    categories: "Categories",
    kwh: "kWh",
    eur: "€",
    one_month: "1 month",
    two_months: "2 months",
    consumption: "Consumption",
    cost: "Cost",
    default_title: "Electricity consumption",
    default_billing_title: "Current bill",
    previous: "Previous period",
    next: "Next period",
    latest: "Latest data",
    table: "Table",
    chart: "Chart",
    no_data: "No data",
    not_configured: "Eni Plenitude integration not configured or not loaded yet.",
    loading: "Loading…",
    error: "Error reading the statistics",
    data_until: "Data until",
    categories_daily: "Categories are daily estimates: choose week, month or year.",
    categories_kwh_only: "Categories are in kWh only.",
    no_price: "Set the price in the integration options to see the cost.",
    period_label: "Period",
    so_far: "so far",
    day_of: "day {x} of {n}",
    estimate: "Estimate at the end of the period · {day}",
    estimate_note: "the days to come count {x} a day, the average of the last {n} days with data",
    estimate_note_solar: "the days to come count {x} a day, the average of the last {n} days with the solar system working",
    estimate_note_no_solar: "the days to come count {x} a day, the average of the last {n} days with the solar system stopped",
    estimate_note_jump: "the days to come count {x} a day, the average of the last {n} days with data, since the consumption rose",
    choose_start: "Choose the first day of a billing period in the card settings.",
    cost_note:
      "The cost is kWh × (price of the band + costs per kWh), plus the periodic costs (monthly, two-monthly, yearly, per kW per month) in full, as set in the integration: those of the whole period, also while it is not over. The percentages (VAT, for example) apply to everything but the costs excluded from them. It is an estimate: the bill may also contain adjustments and estimated readings.",
    future: "future period",
    period_total: "Period total",
    when: "When",
    fixed_costs: "Fixed costs",
    usage_cost: "Consumption",
    energy_cost: "Energy",
    with_fixed: "of which fixed costs {x}",
    cost_breakdown: "Cost breakdown",
    billing_coverage: "Consumption data: {x} of {n} days",
    billing_missing: "Days without data: {days}",
    billing_missing_cost: "Historical cost missing for {n} days",
    billed_amount: "Invoiced amount",
    billing_estimate: "Estimated cost",
    billing_dispatch_estimate: "Estimated dispatching charges for {months}",
    kind_billing_period: "in this period",
    billing_distributor_days: "Distributor: {n} recovered days",
    billing_local_days: "Local meter: {n} provisional days",
    billing_supplement_unavailable: "Backup consumption data unavailable",
    kind_monthly: "monthly",
    kind_bimonthly: "every two months",
    kind_yearly: "yearly",
    kind_per_kw_monthly: "per kW per month",
    kind_per_kwh: "per kWh",
    kind_percent: "percentage",
    exempt: "excluded from the percentages",
    cat_comfort_ambientale: "Heating and cooling (HVAC)",
    cat_standby: "Standby",
    cat_lavare: "Washing",
    cat_elettronica_luci: "Electronics and lighting",
    cat_refrigerare: "Refrigeration",
    cat_cucinare: "Cooking",
    cat_ricarica_elettrica: "EV charging",
    cat_altro: "Other",
  },
};

/** Language of the user's profile where there is no ``hass`` (card picker, editor): the frontend's own, then the
 * page's (set by the frontend once its translations are loaded), then the one saved by the profile, then the
 * browser's. */
function pageLang() {
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage?.getItem("selectedLanguage") || "null");
  } catch (err) {
    saved = null;
  }
  const hass = document.querySelector?.("home-assistant")?.hass;
  const code = hass?.locale?.language || hass?.language || document.documentElement.lang || saved || navigator.language || "en";
  return String(code).startsWith("it") ? "it" : "en";
}
const hassLang = (hass) => (((hass && (hass.locale?.language || hass.language)) || pageLang()).startsWith("it") ? "it" : "en");
const tr = (lang, key, vars = {}) =>
  (STRINGS[lang][key] ?? STRINGS.en[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ""));
/** In Italian the portal's own name of a category; in English ours, by key (the portal speaks Italian only). */
function categoryName(lang, category) {
  const ours = STRINGS[lang][`cat_${category.key}`];
  return (lang === "it" ? category.name || ours : ours || category.name) || category.key;
}

// --------------------------------------------------------------------------------------------- colors

// Categorical palette validated for CVD separation (adjacent pairs; the first three on all pairs) on the
// Home Assistant card surfaces, light #ffffff and dark #1c1c1c. Slots are assigned in fixed order.
// Slot 8 is a neutral gray for the fixed costs: not an entity hue, always labelled (3.4:1 and 5.3:1 contrast).
const PALETTE = {
  light: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948", "#8a8a8a"],
  dark: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#0ca30c", "#9085e9", "#e66767", "#8f8f8f"],
};
const FIXED_COLOR = 8;

// ---------------------------------------------------------------------------------------------- dates

const HOUR = 3600000;
const parseDay = (text) => {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
/** Same day of the month ``n`` months later, clamped to the length of that month (31 Jan + 1 = 28/29 Feb). */
const addMonths = (date, n, dayOfMonth = date.getDate()) => {
  const first = new Date(date.getFullYear(), date.getMonth() + n, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(dayOfMonth, daysInMonth(first.getFullYear(), first.getMonth())));
};
const startOfWeek = (date) => addDays(date, -((date.getDay() + 6) % 7)); // weeks start on Monday
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
const daysInYear = (y) => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365);

// Euro per year of a periodic cost, as computed by the integration (``yearly``, without the percentages; null for
// the costs per kWh and for the percentages).
const yearlyOf = (cost) => (cost.yearly === null || cost.yearly === undefined ? null : Number(cost.yearly));
const periodicCosts = (entry) => (entry.costs || []).filter((c) => yearlyOf(c) !== null);
const perKwhCosts = (entry) => (entry.costs || []).filter((c) => c.kind === "per_kwh");
const percentCosts = (entry) => (entry.costs || []).filter((c) => c.kind === "percent");
/** Sum of the costs per kWh subject to the percentages (or, with ``exempt``, of those that are not). */
const perKwhExtra = (entry, exempt = false) =>
  perKwhCosts(entry).filter((c) => Boolean(c.exempt) === exempt).reduce((a, c) => a + Number(c.amount), 0);
/** Sum of the percentages as a fraction (VAT at 10 %: 0.10). */
const percentRate = (entry) => percentCosts(entry).reduce((a, c) => a + Number(c.amount), 0) / 100;
/**
 * Euro per kWh of an hour in ``band`` (energy, costs per kWh, percentages), as the integration computes it; from
 * the prices and the costs if it does not say.
 */
const bandHourPrice = (entry, band) =>
  entry.hour_prices?.[band] ??
  ((entry.prices?.[band] ?? 0) + perKwhExtra(entry)) * (1 + percentRate(entry)) + perKwhExtra(entry, true);
/** Cost of the consumption as parts of a series: the kWh of each band times the price of its hours. */
const costParts = (entry) => ["f1", "f2", "f3"].map((band) => ({ id: entry.statistics[band], factor: bandHourPrice(entry, band) }));
/** What the percentages add to a cost: 1 + their sum, 1 for the costs excluded from them. */
const percentFactor = (entry, cost) => (cost.exempt ? 1 : 1 + percentRate(entry));

/**
 * Euro a month of the periodic costs (all of them, or ``items``): 1/12 of their euro per year, with the percentages
 * (VAT) on those not excluded; ``withPercent`` false: as entered, without them.
 */
const monthlyFixed = (entry, items = periodicCosts(entry), withPercent = true) =>
  items.reduce((a, c) => a + (yearlyOf(c) || 0) * (withPercent ? percentFactor(entry, c) : 1), 0) / 12;

/**
 * Periodic costs in each bucket, as entered: every calendar month from the month of the first day of the history
 * to the month of the last day with data carries 1/12 of the euro per year, split evenly among its days (and among
 * the real hours of a day: 23, 24 or 25). A month gets exactly its amount, also while it is not over; a year the
 * sum of its months; a week the share of its days. ``null`` where nothing applies, like the statistics.
 */
function fixedShares(entry, buckets, items = periodicCosts(entry)) {
  const monthly = monthlyFixed(entry, items);
  if (!monthly || !entry.prices || !entry.last_day) return buckets.map(() => null);
  const last = parseDay(entry.last_day);
  const first = entry.first_day ? parseDay(entry.first_day) : null;
  const from = first ? new Date(first.getFullYear(), first.getMonth(), 1).getTime() : -Infinity;
  const to = new Date(last.getFullYear(), last.getMonth() + 1, 1).getTime();
  return buckets.map((bucket) => {
    let total = null;
    for (let day = startOfDay(new Date(bucket.start)); day.getTime() < bucket.end; day = addDays(day, 1)) {
      const dayStart = day.getTime();
      const dayEnd = addDays(day, 1).getTime();
      if (dayStart < from || dayStart >= to) continue;
      const overlap = Math.min(bucket.end, dayEnd) - Math.max(bucket.start, dayStart);
      const perDay = monthly / daysInMonth(day.getFullYear(), day.getMonth());
      if (overlap > 0) total = (total || 0) + perDay * (overlap / (dayEnd - dayStart));
    }
    return total;
  });
}

/**
 * Periodic costs of a billing period of ``months`` months, as entered: the euro a month times the months of the
 * period, also while the period is not over. Nothing for a period that ends before the history starts.
 */
function billingFixed(entry, period, months, items = periodicCosts(entry), withPercent = true) {
  if (!entry.prices) return 0;
  if (entry.first_day && period.end <= parseDay(entry.first_day)) return 0;
  return monthlyFixed(entry, items, withPercent) * months;
}

/**
 * Cost of a period item by item, as in the bill: the energy, every cost without the percentages, then every
 * percentage on the base it applies to (energy, costs per kWh and periodic costs not excluded). ``usageEur`` has
 * the percentages in it, like the price of the hours: kWh x ((price + taxed per kWh) x (1 + rate) + exempt per kWh),
 * so the energy is taken back out of it. The rows add up to ``usageEur + fixed``.
 */
function costBreakdown(entry, usageEur, kwh, fixedOf) {
  const rate = percentRate(entry);
  const taxedUsage = (usageEur - kwh * perKwhExtra(entry, true)) / (1 + rate);
  const rows = [{ key: "energy", cost: null, value: taxedUsage - kwh * perKwhExtra(entry) }];
  for (const c of perKwhCosts(entry)) rows.push({ key: "cost", cost: c, value: kwh * Number(c.amount) });
  for (const c of periodicCosts(entry)) rows.push({ key: "cost", cost: c, value: fixedOf([c], false) });
  const taxedFixed = fixedOf(periodicCosts(entry).filter((c) => !c.exempt), false);
  for (const c of percentCosts(entry)) rows.push({ key: "cost", cost: c, value: (Number(c.amount) / 100) * (taxedUsage + taxedFixed) });
  return rows;
}
const sumValues = (values) => (values || []).reduce((a, v) => a + (v || 0), 0);

/** Range of a period around ``anchor``: start, end (exclusive), statistics period and buckets. */
function periodRange(period, anchor) {
  let start;
  let end;
  if (period === "day") {
    start = startOfDay(anchor);
    end = addDays(start, 1);
    const buckets = [];
    for (let t = start.getTime(); t < end.getTime(); t += HOUR) buckets.push({ start: t, end: t + HOUR });
    return { start, end, stat: "hour", buckets }; // 23, 24 or 25 hours: real time, not wall-clock time
  }
  if (period === "year") {
    start = new Date(anchor.getFullYear(), 0, 1);
    end = new Date(anchor.getFullYear() + 1, 0, 1);
    const buckets = [];
    for (let m = 0; m < 12; m++) {
      buckets.push({ start: new Date(start.getFullYear(), m, 1).getTime(), end: new Date(start.getFullYear(), m + 1, 1).getTime() });
    }
    return { start, end, stat: "month", buckets };
  }
  if (period === "week") {
    start = startOfWeek(anchor);
    end = addDays(start, 7);
  } else {
    start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
  }
  return { start, end, stat: "day", buckets: dayBuckets(start, end) };
}

function dayBuckets(start, end) {
  const buckets = [];
  for (let d = start; d < end; d = addDays(d, 1)) buckets.push({ start: d.getTime(), end: addDays(d, 1).getTime() });
  return buckets;
}

function shiftAnchor(period, anchor, direction) {
  if (period === "day") return addDays(anchor, direction);
  if (period === "week") return addDays(anchor, 7 * direction);
  if (period === "month") return new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1);
  return new Date(anchor.getFullYear() + direction, 0, 1);
}

// ----------------------------------------------------------------------------------------- formatting

const fmt = (lang) => {
  const locale = lang === "it" ? "it-IT" : "en-GB";
  const number = (max) => new Intl.NumberFormat(locale, { maximumFractionDigits: max, minimumFractionDigits: 0 });
  const euro = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const euroRound = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const date = (value, options) => new Intl.DateTimeFormat(locale, options).format(value);
  return {
    kwh: (v) => `${number(v < 1 ? 3 : v < 10 ? 2 : v < 100 ? 1 : 0).format(v)} kWh`,
    eur: (v) => euro.format(v),
    eurRound: (v) => euroRound.format(v), // a forecast: cents would be false precision
    number: (v) => number(3).format(v),
    percent: (v) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 4 }).format(v / 100),
    tick: (v, unit) => (unit === "eur" ? euro.format(v).replace(/[,.]00(?=\D|$)/, "") : number(v < 10 ? 1 : 0).format(v)),
    date,
    dayLong: (d) => date(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    dayShort: (d) => date(d, { weekday: "short", day: "numeric", month: "short" }),
    dayMonth: (d) => date(d, { day: "numeric", month: "short" }),
    dayMonthYear: (d) => date(d, { day: "numeric", month: "short", year: "numeric" }),
    monthYear: (d) => date(d, { month: "long", year: "numeric" }),
    monthShort: (d) => date(d, { month: "short" }),
    hour: (t) => String(new Date(t).getHours()).padStart(2, "0"),
  };
};

// ------------------------------------------------------------------------------------------ data access

const INFO_MAX_AGE = 5 * 60000; // the integration's description is asked again at most every 5 minutes...
const CHECK_EVERY = 60000; // ...and each card looks at it at most once a minute, on the updates of hass
const infoCache = new WeakMap();

/**
 * The integration's description of its supplies (statistics, prices, costs, data version), one request at a time
 * for all the cards of a connection. ``maxAge`` Infinity: whatever is known, without waiting for the network.
 */
async function getInfo(hass, maxAge = INFO_MAX_AGE) {
  const key = hass.connection || hass;
  const cached = infoCache.get(key);
  if (cached && Date.now() - cached.time < maxAge) return cached.promise;
  const promise = hass.callWS({ type: "plenitude/info" }).catch((err) => {
    if (infoCache.get(key)?.promise === promise) infoCache.delete(key);
    throw err;
  });
  infoCache.set(key, { promise, time: Date.now() });
  return promise;
}

const pickEntry = (info, entryId) =>
  (info.entries || []).find((e) => e.entry_id === entryId) || (info.entries || [])[0] || null;

/** Every statistic of a supply: what is read for a period serves all the views and units of the cards. */
function statisticIds(entry) {
  const s = entry.statistics;
  return [s.consumo, s.f1, s.f2, s.f3, s.costo, ...(entry.categories || []).map((c) => c.statistic_id)].filter(Boolean);
}

const STORE_PREFIX = "plenitude-cards:";
const STORE_MAX = 40; // periods kept in the browser's storage (a few kB each)
const MEMORY_MAX = 80;
const memory = new Map(); // key -> promise of the changes, shared by all the cards of the page

/** Periods already read, in the browser's localStorage. Best effort: blocked or full storage means memory only. */
const browserStore = {
  get(key) {
    try {
      const raw = window.localStorage?.getItem(STORE_PREFIX + key);
      return raw ? JSON.parse(raw).changes : null;
    } catch (err) {
      return null;
    }
  },
  set(key, supply, version, changes) {
    try {
      const storage = window.localStorage;
      if (!storage) return;
      const ours = [];
      for (let i = 0; i < storage.length; i++) {
        const name = storage.key(i);
        if (name?.startsWith(STORE_PREFIX)) ours.push(name);
      }
      const kept = [];
      for (const name of ours) {
        // Other versions of the same supply are of no use any more.
        if (name.startsWith(`${STORE_PREFIX}${supply}|`) && !name.startsWith(`${STORE_PREFIX}${supply}|${version}|`)) storage.removeItem(name);
        else kept.push(name);
      }
      if (kept.length >= STORE_MAX) {
        const saved = (name) => {
          try {
            return JSON.parse(storage.getItem(name)).saved || 0;
          } catch (err) {
            return 0;
          }
        };
        kept.sort((a, b) => saved(a) - saved(b));
        for (const name of kept.slice(0, kept.length - STORE_MAX + 1)) storage.removeItem(name);
      }
      storage.setItem(STORE_PREFIX + key, JSON.stringify({ saved: Date.now(), changes }));
    } catch (err) {
      // Storage blocked or full: the data stay in memory.
    }
  },
};

/**
 * Change per bucket of every statistic of the supply in ``range``: ``{id: [number | null, ...]}``, read once per
 * data version of the integration, then from memory or from the browser's storage. The result is shared: read only.
 */
function getChanges(hass, entry, range) {
  const version = entry.version ?? "none";
  const key = `${entry.entry_id}|${version}|cost-stat|${range.stat}|${range.start.getTime()}|${range.end.getTime()}`;
  if (memory.has(key)) return memory.get(key);
  const stored = browserStore.get(key);
  const promise = stored
    ? Promise.resolve(stored)
    : fetchChanges(hass, statisticIds(entry), range).then((changes) => {
        browserStore.set(key, entry.entry_id, version, changes);
        return changes;
      });
  memory.set(key, promise);
  promise.catch(() => memory.delete(key));
  while (memory.size > MEMORY_MAX) memory.delete(memory.keys().next().value);
  return promise;
}

/** Change per bucket of each statistic: ``{id: [number | null, ...]}``. */
async function fetchChanges(hass, ids, range) {
  const wanted = ids.filter(Boolean);
  const result = Object.fromEntries(wanted.map((id) => [id, range.buckets.map(() => null)]));
  if (!wanted.length) return result;
  const rows = await hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: range.start.toISOString(),
    end_time: range.end.toISOString(),
    statistic_ids: wanted,
    period: range.stat,
    types: ["change"],
  });
  for (const id of wanted) {
    for (const row of rows[id] || []) {
      const index = range.buckets.findIndex((b) => row.start >= b.start && row.start < b.end);
      if (index >= 0 && Number.isFinite(row.change)) result[id][index] = (result[id][index] ?? 0) + row.change;
    }
  }
  return result;
}

/**
 * Production of the solar system per bucket, ``null`` without one: the statistic chosen in the options of the
 * integration, otherwise the solar sources of the Energy dashboard, summed. It only refines the forecast of the bill:
 * an error is the same as no solar system.
 */
async function solarProduction(hass, entry, range) {
  try {
    let ids = [entry.solar_production];
    if (!ids[0]) {
      const prefs = await hass.callWS({ type: "energy/get_prefs" }); // an error when nobody has set the dashboard
      ids = (prefs.energy_sources || []).filter((s) => s.type === "solar" && s.stat_energy_from).map((s) => s.stat_energy_from);
    }
    if (!ids.length) return null;
    const changes = await fetchChanges(hass, [...new Set(ids)], range);
    return range.buckets.map((_, i) => {
      const values = Object.values(changes).map((c) => c[i]).filter(Number.isFinite);
      return values.length ? sumValues(values) : null;
    });
  } catch (err) {
    return null;
  }
}

/**
 * Series to draw for a view and a unit. Each series sums some statistics, each times a factor (the price,
 * for costs by band). Colors are fixed per entity: F1 is always slot 1, a category always its own slot.
 */
function buildSeries(entry, view, unit, lang) {
  const s = entry.statistics;
  if (view === "categories") {
    return entry.categories.map((c, i) => ({ key: c.key, name: categoryName(lang, c), color: i, parts: [{ id: c.statistic_id, factor: 1 }] }));
  }
  if (view === "bands") {
    const factor = (band) => (unit === "eur" ? bandHourPrice(entry, band) : 1);
    if (entry.price_mode === "two") {
      return [
        { key: "f1", name: "F1", color: 0, parts: [{ id: s.f1, factor: factor("f1") }] },
        { key: "f23", name: "F23", color: 1, parts: [{ id: s.f2, factor: factor("f2") }, { id: s.f3, factor: factor("f3") }] },
      ];
    }
    return ["f1", "f2", "f3"].map((band, i) => ({
      key: band,
      name: band.toUpperCase(),
      color: i,
      parts: [{ id: s[band], factor: factor(band) }],
    }));
  }
  if (unit === "eur") return [{ key: "cost", name: tr(lang, "cost"), color: 0, parts: costParts(entry) }];
  return [{ key: "total", name: tr(lang, "consumption"), color: 0, parts: [{ id: s.consumo, factor: 1 }] }];
}

/** Cost of the consumption in each of ``count`` buckets (``values``, null without data) and in all (``total``). */
const usageCost = (entry, changes, count) => seriesValues([{ parts: costParts(entry) }], changes, count)[0];

const billingMonth = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

function billingUsage(entry, changes, energy, size, buckets = [], dispatch) {
  const estimatedDispatch = new Set();
  const values = (changes[entry.statistics.costo] || Array(size).fill(null)).map((value, index) => {
    if (!Number.isFinite(value) || !Number.isFinite(energy[index])
        || !Number.isFinite(dispatch?.included_rate) || !buckets[index]) return value;
    const day = new Date(buckets[index].start);
    const rate = dispatch.monthly?.[billingMonth(day)];
    if (!Number.isFinite(rate)) {
      if (energy[index] > 0) estimatedDispatch.add(billingMonth(day));
      return value;
    }
    return value + energy[index] * (rate - dispatch.included_rate) * (1 + percentRate(entry));
  });
  const measured = energy.filter(Number.isFinite).length;
  const missingCostDays = energy.filter((kwh, index) => Number.isFinite(kwh) && !Number.isFinite(values[index])).length;
  const total = measured && !missingCostDays
    ? sumValues(values.filter((_, index) => Number.isFinite(energy[index])))
    : null;
  return { values, total, missingCostDays, estimatedDispatch: [...estimatedDispatch] };
}

function seriesValues(series, changes, count) {
  return series.map((serie) => {
    const values = [];
    for (let i = 0; i < count; i++) {
      let value = null;
      for (const part of serie.parts) {
        const change = changes[part.id]?.[i];
        if (change !== null && change !== undefined) value = (value || 0) + change * part.factor;
      }
      values.push(value);
    }
    return { ...serie, values, total: values.reduce((a, v) => a + (v || 0), 0) };
  });
}

// ------------------------------------------------------------------------------------------------ DOM

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (name === "text") node.textContent = value;
    else node.setAttribute(name, value === true ? "" : value);
  }
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

const SVG = "http://www.w3.org/2000/svg";
function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (name === "text") node.textContent = value;
    else if (value !== null && value !== undefined) node.setAttribute(name, value);
  }
  for (const child of [].concat(children)) if (child) node.append(child);
  return node;
}

function niceTicks(max) {
  if (!(max > 0)) return [0, 1];
  const rough = max / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) || 10 * power;
  const ticks = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/** Rounded data-end (4px) at the top, square at the baseline. */
function topRoundedBar(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + radius}Q${x},${y} ${x + radius},${y}H${x + w - radius}Q${x + w},${y} ${x + w},${y + radius}V${y + h}Z`;
}

/**
 * Stacked column chart. ``series``: [{name, color, values}], ``labels``: x labels (sparse ones are skipped),
 * ``onHover(index, x, y)`` / ``onLeave()`` drive the tooltip. Every column is a focusable hit target.
 */
function columnChart({ width, height, series, labels, colors, unit, format, onHover, onLeave, ariaLabel }) {
  const margin = { top: 8, right: 4, bottom: 22, left: 44 };
  const plotW = Math.max(40, width - margin.left - margin.right);
  const plotH = height - margin.top - margin.bottom;
  const count = labels.length;
  const totals = labels.map((_, i) => series.reduce((a, s) => a + Math.max(0, s.values[i] || 0), 0));
  const ticks = niceTicks(Math.max(...totals, 0));
  const top = ticks[ticks.length - 1] || 1;
  const y = (v) => margin.top + plotH - (v / top) * plotH;
  const slot = plotW / count;
  const barW = Math.max(2, Math.min(24, slot * 0.7));

  const root = svg("svg", { width, height, viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": ariaLabel });
  const grid = svg("g", { class: "grid" });
  for (const tick of ticks) {
    grid.append(svg("line", { x1: margin.left, x2: margin.left + plotW, y1: y(tick), y2: y(tick) }));
    grid.append(svg("text", { x: margin.left - 6, y: y(tick) + 4, "text-anchor": "end", text: format.tick(tick, unit) }));
  }
  root.append(grid);

  const every = Math.ceil(count / Math.max(1, Math.floor(plotW / 34)));
  const axis = svg("g", { class: "axis" });
  labels.forEach((label, i) => {
    if (i % every === 0) {
      axis.append(svg("text", { x: margin.left + slot * i + slot / 2, y: height - 6, "text-anchor": "middle", text: label }));
    }
  });
  axis.append(svg("line", { class: "baseline", x1: margin.left, x2: margin.left + plotW, y1: y(0), y2: y(0) }));
  root.append(axis);

  const bars = svg("g", { class: "bars" });
  const columns = [];
  for (let i = 0; i < count; i++) {
    const column = svg("g", { class: "column" });
    const x = margin.left + slot * i + (slot - barW) / 2;
    const segments = series.map((s, k) => ({ value: Math.max(0, s.values[i] || 0), color: colors[s.color], k })).filter((s) => s.value > 0);
    let base = 0;
    segments.forEach((segment, n) => {
      const y0 = y(base);
      const y1 = y(base + segment.value);
      base += segment.value;
      const gapBelow = n > 0 ? 1 : 0; // 2px surface gap between touching segments
      const gapAbove = n < segments.length - 1 ? 1 : 0;
      const h = y0 - y1 - gapBelow - gapAbove;
      if (h <= 0.4) return;
      const top = y1 + gapAbove;
      if (n === segments.length - 1) column.append(svg("path", { d: topRoundedBar(x, top, barW, h, 4), fill: segment.color }));
      else column.append(svg("rect", { x, y: top, width: barW, height: h, fill: segment.color }));
    });
    const hit = svg("rect", {
      class: "hit",
      x: margin.left + slot * i,
      y: margin.top,
      width: slot,
      height: plotH,
      tabindex: 0,
      "aria-label": labels[i],
    });
    const show = () => {
      root.classList.add("hovering");
      columns.forEach((c, j) => c.classList.toggle("active", j === i));
      onHover(i, margin.left + slot * i + slot / 2, y(totals[i]));
    };
    const hide = () => {
      root.classList.remove("hovering");
      columns.forEach((c) => c.classList.remove("active"));
      onLeave();
    };
    hit.addEventListener("pointerenter", show);
    hit.addEventListener("pointermove", show);
    hit.addEventListener("focus", show);
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("blur", hide);
    column.append(hit);
    columns.push(column);
    bars.append(column);
  }
  root.append(bars);
  return root;
}

const STYLE = `
  :host { display: block; }
  ha-card { padding: 16px; box-sizing: border-box; position: relative; overflow: visible; }
  ha-card.placeholder { min-height: 360px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  h2 { margin: 0; font-size: 1.15rem; font-weight: 500; color: var(--primary-text-color); }
  .sub { color: var(--secondary-text-color); font-size: 0.9rem; }
  .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 12px 0 8px; }
  .group { display: inline-flex; border: 1px solid var(--divider-color); border-radius: 8px; overflow: hidden; }
  .group button { border: 0; border-right: 1px solid var(--divider-color); }
  .group button:last-child { border-right: 0; }
  button {
    font: inherit; font-size: 0.85rem; color: var(--primary-text-color); background: transparent;
    padding: 4px 10px; cursor: pointer; min-height: 30px; border: 1px solid var(--divider-color); border-radius: 8px;
  }
  .group button { border-radius: 0; }
  button[aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  button:disabled { opacity: 0.4; cursor: default; }
  button:focus-visible, .hit:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
  .nav { display: inline-flex; gap: 4px; align-items: center; }
  .nav button { padding: 4px 8px; }
  .spacer { flex: 1; }
  .summary { display: flex; flex-wrap: wrap; gap: 4px 16px; align-items: baseline; margin: 4px 0 8px; }
  .big { font-size: 1.6rem; font-weight: 600; color: var(--primary-text-color); }
  .second { color: var(--secondary-text-color); }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 4px 0 6px; font-size: 0.85rem; color: var(--secondary-text-color); }
  .legend span.key { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
  .legend b { color: var(--primary-text-color); font-weight: 500; margin-left: 4px; }
  .chart { position: relative; }
  .chart.loading { opacity: 0.5; }
  svg { display: block; overflow: visible; font-size: 11px; }
  svg .grid line { stroke: var(--divider-color); stroke-width: 1; }
  svg .grid text, svg .axis text { fill: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  svg .axis .baseline { stroke: var(--secondary-text-color); stroke-opacity: 0.5; }
  svg .hit { fill: transparent; outline: none; }
  svg.hovering .column:not(.active) path, svg.hovering .column:not(.active) rect:not(.hit) { opacity: 0.55; }
  .tooltip {
    position: absolute; pointer-events: none; z-index: 2; min-width: 120px; padding: 8px 10px; border-radius: 8px;
    background: var(--card-background-color, #fff); color: var(--primary-text-color);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25); font-size: 0.82rem; transform: translate(-50%, calc(-100% - 10px));
    white-space: nowrap;
  }
  .tooltip .when { color: var(--secondary-text-color); margin-bottom: 4px; }
  .tooltip .row { display: flex; align-items: center; gap: 6px; }
  .tooltip .row b { font-weight: 600; }
  .tooltip .line { display: inline-block; width: 12px; height: 2px; border-radius: 1px; }
  .tooltip .row.sum { border-top: 1px solid var(--divider-color); margin-top: 4px; padding-top: 4px; }
  .note { color: var(--secondary-text-color); font-size: 0.85rem; margin: 6px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
  th, td { text-align: right; padding: 3px 6px; border-bottom: 1px solid var(--divider-color); color: var(--primary-text-color); }
  th:first-child, td:first-child { text-align: left; }
  th { color: var(--secondary-text-color); font-weight: 500; }
  .tablewrap { max-height: 320px; overflow: auto; }
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; margin: 10px 0; }
  .tile .label { color: var(--secondary-text-color); font-size: 0.85rem; }
  .tile .value { font-size: 1.7rem; font-weight: 600; color: var(--primary-text-color); }
  .tile.forecast {
    grid-column: 1 / -1; padding: 10px 14px; border-radius: 10px; border-left: 4px solid var(--primary-color);
    background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
  }
  .tile.forecast .label { color: var(--primary-text-color); font-weight: 500; }
  .tile.forecast .value { font-size: 2.2rem; line-height: 1.25; }
  .tile.forecast .value small { font-size: 1.1rem; font-weight: 500; color: var(--secondary-text-color); margin-left: 6px; white-space: nowrap; }
  .tile.forecast .note { margin: 2px 0 0; }
  .meter { height: 8px; border-radius: 4px; background: var(--divider-color); overflow: hidden; margin: 6px 0 2px; }
  .meter div { height: 100%; background: var(--primary-color); border-radius: 4px; }
  .segbar { display: flex; gap: 2px; height: 8px; margin: 10px 0 6px; }
  .segbar div { height: 100%; border-radius: 4px; }
  .breakdown { margin: 6px 0 8px; font-size: 0.85rem; }
  .breakdown summary { cursor: pointer; color: var(--secondary-text-color); margin-bottom: 4px; }
  .breakdown .kind { color: var(--secondary-text-color); }
  .breakdown tfoot th { color: var(--primary-text-color); font-weight: 600; text-align: right; }
  .breakdown tfoot th:first-child { text-align: left; }
  .footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
`;

/** Common machinery: config, hass, loading, tooltip, resize. */
class PlenitudeBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._loadedAt = 0;
    this._checkedAt = 0;
    this._token = 0;
    this._width = 360;
  }

  set hass(hass) {
    const first = !this._hass;
    const darkChanged = this._hass && !!this._hass.themes?.darkMode !== !!hass.themes?.darkMode;
    this._hass = hass;
    if (first) {
      this._load();
      return;
    }
    if (darkChanged) this._render();
    if (Date.now() - this._checkedAt > CHECK_EVERY) this._check();
  }

  /** Has the integration written new data, or changed prices or costs? Then read again (from the cache if possible). */
  async _check() {
    this._checkedAt = Date.now();
    if (!this._config) return;
    if (this._entry === undefined) {
      if (this._error) this._load(); // the first reading failed: try again
      return;
    }
    try {
      // Integration not loaded yet (Home Assistant starting): look again every minute, not every five.
      const info = await getInfo(this._hass, this._entry ? INFO_MAX_AGE : CHECK_EVERY);
      const entry = pickEntry(info, this._config.entry);
      if (JSON.stringify(entry) !== JSON.stringify(this._entry)) this._load();
    } catch (err) {
      // Not reachable now: the card keeps what it shows and looks again later.
    }
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    this._resize = new ResizeObserver(() => {
      const width = Math.round(this.clientWidth || 360);
      if (Math.abs(width - this._width) > 4) {
        this._width = width;
        this._render();
      }
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    this._resize?.disconnect();
  }

  get _lang() {
    return hassLang(this._hass);
  }

  get _colors() {
    return this._hass?.themes?.darkMode ? PALETTE.dark : PALETTE.light;
  }

  _shell(children, placeholder = false) {
    // While loading the first time, the card keeps about its final height: the dashboard does not jump.
    const card = el("ha-card", { class: placeholder ? "placeholder" : null }, children);
    this.shadowRoot.replaceChildren(el("style", { text: STYLE }), card);
    return card;
  }

  _tooltip(container, chartWidth, index, x, y, build) {
    container.querySelector(".tooltip")?.remove();
    const tip = el("div", { class: "tooltip" }, build(index));
    const left = Math.min(Math.max(x, 70), chartWidth - 70);
    tip.style.left = `${left}px`;
    tip.style.top = `${Math.max(y, 40)}px`;
    container.append(tip);
  }

  _hideTooltip(container) {
    container.querySelector(".tooltip")?.remove();
  }

  /**
   * Read the data of the card. What is in the cache arrives within the same task, so a card that Home Assistant
   * re-creates shows its data at once; the description of the integration is the last one known (``_check``
   * looks for a newer one right after). Real requests show the loading state only if they take a while.
   */
  async _load() {
    if (!this._hass || !this._config) return;
    const token = ++this._token;
    if (!this._data) this._render();
    const slow = setTimeout(() => {
      if (token !== this._token) return;
      this._loading = true;
      this._render();
    }, 150);
    try {
      const info = await getInfo(this._hass, Infinity);
      const entry = pickEntry(info, this._config.entry);
      const data = entry ? await this._fetch(entry) : null;
      if (token !== this._token) return;
      this._entry = entry;
      this._data = data;
      this._error = null;
      this._loadedAt = Date.now();
    } catch (err) {
      if (token !== this._token) return;
      this._error = err?.message || String(err);
    } finally {
      clearTimeout(slow);
    }
    this._loading = false;
    this._render();
  }

  _toolbarButton(label, pressed, onclick, disabled = false, title = null) {
    return el("button", { "aria-pressed": pressed ? "true" : "false", onclick, disabled, title, text: label });
  }

  getCardSize() {
    return 6;
  }
}

// ------------------------------------------------------------------------------------ consumption card

const PERIODS = ["day", "week", "month", "year"];
const VIEWS = ["total", "bands", "categories"];

class PlenitudeConsumptionCard extends PlenitudeBase {
  static getConfigForm() {
    const lang = pageLang();
    const options = (values) => values.map((value) => ({ value, label: tr(lang, value) }));
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entry", selector: { config_entry: { integration: "plenitude" } } },
        { name: "period", selector: { select: { mode: "dropdown", options: options(PERIODS) } } },
        { name: "view", selector: { select: { mode: "dropdown", options: options(VIEWS) } } },
        { name: "unit", selector: { select: { mode: "dropdown", options: options(["kwh", "eur"]) } } },
      ],
      computeLabel: (schema) => tr(lang, schema.name),
    };
  }

  static getStubConfig() {
    return { period: "month", view: "bands", unit: "kwh" };
  }

  setConfig(config) {
    const period = PERIODS.includes(config.period) ? config.period : "month";
    const view = VIEWS.includes(config.view) ? config.view : "bands";
    const unit = config.unit === "eur" ? "eur" : "kwh";
    this._config = { ...config, period, view, unit };
    this._period = period;
    this._view = view;
    this._unit = unit;
    this._anchor = null;
    this._showTable = false;
    this._load();
  }

  _effective(entry) {
    // Categories exist per day: not in the day view, and only in kWh.
    let view = this._view;
    let unit = this._unit;
    if (!entry?.prices && unit === "eur") unit = "kwh";
    if (view === "categories") unit = "kwh";
    return { view, unit, categoriesBlocked: view === "categories" && this._period === "day" };
  }

  async _fetch(entry) {
    if (!this._anchor) this._anchor = entry.last_day ? parseDay(entry.last_day) : addDays(new Date(), -2);
    const range = periodRange(this._period, this._anchor);
    const { view, unit, categoriesBlocked } = this._effective(entry);
    const series = categoriesBlocked ? [] : buildSeries(entry, view, unit, this._lang);
    // Every statistic of the period at once (one request, then the cache): views and units switch at once.
    const changes = await getChanges(this._hass, entry, range);
    const values = seriesValues(series, changes, range.buckets.length);
    // Fixed costs: in the totals always, in the chart as the bottom segment of the columns in euro.
    const fixed = fixedShares(entry, range.buckets);
    const fixedTotal = sumValues(fixed);
    if (unit === "eur" && fixedTotal > 0 && !categoriesBlocked) {
      if (view === "total") values[0].name = tr(this._lang, "usage_cost");
      values.unshift({ key: "fixed", name: tr(this._lang, "fixed_costs"), color: FIXED_COLOR, parts: [], values: fixed, total: fixedTotal });
    }
    return { range, series: values, changes, view, unit, categoriesBlocked, fixedTotal };
  }

  _go(direction) {
    this._anchor = shiftAnchor(this._period, this._anchor || new Date(), direction);
    this._load();
  }

  _render() {
    const lang = this._lang;
    const f = fmt(lang);
    const title = this._config?.title || tr(lang, "default_title");
    if (!this._config) return;
    if (!this._data && !this._error) {
      const missing = this._entry === null;
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: missing ? tr(lang, "not_configured") : tr(lang, "loading") })], !missing);
      return;
    }
    if (this._error && !this._data) {
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: `${tr(lang, "error")}: ${this._error}` })]);
      return;
    }
    const entry = this._entry;
    if (!entry) {
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: tr(lang, "not_configured") })]);
      return;
    }
    const { range, series, changes, view, unit, categoriesBlocked } = this._data;
    const start = range.start;
    const subtitle = {
      day: () => f.dayLong(start),
      week: () => `${f.dayMonth(start)} – ${f.dayMonthYear(addDays(range.end, -1))}`,
      month: () => f.monthYear(start),
      year: () => String(start.getFullYear()),
    }[this._period]();

    const sumOf = (id) => (id ? (changes[id] || []).reduce((a, v) => a + (v || 0), 0) : null);
    const hasAny = (id) => id && (changes[id] || []).some((v) => v !== null);
    const kwhTotal = sumOf(entry.statistics.consumo);
    const fixedTotal = this._data.fixedTotal || 0;
    const eurTotal = entry.statistics.costo ? usageCost(entry, changes, range.buckets.length).total + fixedTotal : null;

    const periodButtons = el(
      "div",
      { class: "group", role: "group", "aria-label": tr(lang, "period_label") },
      PERIODS.map((p) =>
        this._toolbarButton(tr(lang, p), this._period === p, () => {
          this._period = p;
          this._load();
        }),
      ),
    );
    const nav = el("div", { class: "nav" }, [
      el("button", { title: tr(lang, "previous"), "aria-label": tr(lang, "previous"), onclick: () => this._go(-1), text: "‹" }),
      el("button", { title: tr(lang, "next"), "aria-label": tr(lang, "next"), onclick: () => this._go(1), text: "›" }),
      el("button", {
        onclick: () => {
          this._anchor = entry.last_day ? parseDay(entry.last_day) : new Date();
          this._load();
        },
        text: tr(lang, "latest"),
      }),
    ]);
    const viewButtons = el(
      "div",
      { class: "group", role: "group", "aria-label": tr(lang, "view_label") },
      VIEWS.map((v) =>
        this._toolbarButton(tr(lang, v), this._view === v, () => {
          this._view = v;
          this._load();
        }),
      ),
    );
    const unitButtons = el(
      "div",
      { class: "group", role: "group", "aria-label": tr(lang, "unit_label") },
      ["kwh", "eur"].map((u) =>
        this._toolbarButton(
          tr(lang, u),
          unit === u,
          () => {
            this._unit = u;
            this._load();
          },
          u === "eur" && (!entry.prices || view === "categories"),
          u === "eur" && !entry.prices ? tr(lang, "no_price") : u === "eur" && view === "categories" ? tr(lang, "categories_kwh_only") : null,
        ),
      ),
    );

    const summary = el("div", { class: "summary" }, [
      el("span", { class: "big", text: hasAny(entry.statistics.consumo) ? (unit === "eur" && eurTotal !== null ? f.eur(eurTotal) : f.kwh(kwhTotal)) : tr(lang, "no_data") }),
      hasAny(entry.statistics.consumo) && eurTotal !== null
        ? el("span", { class: "second", text: unit === "eur" ? f.kwh(kwhTotal) : f.eur(eurTotal) })
        : null,
      hasAny(entry.statistics.consumo) && eurTotal !== null && fixedTotal > 0
        ? el("span", { class: "second", text: tr(lang, "with_fixed", { x: f.eur(fixedTotal) }) })
        : null,
    ]);

    const children = [
      el("div", { class: "head" }, [el("h2", { text: title }), el("span", { class: "sub", text: subtitle })]),
      el("div", { class: "controls" }, [periodButtons, nav]),
      el("div", { class: "controls" }, [viewButtons, unitButtons]),
      summary,
    ];

    if (categoriesBlocked) {
      children.push(el("p", { class: "note", text: tr(lang, "categories_daily") }));
    } else {
      const format = unit === "eur" ? f.eur : f.kwh;
      if (series.length > 1) {
        children.push(
          el(
            "div",
            { class: "legend" },
            series.map((s) => el("span", {}, [el("span", { class: "key", style: `background:${this._colors[s.color]}` }), s.name, el("b", { text: format(s.total) })])),
          ),
        );
      }
      const labels = range.buckets.map((b) => {
        const d = new Date(b.start);
        if (this._period === "day") return f.hour(b.start);
        if (this._period === "week") return f.date(d, { weekday: "short" });
        if (this._period === "month") return String(d.getDate());
        return f.monthShort(d);
      });
      const when = (i) => {
        const b = range.buckets[i];
        const d = new Date(b.start);
        if (this._period === "day") return `${f.dayMonth(d)}, ${f.hour(b.start)}:00–${f.hour(b.end)}:00`;
        if (this._period === "year") return f.monthYear(d);
        return f.dayShort(d);
      };
      const chartBox = el("div", { class: `chart${this._loading ? " loading" : ""}` });
      if (this._showTable) {
        chartBox.append(this._table(series, range, when, format, lang));
      } else {
        const width = Math.max(220, this._width - 32);
        chartBox.append(
          columnChart({
            width,
            height: 200,
            series,
            labels,
            colors: this._colors,
            unit,
            format: f,
            ariaLabel: `${title}, ${subtitle}`,
            onHover: (i, x, y) =>
              this._tooltip(chartBox, width, i, x, y, (index) => {
                const rows = [el("div", { class: "when", text: when(index) })];
                const present = series.filter((s) => s.values[index] !== null);
                if (!present.length) rows.push(el("div", { text: tr(lang, "no_data") }));
                for (const s of [...series].reverse()) {
                  if (s.values[index] === null) continue;
                  rows.push(el("div", { class: "row" }, [el("span", { class: "line", style: `background:${this._colors[s.color]}` }), el("b", { text: format(s.values[index]) }), s.name]));
                }
                if (present.length > 1) {
                  const total = present.reduce((a, s) => a + s.values[index], 0);
                  rows.push(el("div", { class: "row sum" }, [el("b", { text: format(total) }), tr(lang, "total")]));
                }
                return rows;
              }),
            onLeave: () => this._hideTooltip(chartBox),
          }),
        );
      }
      children.push(chartBox);
    }

    children.push(
      el("div", { class: "footer" }, [
        el("span", { class: "note", text: entry.last_day ? `${tr(lang, "data_until")} ${f.dayMonthYear(parseDay(entry.last_day))}` : "" }),
        categoriesBlocked
          ? null
          : el("button", {
              onclick: () => {
                this._showTable = !this._showTable;
                this._render();
              },
              text: this._showTable ? tr(lang, "chart") : tr(lang, "table"),
            }),
      ]),
    );
    this._shell(children);
  }

  _table(series, range, when, format, lang) {
    const head = el("tr", {}, [el("th", { text: tr(lang, "when") }), ...series.map((s) => el("th", { text: s.name })), series.length > 1 ? el("th", { text: tr(lang, "total") }) : null]);
    const rows = range.buckets.map((_, i) => {
      const values = series.map((s) => s.values[i]);
      const any = values.some((v) => v !== null);
      return el("tr", {}, [
        el("td", { text: when(i) }),
        ...values.map((v) => el("td", { text: v === null ? "–" : format(v) })),
        series.length > 1 ? el("td", { text: any ? format(values.reduce((a, v) => a + (v || 0), 0)) : "–" }) : null,
      ]);
    });
    return el("div", { class: "tablewrap" }, [el("table", {}, [el("thead", {}, [head]), el("tbody", {}, rows)])]);
  }
}

// -------------------------------------------------------------------------------------- billing card

/** Billing periods repeat every ``months`` months from ``start``; return the one containing ``day``. */
function billingPeriod(start, months, day, offset = 0) {
  const dayOfMonth = start.getDate();
  let k = Math.floor(((day.getFullYear() - start.getFullYear()) * 12 + (day.getMonth() - start.getMonth())) / months);
  if (addMonths(start, k * months, dayOfMonth) > day) k -= 1;
  if (addMonths(start, (k + 1) * months, dayOfMonth) <= day) k += 1;
  k += offset;
  return { start: addMonths(start, k * months, dayOfMonth), end: addMonths(start, (k + 1) * months, dayOfMonth), index: k };
}

function fillBillingGaps(entry, changes, supplemental, range, config, today, isCurrent) {
  const size = range.buckets.length;
  const stats = entry.statistics;
  const bands = ["f1", "f2", "f3"];
  const series = Object.fromEntries(
    [stats.consumo, ...bands.map((band) => stats[band]), stats.costo].filter(Boolean)
      .map((id) => [id, changes[id]?.slice() ?? Array(size).fill(null)]),
  );
  const energy = series[stats.consumo];
  const cost = series[stats.costo];
  const distributor = config.distributor;
  const localStart = config.local_from ? parseDay(config.local_from).getTime() : Infinity;
  const monthKey = (start) => {
    const day = new Date(start);
    return day.getFullYear() * 12 + day.getMonth();
  };
  const monthly = new Map();
  if (cost && entry.price_mode === "single") {
    range.buckets.forEach(({ start }, i) => {
      if (!(energy[i] > 0) || !Number.isFinite(cost[i])) return;
      const key = monthKey(start);
      const totals = monthly.get(key) || { kwh: 0, eur: 0 };
      totals.kwh += energy[i];
      totals.eur += cost[i];
      monthly.set(key, totals);
    });
  }

  let distributorDays = 0;
  let localDays = 0;
  let lastSupplemented = 0;
  range.buckets.forEach(({ start, end }, i) => {
    if (Number.isFinite(energy[i]) || end > today.getTime()) return;
    const official = supplemental[distributor?.total]?.[i];
    const local = supplemental[config.local_import]?.[i];
    if (Number.isFinite(official)) {
      energy[i] = official;
      distributorDays++;
      for (const band of bands) {
        const measured = supplemental[distributor[band]]?.[i];
        if (Number.isFinite(measured)) series[stats[band]][i] = measured;
      }
    } else if (isCurrent && start >= localStart && Number.isFinite(local)) {
      energy[i] = local;
      localDays++;
    } else {
      return;
    }
    lastSupplemented = i + 1;
    if (!cost) return;
    const totals = monthly.get(monthKey(start));
    if (energy[i] === 0) cost[i] = 0;
    else if (totals) cost[i] = energy[i] * totals.eur / totals.kwh;
    else if (isCurrent && entry.price_mode === "single" && monthKey(start) === monthKey(today.getTime())) {
      cost[i] = energy[i] * bandHourPrice(entry, "f1");
    }
  });
  return { changes: { ...changes, ...series }, distributorDays, localDays, lastSupplemented };
}

const FORECAST_DAYS = 21; // three whole weeks: every weekday counts the same
const LOOKBACK_DAYS = 42; // days before the period that are read: enough to see a change and what came before it
const SOLAR_CHANGE_DAYS = 3; // a solar system has stopped, or started again, once it has lasted this many days
const SOLAR_ACTIVE_SHARE = 0.02; // of its best day: below it, what the meter of a stopped inverter still counts
const JUMP_DAYS = 5; // days on each side of a rise of the consumption
const JUMP_MIN = 5; // size of the rise, in standard errors of the difference between the two averages
const JUMP_MIN_ERROR = 0.3; // kWh: days that are all the same do not turn a small difference into a rise

/**
 * Where the solar system last stopped or started again, from its production per day: ``from`` is the first day of
 * the current state (0 without a change), ``active`` the state. A state that lasts less than ``SOLAR_CHANGE_DAYS``
 * days is an interruption, not a change. A day without a value keeps the state of the day before.
 *
 * ``null`` when the production says nothing: no value at all, or none any more from a system that was working (the
 * sensor of a broken inverter is often unavailable, not zero).
 */
function solarState(production) {
  const values = production.filter(Number.isFinite);
  if (!values.length) return null;
  const threshold = Math.max(...values) * SOLAR_ACTIVE_SHARE;
  const runs = [];
  let active = values[0] > threshold;
  let silent = 0;
  production.forEach((value, i) => {
    silent = Number.isFinite(value) ? 0 : silent + 1;
    if (!silent) active = value > threshold;
    if (runs.length && runs[runs.length - 1].active === active) runs[runs.length - 1].size += 1;
    else runs.push({ from: i, size: 1, active });
  });
  if (active && silent >= SOLAR_CHANGE_DAYS) return null;
  let state = runs[0];
  for (const run of runs) if (run.size >= SOLAR_CHANGE_DAYS && run.active !== state.active) state = run;
  return { from: state.from, active: state.active };
}

/**
 * First day of a higher consumption that has lasted at least ``JUMP_DAYS`` days, 0 without one: a solar system that
 * has stopped, a heat pump that has started. ``days`` is the consumption per day, ``null`` without data. Only a rise
 * counts: a fall is as often a holiday, and the days to come would then be forecast with the home empty.
 */
function consumptionRise(days) {
  const known = days.flatMap((value, i) => (Number.isFinite(value) ? [i] : [])).slice(-LOOKBACK_DAYS);
  const stats = (part) => {
    const mean = sumValues(part) / part.length;
    return { mean, error: sumValues(part.map((v) => (v - mean) ** 2)) / (part.length - 1) / part.length };
  };
  let best = { size: JUMP_MIN, from: 0 };
  for (let i = JUMP_DAYS; i <= known.length - JUMP_DAYS; i += 1) {
    const [before, after] = [known.slice(0, i), known.slice(i)].map((part) => stats(part.map((day) => days[day])));
    const size = (after.mean - before.mean) / Math.max(Math.sqrt(before.error + after.error), JUMP_MIN_ERROR);
    if (size >= best.size) best = { size, from: known[i] };
  }
  return best.from;
}

/**
 * Forecast of a billing period in progress: what is measured, plus the days still to come at the average of the last
 * ``FORECAST_DAYS`` days with data. An average of the whole period would keep weighing a season that the days to come
 * no longer have. ``before`` is the consumption of the days before the period. A day without data between two
 * measured ones counts as the average of the period.
 *
 * When something has changed in the last days, only those since the change count. ``solar`` is the production of the
 * solar system in the days of ``before`` and of the period: it tells when the system has stopped or started again.
 * Without it, or when it has no values, a rise of the consumption itself. ``basis`` says which one was used.
 *
 * The days to come cost as much per kWh as the recent days of the latest month with data: an indexed price changes
 * every month. ``usageEur`` is null without a complete cost of the measured days. Periodic costs are not included.
 */
function forecastUsage(energy, costs, usageEur, buckets, before = [], solar = null) {
  const measured = energy.flatMap((value, i) => (Number.isFinite(value) ? [i] : []));
  if (!measured.length) return null;
  const last = measured[measured.length - 1];
  const days = [...before, ...energy.slice(0, last + 1)];
  const state = solar ? solarState(solar.slice(0, days.length)) : null;
  const from = state ? state.from : consumptionRise(days);
  const usable = days.slice(from).filter(Number.isFinite);
  const recent = usable.slice(-FORECAST_DAYS);
  let basis = "recent";
  if (state) basis = state.active ? "solar" : "no_solar";
  else if (from && usable.length <= FORECAST_DAYS) basis = "jump";
  const perDay = sumValues(recent) / recent.length;
  const gaps = last + 1 - measured.length;
  const coming = energy.length - last - 1;
  const kwhSoFar = sumValues(energy);
  const kwh = kwhSoFar * (1 + gaps / measured.length) + perDay * coming;
  const result = { kwh, usageEur: null, perDay, days: recent.length, basis };
  if (usageEur === null || usageEur === undefined) return result;

  const month = billingMonth(new Date(buckets[last].start));
  const priced = measured.slice(-FORECAST_DAYS).filter((i) => billingMonth(new Date(buckets[i].start)) === month);
  const pricedKwh = sumValues(priced.map((i) => energy[i]));
  const price = pricedKwh > 0
    ? sumValues(priced.map((i) => costs[i])) / pricedKwh
    : kwhSoFar > 0 ? usageEur / kwhSoFar : null;
  if (price === null && perDay * coming > 0) return result;
  result.usageEur = usageEur * (1 + gaps / measured.length) + perDay * coming * (price ?? 0);
  return result;
}

function confirmedPeriod(config, period) {
  return config.invoice_periods?.find(({ start, end }) =>
    parseDay(start).getTime() === period.start.getTime() && addDays(parseDay(end), 1).getTime() === period.end.getTime()
  );
}

function billingTvCost(config, period) {
  const tv = config.tv_fee;
  if (!tv?.cost_name || !Number.isFinite(tv.amount) || !Array.isArray(tv.months)) return null;
  const confirmed = confirmedPeriod(config, period)?.tv_fee;
  let amount = 0;
  if (Number.isFinite(confirmed)) {
    amount = confirmed;
  } else {
    let month = new Date(period.start.getFullYear(), period.start.getMonth(), 1);
    if (month < period.start) month = addMonths(month, 1);
    for (; month < period.end; month = addMonths(month, 1)) {
      if (tv.months.includes(month.getMonth() + 1)) amount += tv.amount;
    }
  }
  return { name: tv.cost_name, amount, kind: "billing_period", exempt: true, yearly: 0 };
}

function invoicedAmount(config, entry, period, invoiceState) {
  const attributes = invoiceState?.attributes;
  if (attributes?.config_entry_id !== entry.entry_id || !Array.isArray(attributes?.bollette)) return null;
  const number = confirmedPeriod(config, period)?.invoice;
  if (number === undefined) return null;
  const bill = attributes.bollette.find(({ numero }) => numero === String(number));
  return Number.isFinite(bill?.importo) ? bill.importo : null;
}

class PlenitudeBillingCard extends PlenitudeBase {
  set hass(hass) {
    const entity = this._config?.invoice_entity;
    const previous = this._hass?.states?.[entity];
    super.hass = hass;
    if (entity && previous !== hass.states?.[entity] && this._data) this._render();
  }

  get hass() {
    return super.hass;
  }

  static getConfigForm() {
    const lang = pageLang();
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entry", selector: { config_entry: { integration: "plenitude" } } },
        { name: "start_date", required: true, selector: { date: {} } },
        {
          name: "months",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "2", label: tr(lang, "two_months") },
                { value: "1", label: tr(lang, "one_month") },
              ],
            },
          },
        },
      ],
      computeLabel: (schema) => tr(lang, schema.name),
    };
  }

  static getStubConfig() {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth() - (today.getMonth() % 2), 1);
    const pad = (n) => String(n).padStart(2, "0");
    return { start_date: `${first.getFullYear()}-${pad(first.getMonth() + 1)}-01`, months: "2" };
  }

  setConfig(config) {
    const months = Number(config.months) === 1 ? 1 : 2;
    const invoicePeriods = Array.isArray(config.invoice_periods)
      ? config.invoice_periods.filter((item) => typeof item?.start === "string" && typeof item?.end === "string")
      : [];
    this._config = { ...config, months, invoice_periods: invoicePeriods };
    this._offset = 0;
    this._showTable = false;
    this._load();
  }

  async _fetch(entry) {
    if (!this._config.start_date) return { missingStart: true };
    const today = startOfDay(new Date());
    const period = billingPeriod(parseDay(this._config.start_date), this._config.months, today, this._offset);
    const range = { start: period.start, end: period.end, stat: "day", buckets: dayBuckets(period.start, period.end) };
    const isCurrent = this._offset === 0;
    const { distributor, local_import: localImport } = this._config;
    const ids = [...Object.values(distributor || {}), isCurrent ? localImport : null]
      .filter((id) => typeof id === "string" && id);
    const beforeStart = addDays(period.start, -LOOKBACK_DAYS);
    const before = { start: beforeStart, end: period.start, stat: "day", buckets: dayBuckets(beforeStart, period.start) };
    const withBefore = { ...range, start: beforeStart, buckets: [...before.buckets, ...range.buckets] };
    const [changes, supplemental, previous, solar] = await Promise.all([
      getChanges(this._hass, entry, range),
      ids.length ? fetchChanges(this._hass, [...new Set(ids)], range).catch(() => null) : {},
      isCurrent ? getChanges(this._hass, entry, before).catch(() => null) : null,
      isCurrent ? solarProduction(this._hass, entry, withBefore) : null,
    ]);
    const filled = fillBillingGaps(entry, changes, supplemental || {}, range, this._config, today, isCurrent);
    const energyBefore = previous?.[entry.statistics.consumo] || before.buckets.map(() => null);
    return { period, range, ...filled, isCurrent, energyBefore, solar, supplementalError: supplemental === null };
  }

  _render() {
    const lang = this._lang;
    const f = fmt(lang);
    if (!this._config) return;
    const title = this._config.title || tr(lang, "default_billing_title");
    const entry = this._entry;
    if (this._error && !this._data) {
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: `${tr(lang, "error")}: ${this._error}` })]);
      return;
    }
    if (this._loadedAt && !entry) {
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: tr(lang, "not_configured") })]);
      return;
    }
    if (!this._data) {
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: tr(lang, "loading") })], true);
      return;
    }
    if (this._data.missingStart) {
      this._shell([el("h2", { text: title }), el("p", { class: "note", text: tr(lang, "choose_start") })]);
      return;
    }
    const { period, range, changes, isCurrent, energyBefore, solar, distributorDays, localDays, lastSupplemented, supplementalError } = this._data;
    const s = entry.statistics;
    const kwhDaily = changes[s.consumo];
    const sum = sumValues;
    const kwh = sum(kwhDaily);
    // Use the recorder cost: it includes the prices applied to each historical hour.
    const usage = s.costo
      ? billingUsage(entry, changes, kwhDaily, range.buckets.length, range.buckets, this._config.dispatch)
      : null;
    const usageEur = usage ? usage.total : null;
    const tv = billingTvCost(this._config, period);
    const costs = tv ? [...(entry.costs || []).filter((item) => item.name !== tv.name), tv] : entry.costs;
    const pricedEntry = tv ? { ...entry, costs } : entry;
    const fixedOf = (items = periodicCosts(pricedEntry), withPercent = true) => {
      const fixed = billingFixed(pricedEntry, period, this._config.months, items, withPercent);
      return fixed + (tv && items.includes(tv) ? tv.amount : 0);
    };
    const fixedPeriod = fixedOf();
    const fixedDaily = range.buckets.map(() => (fixedPeriod ? fixedPeriod / range.buckets.length : null));
    const eur = usageEur !== null ? usageEur + fixedPeriod : null;
    const invoice = invoicedAmount(this._config, entry, period, this._hass?.states?.[this._config.invoice_entity]);
    const costOfDay = (i) => {
      const energy = usage?.values[i];
      return Number.isFinite(energy) ? energy + (fixedDaily[i] || 0) : null;
    };
    const periodDays = range.buckets.length;
    const dataDays = kwhDaily.filter((v) => v !== null).length;
    const lastDay = entry.last_day ? parseDay(entry.last_day) : null;
    const last = addDays(period.end, -1);
    const future = startOfDay(new Date()) < period.start;
    const plenitudeDays = lastDay ? Math.min(Math.max(daysBetween(period.start, lastDay) + 1, 0), periodDays) : 0;
    const reached = Math.max(plenitudeDays, lastSupplemented || 0);

    const nav = el("div", { class: "nav" }, [
      el("button", { title: tr(lang, "previous"), "aria-label": tr(lang, "previous"), onclick: () => { this._offset -= 1; this._load(); }, text: "‹" }),
      el("button", { title: tr(lang, "next"), "aria-label": tr(lang, "next"), disabled: this._offset >= 0, onclick: () => { this._offset += 1; this._load(); }, text: "›" }),
    ]);

    const forecast = isCurrent && dataDays >= 3 && dataDays < periodDays
      ? forecastUsage(kwhDaily, usage?.values, usageEur, range.buckets, energyBefore, solar)
      : null;
    const forecastEur = forecast && forecast.usageEur !== null ? forecast.usageEur + fixedPeriod : null;
    const forecastNote = forecast && forecast.basis !== "recent" ? `estimate_note_${forecast.basis}` : "estimate_note";
    const soFar = isCurrent ? ` ${tr(lang, "so_far")}` : "";

    const tiles = el("div", { class: "tiles" }, [
      forecast
        ? el("div", { class: "tile forecast" }, [
            el("div", { class: "label", text: tr(lang, "estimate", { day: f.dayMonth(last) }) }),
            el("div", { class: "value" }, forecastEur !== null
              ? [`≈ ${f.eurRound(forecastEur)}`, el("small", { text: `≈ ${f.kwh(forecast.kwh)}` })]
              : [`≈ ${f.kwh(forecast.kwh)}`]),
            el("div", { class: "note", text: tr(lang, forecastNote, { x: f.kwh(forecast.perDay), n: forecast.days }) }),
          ])
        : null,
      el("div", { class: "tile" }, [el("div", { class: "label", text: `${tr(lang, "consumption")}${soFar}` }), el("div", { class: "value", text: dataDays ? f.kwh(kwh) : "–" })]),
      invoice !== null || eur !== null
        ? el("div", { class: "tile" }, [
            el("div", { class: "label", text: invoice === null ? `${tr(lang, "billing_estimate")}${soFar}` : tr(lang, "billed_amount") }),
            el("div", { class: "value", text: f.eur(invoice ?? eur) }),
          ])
        : null,
    ]);

    const children = [
      el("div", { class: "head" }, [el("h2", { text: title }), nav]),
      el("div", { class: "sub", text: `${f.dayMonth(period.start)} – ${f.dayMonthYear(last)}${future ? ` (${tr(lang, "future")})` : ""}` }),
      tiles,
    ];
    if (invoice !== null && eur !== null) {
      children.push(el("p", { class: "note", text: `${tr(lang, "billing_estimate")} · ${f.eur(eur)}` }));
    }
    if (!s.costo && invoice === null) children.push(el("p", { class: "note", text: tr(lang, "no_price") }));
    if (usage?.estimatedDispatch.length) {
      children.push(el("p", { class: "note", text: tr(lang, "billing_dispatch_estimate", { months: usage.estimatedDispatch.join(", ") }) }));
    }
    if (usage?.missingCostDays) {
      children.push(el("p", { class: "note", text: tr(lang, "billing_missing_cost", { n: usage.missingCostDays }) }));
    }
    const expectedDays = isCurrent ? reached : periodDays;
    if (expectedDays) {
      const missing = range.buckets.slice(0, expectedDays).filter((_, i) => kwhDaily[i] === null);
      children.push(el("p", { class: "note", text: tr(lang, "billing_coverage", { x: expectedDays - missing.length, n: expectedDays }) }));
      if (missing.length && missing.length < expectedDays) {
        const dates = missing.map(({ start }) => f.dayMonth(new Date(start)));
        children.push(el("p", { class: "note", text: tr(lang, "billing_missing", { days: dates.join(", ") }) }));
      }
    }

    if (supplementalError) children.push(el("p", { class: "note", text: tr(lang, "billing_supplement_unavailable") }));
    if (distributorDays) {
      children.push(el("p", { class: "note", text: tr(lang, "billing_distributor_days", { n: distributorDays }) }));
    }
    if (localDays) {
      children.push(el("p", { class: "note", text: tr(lang, "billing_local_days", { n: localDays }) }));
    }

    if (isCurrent && reached) {
      const coveredThrough = new Date(range.buckets[reached - 1].start);
      children.push(el("div", { class: "note", text: `${tr(lang, "data_until")} ${f.dayMonthYear(coveredThrough)} · ${tr(lang, "day_of", { x: reached, n: periodDays })}` }));
      const meter = el("div", { class: "meter", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": periodDays, "aria-valuenow": reached });
      meter.append(el("div", { style: `width:${(100 * reached) / periodDays}%` }));
      children.push(meter);
    }

    // The recorder stores the historical cost across all bands.
    const bands = buildSeries(entry, "bands", "kwh", lang);
    const bandValues = seriesValues(bands, changes, periodDays);
    if (kwh > 0) {
      const bar = el("div", { class: "segbar", role: "img", "aria-label": bandValues.map((b) => `${b.name} ${Math.round((100 * b.total) / kwh)}%`).join(", ") });
      for (const b of bandValues) if (b.total > 0) bar.append(el("div", { style: `flex:${b.total};background:${this._colors[b.color]}` }));
      children.push(bar);
      children.push(
        el(
          "div",
          { class: "legend" },
          bandValues.map((b) =>
            el("span", {}, [
              el("span", { class: "key", style: `background:${this._colors[b.color]}` }),
              `${b.name} ${Math.round((100 * b.total) / kwh)}%`,
              el("b", { text: f.kwh(b.total) }),
            ]),
          ),
        ),
      );
    }
    // Cost breakdown, item by item, when there are costs besides the energy.
    if (eur !== null && dataDays && (pricedEntry.costs || []).length) {
      const kind = (c) => {
        if (c.kind === "percent") return f.percent(Number(c.amount));
        let text = tr(lang, `kind_${c.kind}`) + (c.kind === "per_kw_monthly" && c.power ? `, ${f.number(c.power)} kW` : "");
        if (c.exempt && percentCosts(entry).length) text += `, ${tr(lang, "exempt")}`;
        return text;
      };
      const rows = costBreakdown(pricedEntry, usageEur, kwh, fixedOf).map((r) =>
        r.cost ? [r.cost.name, kind(r.cost), r.value] : [tr(lang, "energy_cost"), null, r.value],
      );
      const line = ([name, kindText, value]) =>
        el("tr", {}, [el("td", {}, [name, kindText ? el("span", { class: "kind", text: ` · ${kindText}` }) : null]), el("td", { text: f.eur(value) })]);
      children.push(
        el("details", { class: "breakdown", open: true }, [
          el("summary", { text: tr(lang, "cost_breakdown") }),
          el("table", {}, [
            el("tbody", {}, rows.map(line)),
            el("tfoot", {}, [el("tr", {}, [el("th", { text: tr(lang, "total") }), el("th", { text: f.eur(eur) })])]),
          ]),
        ]),
      );
    }

    // Daily columns of the period, by band.
    const chartBox = el("div", { class: `chart${this._loading ? " loading" : ""}` });
    const when = (i) => f.dayShort(new Date(range.buckets[i].start));
    if (this._showTable) {
      const head = el("tr", {}, [el("th", { text: tr(lang, "when") }), ...bandValues.map((b) => el("th", { text: b.name })), el("th", { text: tr(lang, "total") }), s.costo ? el("th", { text: tr(lang, "cost") }) : null]);
      const rows = range.buckets.map((_, i) =>
        el("tr", {}, [
          el("td", { text: when(i) }),
          ...bandValues.map((b) => el("td", { text: b.values[i] === null ? "–" : f.kwh(b.values[i]) })),
          el("td", { text: kwhDaily[i] === null ? "–" : f.kwh(kwhDaily[i]) }),
          s.costo ? el("td", { text: costOfDay(i) === null ? "–" : f.eur(costOfDay(i)) }) : null,
        ]),
      );
      chartBox.append(el("div", { class: "tablewrap" }, [el("table", {}, [el("thead", {}, [head]), el("tbody", {}, rows)])]));
    } else {
      const width = Math.max(220, this._width - 32);
      const labels = range.buckets.map((b) => String(new Date(b.start).getDate()));
      chartBox.append(
        columnChart({
          width,
          height: 150,
          series: bandValues,
          labels,
          colors: this._colors,
          unit: "kwh",
          format: f,
          ariaLabel: `${title}: ${f.dayMonth(period.start)} – ${f.dayMonthYear(last)}`,
          onHover: (i, x, y) =>
            this._tooltip(chartBox, width, i, x, y, (index) => {
              const rows = [el("div", { class: "when", text: when(index) })];
              if (kwhDaily[index] === null) {
                rows.push(el("div", { text: tr(lang, "no_data") }));
                return rows;
              }
              for (const b of [...bandValues].reverse()) {
                if (b.values[index] === null) continue;
                rows.push(el("div", { class: "row" }, [el("span", { class: "line", style: `background:${this._colors[b.color]}` }), el("b", { text: f.kwh(b.values[index]) }), b.name]));
              }
              rows.push(el("div", { class: "row sum" }, [el("b", { text: f.kwh(kwhDaily[index]) }), s.costo && costOfDay(index) !== null ? `· ${f.eur(costOfDay(index))}` : tr(lang, "total")]));
              return rows;
            }),
          onLeave: () => this._hideTooltip(chartBox),
        }),
      );
    }
    children.push(chartBox);
    children.push(
      el("div", { class: "footer" }, [
        eur !== null ? el("span", { class: "note", text: tr(lang, "cost_note") }) : el("span"),
        el("button", {
          onclick: () => {
            this._showTable = !this._showTable;
            this._render();
          },
          text: this._showTable ? tr(lang, "chart") : tr(lang, "table"),
        }),
      ]),
    );
    this._shell(children);
  }
}

class PlenitudeInvoiceCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    if (!config.entity) throw new Error("Missing Plenitude invoice sensor");
    this._config = config;
    this._render();
  }

  set hass(hass) {
    const sensor = hass.states[this._config?.entity];
    const lang = hass.locale?.language?.startsWith("it") ? "it" : "en";
    const changed = sensor !== this._sensor || lang !== this._lang || hass.user?.is_admin !== this._admin;
    this._hass = hass;
    this._sensor = sensor;
    this._lang = lang;
    this._admin = hass.user?.is_admin;
    if (changed) this._render();
  }

  getCardSize() {
    return 6;
  }

  async _pdf(entry, number, download) {
    await this._run(async () => {
      const path = "/api/plenitude/invoice/" + encodeURIComponent(entry) + "/" + encodeURIComponent(number);
      if (download) {
        try {
          await this._downloadSigned(path, "fattura-" + number + ".pdf");
          return this._lang === "it" ? "Richiesta di download inviata." : "Download requested.";
        } catch (_signError) { /* Signing failed: use the original authenticated blob method. */ }
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      try {
        const response = await this._hass.fetchWithAuth(path, { cache: "no-store", signal: controller.signal });
        const type = response.headers.get("content-type")?.split(";", 1)[0].trim();
        if (!response.ok) return "PDF: HTTP " + response.status;
        if (type !== "application/pdf") throw new Error("Invalid PDF response");
        const pdf = await response.blob();
        if (pdf.size < 5 || new TextDecoder("ascii").decode(await pdf.slice(0, 5).arrayBuffer()) !== "%PDF-") {
          throw new Error("Invalid PDF content");
        }
        if (!download) {
          await this._viewPdfWithPdfJs(pdf, number);
          return;
        }
        const url = URL.createObjectURL(pdf);
        const link = el("a", { href: url, download: "fattura-" + number + ".pdf" });
        this.shadowRoot.append(link);
        try { link.click(); } finally {
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 120_000);
        }
      } catch (error) {
        if (controller.signal.aborted) return this._lang === "it" ? "Timeout recupero PDF." : "PDF request timed out.";
        throw error;
      } finally { clearTimeout(timeout); }
    });
  }

  async _downloadSigned(path, filename) {
    // HA signs this exact same-origin path using the current user's session.
    // Never log, persist or share the temporary signature.
    let timer;
    let result;
    try {
      result = await Promise.race([
        this._hass.callWS({type: "auth/sign_path", path: path + "?download=1", expires: 120}),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Timeout firma URL")), 15000);
        })
      ]);
    } finally { clearTimeout(timer); }
    if (!result || typeof result.path !== "string" || !result.path.startsWith("/")) {
      throw new Error("URL firmato non valido");
    }
    const url = new URL(result.path, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname !== path ||
        url.searchParams.get("download") !== "1" || !url.searchParams.get("authSig")) {
      throw new Error("URL firmato non valido");
    }
    const anchor = document.createElement("a");
    anchor.href = url.pathname + url.search;
    anchor.download = filename;
    anchor.rel = "noreferrer";
    anchor.referrerPolicy = "no-referrer";
    anchor.style.display = "none";
    this.shadowRoot.appendChild(anchor);
    try { anchor.click(); } finally { anchor.remove(); }
  }

  async _loadPdfJs() {
    if (!PlenitudeInvoiceCard._pdfJsPromise) {
      PlenitudeInvoiceCard._pdfJsPromise = import("/plenitude_static/pdfjs/pdf.min.mjs?v=4.10.38").then((pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = "/plenitude_static/pdfjs/pdf.worker.min.mjs?v=4.10.38";
        return pdfjs;
      }).catch((error) => {
        PlenitudeInvoiceCard._pdfJsPromise = null;
        throw error;
      });
    }
    return PlenitudeInvoiceCard._pdfJsPromise;
  }

  async _viewPdfWithPdfJs(pdfBlob, invoiceNumber) {
    // Native dialog stays in the same Android WebView; no external browser,
    // no blob: navigation and no publicly accessible file URL.
    if (this._pdfViewerDialog && this._pdfViewerDialog.open) {
      this._pdfViewerDialog.close();
    }
    const it = this._lang === "it";
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = [
      "dialog{box-sizing:border-box;width:min(96vw,950px);height:min(94dvh,1050px);",
      "max-width:96vw;max-height:94vh;padding:0;border:1px solid var(--divider-color);",
      "border-radius:12px;background:var(--card-background-color,#fff);",
      "color:var(--primary-text-color,#222);box-shadow:0 12px 42px #0005}",
      "dialog::backdrop{background:#0009}",
      ".panel{height:100%;display:flex;flex-direction:column;min-height:0}",
      ".top{display:flex;align-items:center;justify-content:space-between;",
      "gap:12px;padding:11px 14px;border-bottom:1px solid var(--divider-color)}",
      ".heading{font-weight:600;font-size:1em;overflow-wrap:anywhere}",
      ".controls{display:flex;align-items:center;justify-content:center;gap:8px;",
      "padding:9px;border-bottom:1px solid var(--divider-color);flex-wrap:wrap}",
      "button{border:1px solid var(--divider-color);border-radius:8px;",
      "background:var(--secondary-background-color,#f5f5f5);",
      "color:var(--primary-text-color,#222);font:inherit;min-width:38px;",
      "min-height:40px;padding:6px 12px;cursor:pointer}",
      "button:disabled{opacity:.45;cursor:wait}",
      ".scroll{flex:1;min-height:0;overflow:auto;background:#7773;text-align:center;",
      "padding:10px;box-sizing:border-box}",
      "canvas{display:block;margin:0 auto;max-width:none;background:white;box-shadow:0 2px 8px #0003}",
      ".status{padding:7px 12px;font-size:.85em;color:var(--secondary-text-color)}",
      "@media(max-width:480px){.top{padding:7px 10px}.controls{gap:5px;padding:6px}",
      "button{padding:5px 9px;min-width:35px}.scroll{padding:4px}}"
    ].join("");
    const dialog = document.createElement("dialog");
    const panel = document.createElement("div");
    panel.className = "panel";
    const top = document.createElement("div");
    top.className = "top";
    const heading = document.createElement("div");
    heading.className = "heading";
    heading.textContent = (it ? "Fattura Plenitude " : "Plenitude invoice ") + invoiceNumber;
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = it ? "Chiudi" : "Close";
    close.addEventListener("click", () => dialog.close());
    top.append(heading, close);

    const controls = document.createElement("div");
    controls.className = "controls";
    const makeButton = (text, handler) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.addEventListener("click", handler);
      return button;
    };
    const prev = makeButton("‹", () => { if (pageNumber > 1 && !busy) { pageNumber--; void render(); } });
    const indicator = document.createElement("span");
    indicator.textContent = "—";
    const next = makeButton("›", () => {
      if (pdfDocument && pageNumber < pdfDocument.numPages && !busy) {
        pageNumber++;
        void render();
      }
    });
    const minus = makeButton("−", () => {
      if (!busy && zoom > 0.6) { zoom = Math.max(0.6, zoom - 0.2); void render(); }
    });
    const plus = makeButton("+", () => {
      if (!busy && zoom < 2.4) { zoom = Math.min(2.4, zoom + 0.2); void render(); }
    });
    controls.append(prev, indicator, next, minus, plus);

    const scroll = document.createElement("div");
    scroll.className = "scroll";
    const canvas = document.createElement("canvas");
    scroll.appendChild(canvas);
    const status = document.createElement("div");
    status.className = "status";
    status.setAttribute("role", "status");
    status.textContent = it ? "Caricamento visualizzatore PDF…" : "Loading PDF viewer…";
    panel.append(top, controls, scroll, status);
    dialog.appendChild(panel);
    root.append(style, dialog);
    document.body.appendChild(host);
    this._pdfViewerDialog = dialog;

    let pdfDocument = null;
    let loadingTask = null;
    let pageNumber = 1;
    let zoom = 1;
    let busy = false;
    let closed = false;
    let renderTask = null;

    const render = async () => {
      if (closed || busy || !pdfDocument) return;
      busy = true;
      prev.disabled = next.disabled = minus.disabled = plus.disabled = true;
      status.textContent = it ? "Rendering pagina…" : "Rendering page…";
      try {
        const page = await pdfDocument.getPage(pageNumber);
        if (closed) return;
        const base = page.getViewport({ scale: 1 });
        const fit = Math.min(1.8, Math.max(0.4, (scroll.clientWidth - 18) / base.width));
        const viewport = page.getViewport({ scale: fit * zoom });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.ceil(viewport.width * ratio);
        canvas.height = Math.ceil(viewport.height * ratio);
        canvas.style.width = viewport.width + "px";
        canvas.style.height = viewport.height + "px";
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas non disponibile");
        renderTask = page.render({
          canvasContext: context,
          viewport,
          transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0]
        });
        await renderTask.promise;
        if (!closed) {
          indicator.textContent = pageNumber + " / " + pdfDocument.numPages;
          status.textContent = "Zoom " + Math.round(zoom * 100) + "%";
          scroll.scrollTop = 0;
        }
      } catch (error) {
        if (!closed) status.textContent = it ? "Errore di rendering. Usa Scarica PDF." : "Rendering failed. Use Download PDF.";
      } finally {
        busy = false;
        if (!closed) {
          prev.disabled = pageNumber <= 1;
          next.disabled = !pdfDocument || pageNumber >= pdfDocument.numPages;
          minus.disabled = zoom <= 0.6;
          plus.disabled = zoom >= 2.4;
        }
      }
    };

    dialog.addEventListener("close", () => {
      closed = true;
      if (renderTask) renderTask.cancel();
      if (loadingTask) void loadingTask.destroy();
      host.remove();
      if (this._pdfViewerDialog === dialog) this._pdfViewerDialog = null;
    }, { once: true });
    dialog.showModal();

    try {
      const pdfjs = await this._loadPdfJs();
      if (closed) return;
      status.textContent = it ? "Caricamento fattura…" : "Loading invoice…";
      loadingTask = pdfjs.getDocument({ data: new Uint8Array(await pdfBlob.arrayBuffer()), isEvalSupported: false, enableXfa: false, disableAutoFetch: true });
      pdfDocument = await loadingTask.promise;
      if (closed) return;
      await render();
    } catch (_error) {
      if (!closed) {
        status.textContent =
          it ? "PDF.js non disponibile o documento non leggibile. Chiudi e usa Scarica PDF." : "PDF viewer unavailable or document unreadable. Close and use Download PDF.";
        status.style.color = "var(--error-color,#c33)";
      }
    }
  }

  async _archive(entry) {
    await this._run(async () => {
      const { response } = await this._hass.callWS({
        type: "call_service",
        domain: "plenitude",
        service: "download_invoices",
        service_data: { entry_id: entry },
        return_response: true,
      });
      return tr(this._lang, "archive_counts", {
        saved: response.saved, present: response.present, failed: response.failed,
      });
    });
  }

  async _run(task) {
    this._busy = true;
    this._status = "";
    this._render();
    try {
      this._status = await task();
    } catch {
      this._status = tr(this._lang, "invoice_error");
    } finally {
      this._busy = false;
      this._render();
    }
  }

  _render() {
    if (!this._config || !this._hass) return;
    const lang = this._lang;
    const attrs = this._sensor?.attributes;
    // HA only sends readable entities to the frontend; the server checks the same permission again.
    const entry = attrs?.config_entry_id;
    const bills = Array.isArray(attrs?.bollette) ? attrs.bollette : [];
    const previous = [...this.shadowRoot.querySelectorAll("details[data-year]")];
    const openYears = new Set(previous.filter(node => node.open).map(node => node.dataset.year));
    const money = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value))
      ? new Intl.NumberFormat(lang === "it" ? "it-IT" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value)) + " €" : "—";
    const date = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)
      ? value.slice(8, 10) + "/" + value.slice(5, 7) + "/" + value.slice(0, 4) : "—";
    const groups = groupInvoicesByYear(bills);
    const card = el("ha-card", { header: this._config.title || tr(lang, "invoices_card") });
    const container = el("div", { class: "container" });
    const status = el("div", { class: "notice", role: "status", text: this._busy ? tr(lang, "invoice_loading") : this._status || "" });
    container.append(status);
    if (this._config.show_archive !== false && entry && bills.some(bill => bill.pdf_disponibile)) {
      container.append(el("button", { type: "button", text: tr(lang, "archive_invoices"), disabled: this._busy, onclick: () => this._archive(entry) }));
    }
    if (!groups.length) container.append(el("p", { class: "secondary", text: tr(lang, "no_invoices") }));
    groups.forEach(({year, items, total}, index) => {
      const details = el("details", { "data-year": year });
      details.open = previous.length ? openYears.has(year) : index === 0;
      details.append(el("summary", { text: `${year} · ${items.length} ${lang === "it" ? (items.length === 1 ? "fattura" : "fatture") : (items.length === 1 ? "invoice" : "invoices")} · ${money(total)}` }));
      items.forEach(bill => {
        const label = date(bill.emissione) + " · " + money(bill.importo) + (bill.numero ? " · n. " + bill.numero : "");
        const state = String(bill.stato || "—");
        const detail = (lang === "it" ? "Scadenza: " : "Due: ") + date(bill.scadenza) + (lang === "it" ? " · Stato: " : " · Status: ") + state.charAt(0).toUpperCase() + state.slice(1).toLowerCase();
        const lines = el("div", { class: "details" }, [el("div", { text: label }), el("div", { class: "secondary", text: detail })]);
        const available = entry && bill.pdf_disponibile && /^[0-9]{1,32}$/.test(bill.numero);
        const actions = available ? el("div", { class: "pdf-actions" }, [
          el("button", { type: "button", text: tr(lang, "open_invoice"), disabled: this._busy, onclick: () => this._pdf(entry, bill.numero, false) }),
          el("button", { type: "button", text: tr(lang, "download_invoice"), disabled: this._busy, onclick: () => this._pdf(entry, bill.numero, true) }),
        ]) : el("span", { class: "secondary", text: lang === "it" ? "PDF non disponibile" : "PDF unavailable" });
        details.append(el("div", { class: "invoice" }, [lines, actions]));
      });
      container.append(details);
    });
    card.append(container);
    this.shadowRoot.replaceChildren(el("style", { text: INVOICE_STYLE }), card);
  }
}

function groupInvoicesByYear(bills) {
  const groups = new Map();
  for (const bill of bills) {
    const year = typeof bill.emissione === "string" && /^\d{4}-\d{2}-\d{2}/.test(bill.emissione) ? bill.emissione.slice(0, 4) : "—";
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(bill);
  }
  return [...groups].sort(([a], [b]) => a === "—" ? 1 : b === "—" ? -1 : b.localeCompare(a)).map(([year, items]) => {
    const sorted = [...items].sort((a, b) => String(b.emissione || "").localeCompare(String(a.emissione || "")));
    const amounts = items.filter(bill => bill.importo !== null && bill.importo !== undefined && bill.importo !== "" && Number.isFinite(Number(bill.importo)));
    return { year, items: sorted, total: amounts.length ? amounts.reduce((sum, bill) => sum + Number(bill.importo), 0) : null };
  });
}

const INVOICE_STYLE = `
  .container{padding:0 16px 16px}
  details{border-top:1px solid var(--divider-color);padding:10px 0}
  summary{font-weight:600;cursor:pointer;line-height:1.6}
  .invoice{display:flex;gap:12px;justify-content:space-between;align-items:center;border-top:1px solid var(--divider-color);padding:12px 0;flex-wrap:wrap}
  .details{min-width:180px;flex:1;line-height:1.55}
  .secondary{font-size:.88em;color:var(--secondary-text-color)}
  button{cursor:pointer;padding:9px 12px;border-radius:8px;background:var(--primary-color);color:var(--text-primary-color,#fff);border:0;min-height:38px;font:inherit}
  .pdf-actions{display:flex;gap:8px;flex-wrap:wrap}
  button:disabled{opacity:.6;cursor:wait}
  .notice{font-size:.88em;color:var(--secondary-text-color);padding:6px 0}
`;

// The cards are defined in the registry that the frontend uses. Up to Home Assistant 2026.10 the page starts this
// file and the frontend at the same time, and the first thing the frontend loads is a polyfill (scoped custom
// element registry) that replaces window.customElements with a new, empty registry. A card defined before the
// swap stays in the old one, where the frontend no longer looks: "Custom element doesn't exist" until the page is
// reloaded, with nothing in the console (fixed in Home Assistant 2026.11, home-assistant/frontend#54444). So the
// cards wait for the polyfill, or, without it, for the frontend's root element, which it defines after the polyfill.
// `customElements` is read when the cards are defined, not when this file starts: after the swap it is the new one.
function defineCards() {
  for (const [type, cardClass] of [
    ["plenitude-consumption-card", PlenitudeConsumptionCard],
    ["plenitude-billing-card", PlenitudeBillingCard],
    ["plenitude-invoice-card", PlenitudeInvoiceCard],
  ]) {
    if (!customElements.get(type)) {
      customElements.define(type, cardClass);
    }
  }
}

if (window.CustomElementRegistryPolyfill || customElements.get("home-assistant")) {
  defineCards();
} else {
  // Before the swap this is the old registry: the polyfill registers a stand-in for the root element there too.
  customElements.whenDefined("home-assistant").then(defineCards);
}

// Names and descriptions for the card picker. Getters: this file is loaded before the frontend knows the language
// of the user, and the picker reads them only when it opens.
window.customCards = window.customCards || [];
for (const [type, name, description] of [
  ["plenitude-consumption-card", "consumption_card", "consumption_card_desc"],
  ["plenitude-billing-card", "billing_card", "billing_card_desc"],
  ["plenitude-invoice-card", "invoices_card", "invoices_card_desc"],
]) {
  if (!window.customCards.some((card) => card.type === type)) {
    window.customCards.push({
      type,
      get name() {
        return tr(pageLang(), name);
      },
      get description() {
        return tr(pageLang(), description);
      },
      preview: false,
      documentationURL: "https://github.com/EnrCol/ha-plenitude",
    });
  }
}

console.info(`%c PLENITUDE-CARDS %c ${CARD_VERSION} `, "background:#2a78d6;color:#fff", "");
