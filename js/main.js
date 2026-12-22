import { Calculator } from './calculator.js';
import * as history from './history.js';
import * as memory from './memory.js';
import * as theme from './theme.js';
import * as settings from './settings.js';
import * as keyboard from './keyboard.js';
import * as utils from './utilities.js';
import * as converter from './converter.js';
import * as currency from './currency.js';
import * as percentage from './percentage.js';
import * as dateCalc from './date-calculator.js';

// ---------- State ----------
const cfg = settings.load();
theme.initTheme();

const calc = new Calculator({
  angleMode: cfg.angle,
  precision: cfg.precision,
  onUpdate: renderDisplay,
});

let currentMode = 'basic'; // basic | scientific | tools
let soundEnabled = cfg.sound;
let hapticEnabled = cfg.haptic;

// ---------- DOM ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const expressionEl = $('#expression');
const resultEl = $('#result');
const memoryIndicator = $('#memory-indicator');
const basicKeypad = $('#basic-keypad');
const sciKeypad = $('#scientific-keypad');
const mainView = $('#main-view');
const toolsView = $('#tools-view');
const historyPanel = $('#history-panel');
const settingsPanel = $('#settings-panel');
const overlay = $('#overlay');
const btnDeg = $('#btn-deg');

// ---------- Render ----------
function renderDisplay({ expression, result, isError, memory: mem, angleMode }) {
  expressionEl.textContent = expression || '';
  resultEl.textContent = result;
  resultEl.classList.toggle('error', isError);
  resultEl.classList.remove('updated');
  void resultEl.offsetWidth;
  resultEl.classList.add('updated');

  // dynamic font size for long numbers
  const len = String(result).length;
  if (len > 12) resultEl.style.fontSize = 'clamp(22px, 7vw, 36px)';
  else if (len > 9) resultEl.style.fontSize = 'clamp(28px, 9vw, 44px)';
  else resultEl.style.fontSize = '';

  if (mem !== null && mem !== undefined) {
    memoryIndicator.hidden = false;
  } else {
    memoryIndicator.hidden = true;
  }

  if (btnDeg) btnDeg.textContent = angleMode === 'deg' ? 'DEG' : 'RAD';
}

// ---------- Feedback ----------
function feedback() {
  if (hapticEnabled) utils.vibrate(8);
  utils.playClickSound(soundEnabled);
}

// ---------- Mode switching ----------
function setMode(mode) {
  currentMode = mode;
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  if (mode === 'tools') {
    mainView.hidden = true;
    toolsView.hidden = false;
  } else {
    mainView.hidden = false;
    toolsView.hidden = true;
    basicKeypad.hidden = mode !== 'basic';
    sciKeypad.hidden = mode !== 'scientific';
  }
}

$$('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    feedback();
    setMode(tab.dataset.mode);
  });
});

// ---------- Button handling ----------
function handleAction(action, value) {
  feedback();
  switch (action) {
    case 'clear': calc.clear(); break;
    case 'backspace': calc.backspace(); break;
    case 'equals': calc.equals(); break;
    case 'percent': calc.inputPercent(); break;
    case 'add': case 'subtract': case 'multiply': case 'divide':
      calc.inputOperator(action); break;
    case 'mc': calc.memoryClear(); break;
    case 'mr': calc.memoryRecall(); break;
    case 'mplus': calc.memoryAdd(); break;
    case 'mminus': calc.memorySubtract(); break;
    case 'ms': calc.memoryStore(); break;
    case 'toggle-angle': {
      const next = calc.angleMode === 'deg' ? 'rad' : 'deg';
      calc.setAngleMode(next);
      settings.save('angle', next);
      calc.update();
      break;
    }
    case 'sin': case 'cos': case 'tan': case 'asin': case 'acos': case 'atan':
    case 'ln': case 'log': case 'sqrt': case 'cbrt': case 'square': case 'cube':
    case 'power': case 'reciprocal': case 'exp': case 'pow10': case 'factorial':
    case 'abs': case 'mod':
      calc.inputFunction(action); break;
    case 'pi': calc.inputConstant('pi'); break;
    case 'e': calc.inputConstant('e'); break;
    case 'open-paren': calc.inputParen('open'); break;
    case 'close-paren': calc.inputParen('close'); break;
    default:
      if (value !== undefined) calc.inputDigit(value);
  }
}

document.querySelectorAll('.keypad').forEach(pad => {
  pad.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    handleAction(btn.dataset.action, btn.dataset.value);
  });
});

// ---------- Keyboard ----------
keyboard.bindKeyboard({
  digit: (d) => { feedback(); calc.inputDigit(d); },
  operator: (op) => { feedback(); calc.inputOperator(op); },
  equals: () => { feedback(); calc.equals(); },
  clear: () => { feedback(); calc.clear(); },
  backspace: () => { feedback(); calc.backspace(); },
  percent: () => { feedback(); calc.inputPercent(); },
  paren: (w) => { feedback(); calc.inputParen(w); },
});

