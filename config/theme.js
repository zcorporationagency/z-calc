'use strict';
const terminal = require('./terminal-theme');
const THEMES = Object.freeze({ neon: { primary: '#00e5ff', secondary: '#ff4fd8' }, mono: { primary: '#ffffff', secondary: '#aaaaaa' }, matrix: { primary: '#00ff66', secondary: '#00aa44' }, sunset: { primary: '#ff9a5c', secondary: '#ff4f87' }, halloween: { primary: '#ff8a00', secondary: '#9b4dff' }, christmas: { primary: '#a9d4f5', secondary: '#f4faff' } });
module.exports = { THEMES, get(name) { return THEMES[name === 'helloween' ? 'halloween' : name] || THEMES.neon; }, createUI: terminal.createUI, detectColorLevel: terminal.detectColorLevel, detectUnicode: terminal.detectUnicode, mix: terminal.mix };
