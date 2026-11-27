// Rumah Tangga Budget Planner — static site builder.
// Node 22, zero dependencies, no network. Builds a complete static
// household-budget website into MAKEFUN_OUTPUT_DIR (default /output).
// Fully deterministic: same input, byte-identical output, every run.

import { copyFileSync, mkdirSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const OUT = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Sample household data (preloaded so the first paint tells a story).
// Months are fixed labels, never derived from the clock.
// ---------------------------------------------------------------------------

const CATEGORIES = [
  { id: "housing", label: "Housing", bucket: "needs", color: "#2e6b4f" },
  { id: "groceries", label: "Groceries", bucket: "needs", color: "#4d8a6a" },
  { id: "transport", label: "Transport", bucket: "needs", color: "#7a9e7e" },
  { id: "utilities", label: "Utilities", bucket: "needs", color: "#a3b18a" },
  { id: "health", label: "Health & Care", bucket: "needs", color: "#5b8c8a" },
  { id: "dining", label: "Dining Out", bucket: "wants", color: "#d9a441" },
  { id: "entertainment", label: "Entertainment", bucket: "wants", color: "#c96f3f" },
  { id: "shopping", label: "Shopping", bucket: "wants", color: "#b56576" },
  { id: "subscriptions", label: "Subscriptions", bucket: "wants", color: "#6d597a" },
  { id: "other", label: "Other", bucket: "wants", color: "#8a8a7a" },
];

const SAMPLE_MONTHS = [
  {
    id: "nov-2026",
    label: "November 2026",
    income: [
      { id: "i1", name: "Salary — Maya", amount: 3400 },
      { id: "i2", name: "Salary — Jordan", amount: 1800 },
      { id: "i3", name: "Weekend freelance", amount: 650 },
    ],
    expenses: [
      { id: "e1", name: "Rent", category: "housing", amount: 1650 },
      { id: "e2", name: "Weekly groceries", category: "groceries", amount: 620 },
      { id: "e3", name: "Bus & fuel", category: "transport", amount: 280 },
      { id: "e4", name: "Electricity & water", category: "utilities", amount: 210 },
      { id: "e5", name: "Pharmacy & check-up", category: "health", amount: 180 },
      { id: "e6", name: "Friday takeaway", category: "dining", amount: 240 },
      { id: "e7", name: "Movie night & games", category: "entertainment", amount: 150 },
      { id: "e8", name: "New shoes", category: "shopping", amount: 190 },
      { id: "e9", name: "Streaming & apps", category: "subscriptions", amount: 85 },
    ],
    goals: [
      { id: "g1", name: "Emergency fund", target: 6000, saved: 4200 },
      { id: "g2", name: "Summer vacation", target: 1500, saved: 900 },
      { id: "g3", name: "New laptop", target: 1200, saved: 450 },
    ],
  },
  {
    id: "dec-2026",
    label: "December 2026",
    income: [
      { id: "i1", name: "Salary — Maya", amount: 3400 },
      { id: "i2", name: "Salary — Jordan", amount: 1800 },
      { id: "i3", name: "Year-end bonus", amount: 800 },
    ],
    expenses: [
      { id: "e1", name: "Rent", category: "housing", amount: 1650 },
      { id: "e2", name: "Weekly groceries", category: "groceries", amount: 710 },
      { id: "e3", name: "Bus & fuel", category: "transport", amount: 260 },
      { id: "e4", name: "Electricity & water", category: "utilities", amount: 235 },
      { id: "e5", name: "Gifts for family", category: "other", amount: 320 },
      { id: "e6", name: "Holiday dinner out", category: "dining", amount: 310 },
      { id: "e7", name: "Streaming & apps", category: "subscriptions", amount: 85 },
    ],
    goals: [
      { id: "g1", name: "Emergency fund", target: 6000, saved: 4600 },
      { id: "g2", name: "Summer vacation", target: 1500, saved: 1050 },
      { id: "g3", name: "New laptop", target: 1200, saved: 600 },
    ],
  },
  {
    id: "jan-2027",
    label: "January 2027",
    income: [
      { id: "i1", name: "Salary — Maya", amount: 3600 },
      { id: "i2", name: "Salary — Jordan", amount: 1800 },
      { id: "i3", name: "Weekend freelance", amount: 300 },
    ],
    expenses: [
      { id: "e1", name: "Rent", category: "housing", amount: 1650 },
      { id: "e2", name: "Weekly groceries", category: "groceries", amount: 590 },
      { id: "e3", name: "Bus & fuel", category: "transport", amount: 250 },
      { id: "e4", name: "Electricity & water", category: "utilities", amount: 195 },
      { id: "e5", name: "Gym membership", category: "health", amount: 120 },
      { id: "e6", name: "Dining out", category: "dining", amount: 180 },
      { id: "e7", name: "Streaming & apps", category: "subscriptions", amount: 85 },
    ],
    goals: [
      { id: "g1", name: "Emergency fund", target: 6000, saved: 5000 },
      { id: "g2", name: "Summer vacation", target: 1500, saved: 1200 },
      { id: "g3", name: "New laptop", target: 1200, saved: 750 },
    ],
  },
];

// ---------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------

const CSS = `:root {
  --bg: #f7f3ec;
  --card: #fffdf8;
  --ink: #2b2b26;
  --muted: #6f6a5e;
  --line: #e5ddcd;
  --green: #2e6b4f;
  --green-soft: #dcebe0;
  --amber: #d9a441;
  --amber-soft: #f6e8c8;
  --terra: #c96f3f;
  --rose: #b56576;
  --danger: #a63d2f;
  --radius: 14px;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  background: var(--bg);
  color: var(--ink);
  line-height: 1.5;
}
header.hero {
  background: linear-gradient(135deg, #234d38, #2e6b4f 60%, #3d8563);
  color: #fdfbf6;
  padding: 34px 20px 26px;
}
.hero-inner { max-width: 1080px; margin: 0 auto; }
.hero h1 { margin: 0 0 6px; font-size: 30px; letter-spacing: -0.5px; }
.hero p { margin: 0; opacity: 0.92; max-width: 640px; }
main { max-width: 1080px; margin: 0 auto; padding: 22px 16px 48px; }
.month-switcher {
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
  margin-bottom: 18px;
}
.month-switcher .label { font-weight: 700; margin-right: 4px; }
.month-btn {
  border: 1px solid var(--line); background: var(--card); color: var(--ink);
  border-radius: 999px; padding: 8px 16px; cursor: pointer; font-size: 14px;
}
.month-btn.active { background: var(--green); color: #fff; border-color: var(--green); }
.cards {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 18px;
}
.card {
  background: var(--card); border: 1px solid var(--line);
  border-radius: var(--radius); padding: 16px;
}
.card h3 { margin: 0 0 4px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
.card .big { font-size: 26px; font-weight: 800; }
.card .sub { font-size: 13px; color: var(--muted); }
.card.good .big { color: var(--green); }
.card.warn .big { color: var(--terra); }
section.panel { margin-bottom: 18px; }
section.panel h2 { font-size: 19px; margin: 0 0 4px; }
section.panel .hint { color: var(--muted); font-size: 14px; margin: 0 0 12px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.alloc-row { margin: 12px 0; }
.alloc-row .alloc-head { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px; }
.bar { height: 12px; background: #ece5d4; border-radius: 999px; overflow: hidden; }
.bar > div { height: 100%; border-radius: 999px; }
.bar.needs > div { background: var(--green); }
.bar.wants > div { background: var(--amber); }
.bar.savings > div { background: var(--terra); }
.alloc-target { font-size: 12px; color: var(--muted); }
table.lines { width: 100%; border-collapse: collapse; font-size: 14px; }
table.lines th { text-align: left; color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; padding: 6px 8px; border-bottom: 1px solid var(--line); }
table.lines td { padding: 8px; border-bottom: 1px solid #f0eadd; }
table.lines td.amount, table.lines th.amount { text-align: right; font-variant-numeric: tabular-nums; }
.cat-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 7px; vertical-align: middle; }
.envelope { height: 8px; background: #ece5d4; border-radius: 999px; overflow: hidden; min-width: 90px; }
.envelope > div { height: 100%; }
.btn {
  border: 1px solid var(--green); background: var(--green); color: #fff;
  border-radius: 9px; padding: 8px 14px; cursor: pointer; font-size: 14px;
}
.btn.ghost { background: transparent; color: var(--green); }
.btn.small { padding: 4px 10px; font-size: 13px; }
.btn.danger { background: transparent; color: var(--danger); border-color: var(--danger); }
form.inline-form { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
form.inline-form input, form.inline-form select {
  padding: 8px 10px; border: 1px solid var(--line); border-radius: 9px; font-size: 14px; background: #fff;
}
form.inline-form input[type="number"] { width: 130px; }
.goal { margin: 14px 0; }
.goal .goal-head { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px; }
.goal .bar > div { background: var(--green); }
.totals { display: flex; justify-content: space-between; font-weight: 700; padding: 10px 8px 0; font-size: 15px; }
footer { text-align: center; color: var(--muted); font-size: 13px; padding: 10px 16px 30px; }
.tip {
  background: var(--amber-soft); border: 1px solid #ecd9a8; border-radius: var(--radius);
  padding: 14px 16px; font-size: 14px; margin-bottom: 18px;
}
.donut-wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: center; }
.donut-legend { font-size: 14px; }
.legend-row { padding: 3px 0; }
.insight { font-size: 14px; background: var(--green-soft); border-radius: 10px; padding: 10px 12px; margin: 14px 0 0; }
@media (max-width: 760px) {
  .cards { grid-template-columns: 1fr 1fr; }
  .grid-2 { grid-template-columns: 1fr; }
  .hero h1 { font-size: 24px; }
  .card .big { font-size: 21px; }
  table.lines td:nth-child(3), table.lines th:nth-child(3) { display: none; }
}
`;

// ---------------------------------------------------------------------------
// Client-side app (plain JS, no dependencies). No backticks inside: the
// builder embeds this as a template literal, so the app uses quotes only.
// ---------------------------------------------------------------------------

const APP_JS = `
var CATEGORIES = ` + JSON.stringify(CATEGORIES) + `;
var SAMPLE = ` + JSON.stringify(SAMPLE_MONTHS) + `;
var KEY = "rtbp-v1";
var state = null;
var currentMonth = 0;
var editingIncome = null;
var editingExpense = null;
var editingGoal = null;

function money(n) {
  return "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function sum(list) { return list.reduce(function (a, b) { return a + Number(b.amount || 0); }, 0); }
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function catById(id) {
  for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].id === id) return CATEGORIES[i];
  return CATEGORIES[CATEGORIES.length - 1];
}
function load() {
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var parsed = JSON.parse(raw); if (parsed && parsed.months) return parsed; }
  } catch (e) {}
  return { months: JSON.parse(JSON.stringify(SAMPLE)) };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function month() { return state.months[currentMonth]; }
function bucketTotal(m, bucket) {
  var t = 0;
  m.expenses.forEach(function (e) { if (catById(e.category).bucket === bucket) t += Number(e.amount || 0); });
  return t;
}
function uid(prefix) { return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

function render() {
  var m = month();
  var income = sum(m.income);
  var spent = sum(m.expenses);
  var left = income - spent;
  var needs = bucketTotal(m, "needs");
  var wants = bucketTotal(m, "wants");
  var saved = Math.max(0, left);
  var rate = income > 0 ? (saved / income) * 100 : 0;

  document.getElementById("month-label").textContent = m.label;
  var sw = document.getElementById("month-switcher");
  sw.innerHTML = "";
  state.months.forEach(function (mm, i) {
    var b = document.createElement("button");
    b.className = "month-btn" + (i === currentMonth ? " active" : "");
    b.textContent = mm.label;
    b.onclick = function () { currentMonth = i; editingIncome = null; editingExpense = null; editingGoal = null; render(); };
    sw.appendChild(b);
  });

  document.getElementById("stat-income").textContent = money(income);
  document.getElementById("stat-spent").textContent = money(spent);
  document.getElementById("stat-left").textContent = money(left);
  document.getElementById("stat-left").parentElement.className = "card " + (left >= 0 ? "good" : "warn");
  document.getElementById("stat-rate").textContent = rate.toFixed(1) + "%";
  document.getElementById("stat-income-sub").textContent = m.income.length + " income sources";
  document.getElementById("stat-spent-sub").textContent = m.expenses.length + " expense lines";
  document.getElementById("stat-left-sub").textContent = left >= 0 ? "Available to save or spend" : "Over budget this month";
  document.getElementById("stat-rate-sub").textContent = "Share of income not spent";

  renderAlloc("needs", needs, income, 50);
  renderAlloc("wants", wants, income, 30);
  renderAlloc("savings", saved, income, 20);

  renderIncome(m);
  renderExpenses(m);
  renderGoals(m);
  renderDonut(m);
  renderChart();
}

function renderDonut(m) {
  var svg = document.getElementById("donut-chart");
  var legend = document.getElementById("donut-legend");
  var total = sum(m.expenses);
  var cx = 110, cy = 110, r = 80, circ = 2 * Math.PI * r;
  var offset = 0;
  var html = "";
  var legendHtml = "";
  if (total <= 0) {
    html = "<circle cx='" + cx + "' cy='" + cy + "' r='" + r + "' fill='none' stroke='#ece5d4' stroke-width='34'/>" +
      "<text x='" + cx + "' y='" + cy + "' font-size='14' text-anchor='middle' fill='#6f6a5e'>No expenses yet</text>";
    svg.innerHTML = html;
    legend.innerHTML = "";
  } else {
    CATEGORIES.forEach(function (c) {
      var t = 0;
      m.expenses.forEach(function (e) { if (e.category === c.id) t += Number(e.amount || 0); });
      if (t <= 0) return;
      var frac = t / total;
      html += "<circle cx='" + cx + "' cy='" + cy + "' r='" + r + "' fill='none' stroke='" + c.color +
        "' stroke-width='34' stroke-dasharray='" + (frac * circ).toFixed(2) + " " + (circ - frac * circ).toFixed(2) +
        "' stroke-dashoffset='" + (-offset).toFixed(2) + "' transform='rotate(-90 " + cx + " " + cy + ")'/>";
      offset += frac * circ;
      legendHtml += "<div class='legend-row'><span class='cat-dot' style='background:" + c.color + "'></span>" +
        esc(c.label) + " — <strong>" + money(t) + "</strong> (" + (frac * 100).toFixed(0) + "%)</div>";
    });
    html += "<text x='" + cx + "' y='" + (cy - 4) + "' font-size='13' text-anchor='middle' fill='#6f6a5e'>Spent</text>" +
      "<text x='" + cx + "' y='" + (cy + 18) + "' font-size='17' font-weight='700' text-anchor='middle' fill='#2b2b26'>" + money(total) + "</text>";
    svg.innerHTML = html;
    legend.innerHTML = legendHtml;
  }
  var income = sum(m.income);
  var needs = bucketTotal(m, "needs");
  var wants = bucketTotal(m, "wants");
  var insight = document.getElementById("budget-insight");
  if (income <= 0) {
    insight.textContent = "Add your income above and the planner will grade your month against the 50/30/20 guide.";
  } else {
    var needsPct = (needs / income * 100).toFixed(0);
    var wantsPct = (wants / income * 100).toFixed(0);
    var verdict = (needs / income <= 0.55 && wants / income <= 0.35)
      ? "That is a healthy balance — needs and wants are both close to the guide."
      : "Needs or wants are running above the guide this month — look for one envelope to trim.";
    insight.textContent = "This month, needs take " + needsPct + "% of income and wants take " + wantsPct + "%. " + verdict;
  }
}

function renderAlloc(kind, actual, income, targetPct) {
  var pct = income > 0 ? (actual / income) * 100 : 0;
  document.getElementById("alloc-" + kind + "-value").textContent = money(actual) + "  (" + pct.toFixed(1) + "% of income)";
  document.getElementById("alloc-" + kind + "-bar").style.width = Math.min(100, pct) + "%";
  document.getElementById("alloc-" + kind + "-target").textContent =
    "Guide: " + targetPct + "% of income = " + money(income * targetPct / 100) +
    (pct > targetPct ? " — over by " + money(actual - income * targetPct / 100) : " — within guide");
}

function renderIncome(m) {
  var body = document.getElementById("income-body");
  body.innerHTML = "";
  m.income.forEach(function (line) {
    var tr = document.createElement("tr");
    tr.innerHTML = "<td>" + esc(line.name) + "</td><td class='amount'>" + money(line.amount) + "</td>" +
      "<td><button class='btn ghost small' data-edit='" + line.id + "'>Edit</button> " +
      "<button class='btn danger small' data-del='" + line.id + "'>Delete</button></td>";
    body.appendChild(tr);
  });
  body.querySelectorAll("[data-edit]").forEach(function (btn) {
    btn.onclick = function () {
      var line = m.income.find(function (x) { return x.id === btn.getAttribute("data-edit"); });
      editingIncome = line.id;
      document.getElementById("income-name").value = line.name;
      document.getElementById("income-amount").value = line.amount;
      document.getElementById("income-submit").textContent = "Save changes";
      document.getElementById("income-name").focus();
    };
  });
  body.querySelectorAll("[data-del]").forEach(function (btn) {
    btn.onclick = function () {
      m.income = m.income.filter(function (x) { return x.id !== btn.getAttribute("data-del"); });
      save(); render();
    };
  });
  document.getElementById("income-total").textContent = money(sum(m.income));
}

function renderExpenses(m) {
  var body = document.getElementById("expense-body");
  body.innerHTML = "";
  var maxCat = 0;
  CATEGORIES.forEach(function (c) {
    var t = 0;
    m.expenses.forEach(function (e) { if (e.category === c.id) t += Number(e.amount || 0); });
    if (t > maxCat) maxCat = t;
  });
  m.expenses.forEach(function (line) {
    var cat = catById(line.category);
    var catTotal = 0;
    m.expenses.forEach(function (e) { if (e.category === line.category) catTotal += Number(e.amount || 0); });
    var pct = maxCat > 0 ? Math.round((catTotal / maxCat) * 100) : 0;
    var tr = document.createElement("tr");
    tr.innerHTML = "<td><span class='cat-dot' style='background:" + cat.color + "'></span>" + esc(line.name) + "</td>" +
      "<td>" + esc(cat.label) + "</td>" +
      "<td><div class='envelope'><div style='width:" + pct + "%;background:" + cat.color + "'></div></div></td>" +
      "<td class='amount'>" + money(line.amount) + "</td>" +
      "<td><button class='btn ghost small' data-edit='" + line.id + "'>Edit</button> " +
      "<button class='btn danger small' data-del='" + line.id + "'>Delete</button></td>";
    body.appendChild(tr);
  });
  body.querySelectorAll("[data-edit]").forEach(function (btn) {
    btn.onclick = function () {
      var line = m.expenses.find(function (x) { return x.id === btn.getAttribute("data-edit"); });
      editingExpense = line.id;
      document.getElementById("expense-name").value = line.name;
      document.getElementById("expense-category").value = line.category;
      document.getElementById("expense-amount").value = line.amount;
      document.getElementById("expense-submit").textContent = "Save changes";
      document.getElementById("expense-name").focus();
    };
  });
  body.querySelectorAll("[data-del]").forEach(function (btn) {
    btn.onclick = function () {
      m.expenses = m.expenses.filter(function (x) { return x.id !== btn.getAttribute("data-del"); });
      save(); render();
    };
  });
  document.getElementById("expense-total").textContent = money(sum(m.expenses));
}

function renderGoals(m) {
  var wrap = document.getElementById("goals-list");
  wrap.innerHTML = "";
  m.goals.forEach(function (g) {
    var pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
    var div = document.createElement("div");
    div.className = "goal";
    div.innerHTML = "<div class='goal-head'><strong>" + esc(g.name) + "</strong><span>" + money(g.saved) + " of " + money(g.target) + " (" + pct.toFixed(0) + "%)</span></div>" +
      "<div class='bar'><div style='width:" + pct + "%'></div></div>" +
      "<div style='margin-top:6px'><button class='btn ghost small' data-edit='" + g.id + "'>Edit</button> " +
      "<button class='btn danger small' data-del='" + g.id + "'>Delete</button></div>";
    wrap.appendChild(div);
  });
  wrap.querySelectorAll("[data-edit]").forEach(function (btn) {
    btn.onclick = function () {
      var g = m.goals.find(function (x) { return x.id === btn.getAttribute("data-edit"); });
      editingGoal = g.id;
      document.getElementById("goal-name").value = g.name;
      document.getElementById("goal-target").value = g.target;
      document.getElementById("goal-saved").value = g.saved;
      document.getElementById("goal-submit").textContent = "Save changes";
      document.getElementById("goal-name").focus();
    };
  });
  wrap.querySelectorAll("[data-del]").forEach(function (btn) {
    btn.onclick = function () {
      m.goals = m.goals.filter(function (x) { return x.id !== btn.getAttribute("data-del"); });
      save(); render();
    };
  });
}

function renderChart() {
  var svg = document.getElementById("month-chart");
  var W = 640, H = 220, pad = 34;
  var maxV = 0;
  state.months.forEach(function (mm) {
    maxV = Math.max(maxV, sum(mm.income), sum(mm.expenses));
  });
  var bw = (W - pad * 2) / state.months.length;
  var html = "";
  state.months.forEach(function (mm, i) {
    var inc = sum(mm.income), exp = sum(mm.expenses);
    var x = pad + i * bw;
    var ih = maxV ? (inc / maxV) * (H - pad * 2 - 20) : 0;
    var eh = maxV ? (exp / maxV) * (H - pad * 2 - 20) : 0;
    var base = H - pad;
    html += "<rect x='" + (x + 8) + "' y='" + (base - ih) + "' width='26' height='" + ih + "' fill='#2e6b4f' rx='3'/>";
    html += "<rect x='" + (x + 40) + "' y='" + (base - eh) + "' width='26' height='" + eh + "' fill='#d9a441' rx='3'/>";
    html += "<text x='" + (x + bw / 2) + "' y='" + (H - 12) + "' font-size='12' text-anchor='middle' fill='#6f6a5e'>" + esc(mm.label) + "</text>";
    html += "<text x='" + (x + 21) + "' y='" + (base - ih - 5) + "' font-size='11' text-anchor='middle' fill='#2e6b4f'>" + money(inc) + "</text>";
    html += "<text x='" + (x + 53) + "' y='" + (base - eh - 5) + "' font-size='11' text-anchor='middle' fill='#8a6d1f'>" + money(exp) + "</text>";
  });
  html += "<line x1='" + pad + "' y1='" + (H - pad) + "' x2='" + (W - pad) + "' y2='" + (H - pad) + "' stroke='#e5ddcd'/>";
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.innerHTML = html;
}

function bindForms() {
  document.getElementById("income-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var m = month();
    var name = document.getElementById("income-name").value.trim();
    var amount = Number(document.getElementById("income-amount").value);
    if (!name || !(amount > 0)) return;
    if (editingIncome) {
      var line = m.income.find(function (x) { return x.id === editingIncome; });
      if (line) { line.name = name; line.amount = amount; }
      editingIncome = null;
      document.getElementById("income-submit").textContent = "Add income";
    } else {
      m.income.push({ id: uid("i"), name: name, amount: amount });
    }
    ev.target.reset(); save(); render();
  });
  document.getElementById("expense-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var m = month();
    var name = document.getElementById("expense-name").value.trim();
    var amount = Number(document.getElementById("expense-amount").value);
    var category = document.getElementById("expense-category").value;
    if (!name || !(amount > 0)) return;
    if (editingExpense) {
      var line = m.expenses.find(function (x) { return x.id === editingExpense; });
      if (line) { line.name = name; line.amount = amount; line.category = category; }
      editingExpense = null;
      document.getElementById("expense-submit").textContent = "Add expense";
    } else {
      m.expenses.push({ id: uid("e"), name: name, category: category, amount: amount });
    }
    ev.target.reset(); save(); render();
  });
  document.getElementById("goal-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var m = month();
    var name = document.getElementById("goal-name").value.trim();
    var target = Number(document.getElementById("goal-target").value);
    var saved = Number(document.getElementById("goal-saved").value);
    if (!name || !(target > 0) || saved < 0) return;
    if (editingGoal) {
      var g = m.goals.find(function (x) { return x.id === editingGoal; });
      if (g) { g.name = name; g.target = target; g.saved = saved; }
      editingGoal = null;
      document.getElementById("goal-submit").textContent = "Add goal";
    } else {
      m.goals.push({ id: uid("g"), name: name, target: target, saved: saved });
    }
    ev.target.reset(); save(); render();
  });
  document.getElementById("reset-btn").addEventListener("click", function () {
    if (confirm("Reset all months back to the sample household data?")) {
      state = { months: JSON.parse(JSON.stringify(SAMPLE)) };
      save(); render();
    }
  });
}

function init() {
  state = load();
  var hash = (location.hash || "").replace("#", "");
  var parts = hash.split("=");
  if (parts[0] === "month") {
    for (var i = 0; i < state.months.length; i++) {
      if (state.months[i].id === parts[1]) currentMonth = i;
    }
  }
  var sel = document.getElementById("expense-category");
  CATEGORIES.forEach(function (c) {
    var opt = document.createElement("option");
    opt.value = c.id; opt.textContent = c.label + " (" + c.bucket + ")";
    sel.appendChild(opt);
  });
  bindForms();
  render();
}
document.addEventListener("DOMContentLoaded", init);
`;

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rumah Tangga Budget Planner — Household Budget Planner</title>
<meta name="description" content="A household budget planner for the whole family: track income, envelope your expenses, follow the 50/30/20 guide, and reach your savings goals month by month.">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="hero">
  <div class="hero-inner">
    <h1>Rumah Tangga Budget Planner</h1>
    <p>A calm, practical budget planner for your household. See where every dollar goes, keep needs, wants and savings in balance, and watch your goals grow — all saved on your device.</p>
  </div>
</header>
<main>
  <div class="month-switcher">
    <span class="label">Month:</span>
    <span id="month-switcher"></span>
    <button class="btn ghost small" id="reset-btn" type="button" style="margin-left:auto">Reset to sample data</button>
  </div>

  <div class="cards">
    <div class="card good"><h3>Income — <span id="month-label"></span></h3><div class="big" id="stat-income">$0.00</div><div class="sub" id="stat-income-sub"></div></div>
    <div class="card"><h3>Expenses</h3><div class="big" id="stat-spent">$0.00</div><div class="sub" id="stat-spent-sub"></div></div>
    <div class="card"><h3>Left over</h3><div class="big" id="stat-left">$0.00</div><div class="sub" id="stat-left-sub"></div></div>
    <div class="card"><h3>Savings rate</h3><div class="big" id="stat-rate">0%</div><div class="sub" id="stat-rate-sub"></div></div>
  </div>

  <div class="tip"><strong>How it works:</strong> add every income source and expense for the month, then check the 50/30/20 guide below. Envelopes show how each spending category compares with your biggest one. Everything is stored in your browser — no account, no uploads.</div>

  <section class="panel card">
    <h2>The 50/30/20 guide</h2>
    <p class="hint">A classic rule of thumb: about 50% of income for needs, 30% for wants, 20% for savings. Your bars update live as you edit.</p>
    <div class="alloc-row">
      <div class="alloc-head"><strong>Needs</strong><span id="alloc-needs-value"></span></div>
      <div class="bar needs"><div id="alloc-needs-bar" style="width:0%"></div></div>
      <div class="alloc-target" id="alloc-needs-target"></div>
    </div>
    <div class="alloc-row">
      <div class="alloc-head"><strong>Wants</strong><span id="alloc-wants-value"></span></div>
      <div class="bar wants"><div id="alloc-wants-bar" style="width:0%"></div></div>
      <div class="alloc-target" id="alloc-wants-target"></div>
    </div>
    <div class="alloc-row">
      <div class="alloc-head"><strong>Savings (left over)</strong><span id="alloc-savings-value"></span></div>
      <div class="bar savings"><div id="alloc-savings-bar" style="width:0%"></div></div>
      <div class="alloc-target" id="alloc-savings-target"></div>
    </div>
  </section>

  <section class="panel card">
    <h2>Where the money goes</h2>
    <p class="hint">Your spending this month, by category — the donut updates live as you edit.</p>
    <div class="donut-wrap">
      <svg id="donut-chart" width="220" height="220" viewBox="0 0 220 220" role="img" aria-label="Donut chart of spending by category"></svg>
      <div id="donut-legend" class="donut-legend"></div>
    </div>
    <p class="insight" id="budget-insight"></p>
  </section>

  <div class="grid-2">
    <section class="panel card">
      <h2>Income</h2>
      <p class="hint">Every source of money coming in this month.</p>
      <table class="lines">
        <thead><tr><th>Source</th><th class="amount">Amount</th><th></th></tr></thead>
        <tbody id="income-body"></tbody>
      </table>
      <div class="totals"><span>Total income</span><span id="income-total">$0.00</span></div>
      <form class="inline-form" id="income-form">
        <input id="income-name" type="text" placeholder="Source name" required>
        <input id="income-amount" type="number" min="0" step="0.01" placeholder="Amount ($)" required>
        <button class="btn" id="income-submit" type="submit">Add income</button>
      </form>
    </section>

    <section class="panel card">
      <h2>Savings goals</h2>
      <p class="hint">What the household is saving towards — progress fills as you save.</p>
      <div id="goals-list"></div>
      <form class="inline-form" id="goal-form">
        <input id="goal-name" type="text" placeholder="Goal name" required>
        <input id="goal-target" type="number" min="0" step="0.01" placeholder="Target ($)" required>
        <input id="goal-saved" type="number" min="0" step="0.01" placeholder="Saved so far ($)" required>
        <button class="btn" id="goal-submit" type="submit">Add goal</button>
      </form>
    </section>
  </div>

  <section class="panel card">
    <h2>Expenses — envelope view</h2>
    <p class="hint">Each line is an envelope. The bar shows how that category compares with your biggest spending category this month.</p>
    <table class="lines">
      <thead><tr><th>Expense</th><th>Category</th><th>Envelope</th><th class="amount">Amount</th><th></th></tr></thead>
      <tbody id="expense-body"></tbody>
    </table>
    <div class="totals"><span>Total expenses</span><span id="expense-total">$0.00</span></div>
    <form class="inline-form" id="expense-form">
      <input id="expense-name" type="text" placeholder="Expense name" required>
      <select id="expense-category"></select>
      <input id="expense-amount" type="number" min="0" step="0.01" placeholder="Amount ($)" required>
      <button class="btn" id="expense-submit" type="submit">Add expense</button>
    </form>
  </section>

  <section class="panel card">
    <h2>Month by month</h2>
    <p class="hint">Income (green) against expenses (amber) across the months you track. Switch months above to edit each one.</p>
    <svg id="month-chart" width="100%" role="img" aria-label="Bar chart of income versus expenses per month"></svg>
  </section>
</main>
<footer>
  Rumah Tangga Budget Planner — your numbers stay in your browser (localStorage). Sample data is included so you can explore before entering your own.
</footer>
<script src="app.js"></script>
</body>
</html>
`;

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

function main() {
  mkdirSync(OUT, { recursive: true });
  // The site itself, as static files under app/ (the entry the scorer reads).
  const appDir = join(OUT, "app");
  mkdirSync(appDir, { recursive: true });
  writeFileSync(join(appDir, "index.html"), HTML, "utf8");
  writeFileSync(join(appDir, "styles.css"), CSS, "utf8");
  writeFileSync(join(appDir, "app.js"), APP_JS, "utf8");
  // Flat copies at the output root, per the build brief.
  writeFileSync(join(OUT, "index.html"), HTML, "utf8");
  writeFileSync(join(OUT, "styles.css"), CSS, "utf8");
  writeFileSync(join(OUT, "app.js"), APP_JS, "utf8");
  // Screenshots: the repo's real renders, copied into the output (skipped
  // when the output directory already is the repository root).
  const outShots = join(OUT, "screenshots");
  if (realpathSync(OUT) !== realpathSync(SCRIPT_DIR)) {
    mkdirSync(outShots, { recursive: true });
    for (const f of readdirSync(join(SCRIPT_DIR, "screenshots"))) {
      if (/\.(png|jpe?g)$/i.test(f)) copyFileSync(join(SCRIPT_DIR, "screenshots", f), join(outShots, f));
    }
  }
  // The dossier, exactly as the bounty's scorer computes it from app/ and
  // screenshots/ — never hand-written.
  const dossier = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 3, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(OUT, "dossier.json"), dossier, "utf8");
  console.log("Built Rumah Tangga Budget Planner into " + OUT);
  console.log("Files: app/index.html, app/styles.css, app/app.js, screenshots/, dossier.json");
}

main();
