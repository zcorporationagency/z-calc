'use strict';

const { MENU_ITEMS } = require('./pages');
const seasonal = require('../../config/seasonal');
const { createUI, detectColorLevel } = require('../../config/terminal-theme');

const ANSI = Object.freeze({
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m', cyan: '\x1b[36m', magenta: '\x1b[35m',
  green: '\x1b[32m', yellow: '\x1b[33m', red: '\x1b[31m', white: '\x1b[37m', blue: '\x1b[34m',
  bg: '\x1b[44m', inverse: '\x1b[7m',
});

function paint(value, tone, enabled = true) {
  if (!enabled) return String(value);
  const code = ANSI[tone] || '';
  return code ? `${code}${value}${ANSI.reset}` : String(value);
}

function cleanText(value) {
  return String(value ?? '')
    // Never let database/audit/module text inject terminal control sequences.
    .replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\x1B\][^\x07]*(?:\x07|\x1B\\)/g, '')
    .replace(/\x1B[@-_]/g, '')
    .replace(/[\u0000-\u001F\u007F-\u009F]+/g, ' ')
    .replace(/\s{2,}/g, ' ').trim();
}

function wrapText(value, width) {
  const text = cleanText(value);
  if (!text) return [''];
  const limit = Math.max(1, Math.floor(Number(width) || 1));
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (let word of words) {
    if (line && `${line} ${word}`.length > limit) {
      lines.push(line);
      line = '';
    }
    // Preserve long unbroken tokens (hashes, IDs and module names) instead
    // of silently truncating their suffix on narrow terminal panels.
    while (word.length > limit) {
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, limit));
      word = word.slice(limit);
    }
    if (!word) continue;
    if (!line) line = word;
    else if (`${line} ${word}`.length <= limit) line += ` ${word}`;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

function pad(value, width) {
  const text = cleanText(value);
  return text.length > width ? `${text.slice(0, Math.max(0, width - 1))}…` : text.padEnd(width);
}

function borderLine(width, left, fill, right) {
  return left + fill.repeat(Math.max(0, width - 2)) + right;
}

const ansiColor = (hex) => createUI({ level: detectColorLevel() || 3 }).fg(hex);