// ---------- History Panel ----------
function openPanel(panel) {
  overlay.hidden = false;
  requestAnimationFrame(() => overlay.classList.add('visible'));
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
}

function closePanels() {
  historyPanel.classList.remove('open');
  settingsPanel.classList.remove('open');
  historyPanel.setAttribute('aria-hidden', 'true');
  settingsPanel.setAttribute('aria-hidden', 'true');
  overlay.classList.remove('visible');
  setTimeout(() => { overlay.hidden = true; }, 250);
}

$('#btn-history').addEventListener('click', () => {
  feedback();
  renderHistory();
  openPanel(historyPanel);
});

$('#history-close').addEventListener('click', closePanels);
$('#history-clear').addEventListener('click', () => {
  history.clear();
  renderHistory();
});

function renderHistory() {
  const list = $('#history-list');
  const items = history.getAll();
  if (!items.length) {
    list.innerHTML = '<li class="history-item" style="color:var(--text-tertiary);text-align:center;">No history yet</li>';
    return;
  }
  list.innerHTML = items.map(item => {
    const date = new Date(item.timestamp);
    const timeStr = date.toLocaleString();
    return `<li class="history-item" data-id="${item.id}">
      <div class="history-expr">${escapeHtml(item.expression)}</div>
      <div class="history-res">= ${escapeHtml(item.result)}</div>
      <div class="history-time">${timeStr}</div>
      <div class="history-actions">
        <button data-act="use">Use</button>
        <button data-act="copy">Copy</button>
        <button data-act="del">Delete</button>
      </div>
    </li>`;
  }).join('');

  list.querySelectorAll('.history-item').forEach(li => {
    li.addEventListener('click', (e) => {
      const act = e.target.dataset.act;
      const id = li.dataset.id;
      const item = items.find(i => i.id === id);
      if (!item) return;
      if (act === 'use') {
        calc.loadFromHistory(item.expression, item.result);
        closePanels();
        setMode('basic');
      } else if (act === 'copy') {
        utils.copyToClipboard(item.result);
      } else if (act === 'del') {
        history.remove(id);
        renderHistory();
      }
    });
  });
}

function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ---------- Settings Panel ----------
$('#btn-settings').addEventListener('click', () => {
  feedback();
  // sync UI
  $('#setting-theme').value = settings.load().theme;
  $('#setting-sound').checked = soundEnabled;
  $('#setting-haptic').checked = hapticEnabled;
  $('#setting-precision').value = cfg.precision;
  $('#setting-angle').value = calc.angleMode;
  openPanel(settingsPanel);
});

$('#settings-close').addEventListener('click', closePanels);
overlay.addEventListener('click', closePanels);

$('#setting-theme').addEventListener('change', (e) => {
  settings.save('theme', e.target.value);
});
$('#setting-sound').addEventListener('change', (e) => {
  soundEnabled = e.target.checked;
  settings.save('sound', soundEnabled);
});
$('#setting-haptic').addEventListener('change', (e) => {
  hapticEnabled = e.target.checked;
  settings.save('haptic', hapticEnabled);
});
$('#setting-precision').addEventListener('change', (e) => {
  cfg.precision = e.target.value;
  calc.setPrecision(cfg.precision);
  settings.save('precision', cfg.precision);
});
$('#setting-angle').addEventListener('change', (e) => {
  calc.setAngleMode(e.target.value);
  settings.save('angle', e.target.value);
  calc.update();
});
$('#setting-clear-data').addEventListener('click', () => {
  if (confirm('Clear all stored data (history, memory, settings)?')) {
    settings.clearData();
    location.reload();
  }
});

// ---------- Tools ----------
$$('.tool-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    feedback();
    $$('.tool-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    $$('.tool-panel').forEach(p => p.classList.remove('active'));
    $(`#tool-${tab.dataset.tool}`).classList.add('active');
  });
});

// Percentage
$('#pct-calc').addEventListener('click', () => {
  const p = parseFloat($('#pct-value').value);
  const of = parseFloat($('#pct-of').value);
  if (isNaN(p) || isNaN(of)) { $('#pct-result').textContent = 'Invalid'; return; }
  $('#pct-result').textContent = percentage.percentOf(p, of).toLocaleString(undefined, { maximumFractionDigits: 8 });
});
$('#pct-increase').addEventListener('click', () => {
  const b = parseFloat($('#pct-base').value);
  const p = parseFloat($('#pct-change').value);
  if (isNaN(b) || isNaN(p)) { $('#pct-change-result').textContent = 'Invalid'; return; }
  $('#pct-change-result').textContent = percentage.increaseBy(b, p).toLocaleString(undefined, { maximumFractionDigits: 8 });
});
$('#pct-decrease').addEventListener('click', () => {
  const b = parseFloat($('#pct-base').value);
  const p = parseFloat($('#pct-change').value);
  if (isNaN(b) || isNaN(p)) { $('#pct-change-result').textContent = 'Invalid'; return; }
  $('#pct-change-result').textContent = percentage.decreaseBy(b, p).toLocaleString(undefined, { maximumFractionDigits: 8 });
});