/** Tema musiman: garis berwarna, sudut atas/bawah, dan karakter di tepi atas. */
function seasonDecor(rows, season, { width, decorate, color, unicode }) {
  const tint = (hex, text) => (color ? ansiColor(hex) + text + ANSI.reset : text);
  const edge = season.edge(unicode);
  const plain = (row) => row.replace(/\x1b\[[0-9;]*m/g, '');
  const bar = (fill) => tint(season.line, fill.repeat(Math.max(0, width - 6)));
  const capped = () => tint(season.corner, edge.left) + bar('-') + tint(season.corner, edge.right);
  const out = rows.map((row, index) => {
    if (index === 0 || (index === rows.length - 1 && /^\+-+\+$/.test(plain(row)))) return capped();
    return color ? row.split(ANSI.cyan).join(ansiColor(season.line)) : row;
  });
  if (!decorate) return out;
  const man = season.figure(unicode).map((parts) => parts.map(([hex, text]) => tint(hex, text)).join(''));
  const at = width - 7 - 7;
  let sky = '';
  while (sky.length < at - 4) sky += season.sky[sky.length % season.period] || ' ';
  sky = sky.slice(0, at);
  out[0] = tint(season.corner, edge.left) + tint(season.line, '-'.repeat(at - 3)) + man[2] + tint(season.line, '-'.repeat(width - at - 10)) + tint(season.corner, edge.right);
  const crown = season.crown ? tint(season.corner, season.crown) : man[0];
  return [tint(season.corner, sky.padEnd(at)) + crown, ' '.repeat(at) + man[1], ...out];
}

function renderDashboardScreen({ width = 100, height = 30, activeId = 'overview', selectedIndex = 0, contentIndex = 0, focus = 'menu', model, color = true, theme = 'neon', unicode = true }) {
  const actualWidth = Math.max(20, Math.min(140, Math.floor(width || 80)));
  const rows = [];
  const add = (line = '') => rows.push(line);
  const season = seasonal.get(theme === 'helloween' ? 'halloween' : theme);
  const decorate = Boolean(season) && actualWidth >= seasonal.MIN_DECOR_WIDTH;
  if (decorate) height -= 3;
  const inner = actualWidth - 2;
  const compact = actualWidth < 76;
  const sidebarWidth = compact ? 0 : 23;
  const panelWidth = compact ? inner : inner - sidebarWidth - 1;

  add(paint(borderLine(actualWidth, '+', '-', '+'), 'cyan', color));
  add(`| ${pad(season ? season.title : 'Z-CALC // UNDERSTANDING AND EXPERIENCE UPDATE', inner - 2)} |`);
  add(`| ${pad(`V${require('../../package.json').version}  ·  CONTROL CENTER  ·  OPERATOR SESSION`, inner - 2)} |`);
  add(paint(borderLine(actualWidth, '+', '=', '+'), 'cyan', color));

  if (compact) {
    const nav = MENU_ITEMS.map((item, index) => `${index === selectedIndex && focus === 'menu' ? '>' : item.id === activeId ? '*' : ' '}${index + 1}:${item.label}`).join('  ');
    for (const line of wrapText(nav, inner - 2)) add(`| ${pad(line, inner - 2)} |`);
    add(paint(borderLine(actualWidth, '+', '-', '+'), 'cyan', color));
  } else {
    const left = [' NAVIGATION', ...MENU_ITEMS.map((item, index) => `${index === selectedIndex && focus === 'menu' ? '>' : item.id === activeId ? '*' : ' '} ${item.shortcut}. ${item.label}`)];
    const right = [
      ` ${model.title || 'DASHBOARD'}`,
      ` ${model.subtitle || ''}`,
      ' ' + '-'.repeat(Math.max(1, panelWidth - 4)),
    ];
    const contentRows = [];
    let selectableIndex = 0;
    const selectableCount = (model.rows || []).filter((item) => item && (item.selectable === true || item.module)).length;
    const textWidth = Math.max(8, panelWidth - 4);
    (model.rows || []).forEach((item, sourceIndex) => {
      if (item.section) contentRows.push({ text: item.section, tone: 'magenta', sourceIndex });
      else {
        const isSelectable = Boolean(item.selectable === true || item.module);
        const isSelected = isSelectable && selectableIndex === contentIndex;
        const text = `${isSelected && focus === 'content' ? '>' : ' '} ${item.text || ''}`;
        for (const line of wrapText(`${' '.repeat(item.indent || 0)}${text}`, textWidth)) {
          contentRows.push({ text: line, tone: item.tone, selected: isSelected, sourceIndex });
        }
        if (isSelectable) selectableIndex++;
      }
    });
    const available = Math.max(1, height - 12);
    const visibleCount = Math.max(1, available - 2);
    const selectedRow = contentRows.findIndex((item) => item.selected);
    let start = selectedRow >= visibleCount ? selectedRow - visibleCount + 1 : 0;
    if (focus === 'content' && selectableCount === 0) {
      const requestedRow = contentRows.findIndex((item) => item.sourceIndex >= contentIndex);
      start = Math.min(Math.max(0, requestedRow), Math.max(0, contentRows.length - visibleCount));
    }
    const visible = contentRows.slice(start, start + visibleCount);
    for (const item of visible) right.push({ text: item.text, tone: item.tone });
    const contentHeight = Math.max(left.length, right.length, 8);
    for (let index = 0; index < contentHeight; index++) {
      const leftValue = left[index] || '';
      const rightValue = right[index];
      const leftText = pad(leftValue, sidebarWidth - 2);
      const rightText = pad(typeof rightValue === 'string' ? rightValue : rightValue && rightValue.text || '', panelWidth - 2);
      const leftTone = index === 0 ? 'cyan' : (MENU_ITEMS[index - 1] && MENU_ITEMS[index - 1].id === activeId ? 'green' : null);
      const renderedLeft = leftTone ? paint(leftText, leftTone, color) : leftText;
      const renderedRight = rightValue && rightValue.tone ? paint(rightText, rightValue.tone, color) : rightText;
      add(`| ${renderedLeft} | ${renderedRight} |`);
    }
    add(paint(borderLine(actualWidth, '+', '-', '+'), 'cyan', color));
  }

  if (compact) {
    const nav = MENU_ITEMS.map((item, index) => `${index === selectedIndex && focus === 'menu' ? '>' : item.id === activeId ? '*' : ' '}${index + 1}:${item.label}`).join('  ');
    const navLines = wrapText(nav, inner - 2);
    add(`| ${pad(model.title || 'DASHBOARD', inner - 2)} |`);
    add(`| ${pad(model.subtitle || '', inner - 2)} |`);
    add(paint(borderLine(actualWidth, '+', '-', '+'), 'cyan', color));
    const contentHeight = Math.max(1, height - 11 - navLines.length);
    let selectableIndex = 0;
    const selectableCount = (model.rows || []).filter((item) => item && (item.selectable === true || item.module)).length;
    const allContentRows = (model.rows || []).flatMap((item, sourceIndex) => {
      const isSelectable = Boolean(item.selectable === true || item.module);
      const selected = isSelectable && selectableIndex === contentIndex && focus === 'content';
      const text = item.section ? `-- ${item.section} --` : `${selected ? '>' : ' '}${' '.repeat(item.indent || 0)}${item.text || ''}`;
      if (isSelectable) selectableIndex++;
      return wrapText(text, inner - 4).map((line) => ({ text: line, tone: item.tone || (item.section ? 'magenta' : null), selected, sourceIndex }));
    });
    const selectedRow = allContentRows.findIndex((item) => item.selected);
    let start = selectedRow >= contentHeight ? selectedRow - contentHeight + 1 : 0;
    if (focus === 'content' && selectableCount === 0) {
      const requestedRow = allContentRows.findIndex((item) => item.sourceIndex >= contentIndex);
      start = Math.min(Math.max(0, requestedRow), Math.max(0, allContentRows.length - contentHeight));
    }
    const contentRows = allContentRows.slice(start, start + contentHeight);
    for (const item of contentRows) {
      const text = pad(item.text, inner - 2);
      add(`| ${item.tone ? paint(text, item.tone, color) : text} |`);
    }
    while (contentRows.length < contentHeight) { add(`| ${' '.repeat(inner - 2)} |`); contentRows.push(null); }
    add(paint(borderLine(actualWidth, '+', '-', '+'), 'cyan', color));
  }

  const hasSelectableRows = (model.rows || []).some((item) => item && (item.selectable === true || item.module));
  const hasToggleRows = (model.rows || []).some((item) => item && item.control && item.control.type === 'toggle');
  const toggleHint = hasToggleRows ? '  Space Toggle' : '';
  const movementHint = focus === 'content' && !hasSelectableRows ? '↑/↓ Scroll' : '↑/↓ Navigate';
  const footer = `${movementHint}  Enter Confirm  Tab Focus${toggleHint}  1-9 Select  R Refresh  Esc Nav  Q Exit`;
  const status = focus === 'menu' ? 'FOCUS: NAVIGATION' : 'FOCUS: CONTENT';
  add(`| ${pad(`${status}  ·  ${footer}`, inner - 2)} |`);
  add(paint(borderLine(actualWidth, '+', '-', '+'), 'cyan', color));
  const maxRows = Math.max(8, Math.floor(height || 24));
  if (!season) return rows.slice(0, maxRows).join('\n');
  return seasonDecor(rows.slice(0, maxRows), season, { width: actualWidth, decorate, color, unicode }).join('\n');
}


module.exports = { renderDashboardScreen, wrapText, cleanText };