// Unit Converter
function populateUnits() {
  const cat = $('#unit-category').value;
  const units = converter.getUnits(cat);
  const fromSel = $('#unit-from');
  const toSel = $('#unit-to');
  fromSel.innerHTML = '';
  toSel.innerHTML = '';
  Object.entries(units).forEach(([k, label], i) => {
    fromSel.innerHTML += `<option value="${k}">${label}</option>`;
    toSel.innerHTML += `<option value="${k}">${label}</option>`;
  });
  // sensible defaults
  if (fromSel.options.length > 1) toSel.selectedIndex = 1;
  convertUnits();
}

function convertUnits() {
  const cat = $('#unit-category').value;
  const val = parseFloat($('#unit-from-value').value);
  const from = $('#unit-from').value;
  const to = $('#unit-to').value;
  if (isNaN(val)) { $('#unit-to-value').value = ''; return; }
  const result = converter.convert(cat, val, from, to);
  $('#unit-to-value').value = Number.isFinite(result) ? parseFloat(result.toPrecision(10)) : '';
}

$('#unit-category').addEventListener('change', populateUnits);
$('#unit-from-value').addEventListener('input', convertUnits);
$('#unit-from').addEventListener('change', convertUnits);
$('#unit-to').addEventListener('change', convertUnits);
$('#unit-swap').addEventListener('click', () => {
  const fs = $('#unit-from');
  const ts = $('#unit-to');
  const tmp = fs.value;
  fs.value = ts.value;
  ts.value = tmp;
  const fv = $('#unit-from-value').value;
  $('#unit-from-value').value = $('#unit-to-value').value;
  convertUnits();
});
populateUnits();

// Currency
async function loadCurrency(force = false) {
  const status = $('#currency-status');
  status.textContent = 'Loading rates…';
  try {
    const { lastUpdated, fromCache, error } = await currency.fetchRates(force);
    const date = new Date(lastUpdated);
    status.textContent = error
      ? `Using cached rates (update failed)`
      : (fromCache ? 'Rates (cached)' : 'Rates updated');
    $('#curr-updated').textContent = `Last updated: ${date.toLocaleString()}`;
    convertCurrency();
  } catch (e) {
    status.textContent = 'Could not load exchange rates. Check connection.';
    $('#curr-updated').textContent = '';
  }
}

function convertCurrency() {
  const amount = parseFloat($('#curr-from-value').value) || 0;
  const from = $('#curr-from').value;
  const to = $('#curr-to').value;
  const result = currency.convert(amount, from, to);
  $('#curr-to-value').value = result != null ? result.toFixed(4) : '';
}

$('#curr-from-value').addEventListener('input', convertCurrency);
$('#curr-from').addEventListener('change', convertCurrency);
$('#curr-to').addEventListener('change', convertCurrency);
$('#curr-swap').addEventListener('click', () => {
  const fs = $('#curr-from');
  const ts = $('#curr-to');
  const tmp = fs.value;
  fs.value = ts.value;
  ts.value = tmp;
  convertCurrency();
});
$('#curr-refresh').addEventListener('click', () => loadCurrency(true));
loadCurrency();

// Date
$('#date-diff').addEventListener('click', () => {
  const from = $('#date-from').value;
  const to = $('#date-to').value;
  const diff = dateCalc.detailedDiff(from, to);
  if (!diff) { $('#date-diff-result').textContent = 'Invalid dates'; return; }
  $('#date-diff-result').textContent =
    `${diff.totalDays} days (${diff.weeks} weeks)\n${diff.years}y ${diff.months}m ${diff.days}d`;
});
$('#date-add').addEventListener('click', () => {
  const start = $('#date-start').value;
  const days = $('#date-days').value;
  const res = dateCalc.addDays(start, days);
  $('#date-result').textContent = res || 'Invalid';
});
$('#date-sub').addEventListener('click', () => {
  const start = $('#date-start').value;
  const days = $('#date-days').value;
  const res = dateCalc.subtractDays(start, days);
  $('#date-result').textContent = res || 'Invalid';
});

// set default dates
const today = new Date().toISOString().slice(0, 10);
$('#date-from').value = today;
$('#date-to').value = today;
$('#date-start').value = today;

// ---------- Init ----------
calc.update();
setMode('basic');

// long-press result to copy
resultEl.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  utils.copyToClipboard(resultEl.textContent);
  feedback();
});
resultEl.addEventListener('dblclick', () => {
  utils.copyToClipboard(resultEl.textContent);
  feedback();
});
