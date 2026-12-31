// Los 7 temas de color de la app. La clave se persiste en settings.theme.
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { isNativeAndroid } from '../platform.js';

export const THEMES = [
  { key: 'bosque',  label: 'Bosque',  swatch: '#7FC8A0' },
  { key: 'marfil',  label: 'Marfil',  swatch: '#2E5D4B' },
  { key: 'lavanda', label: 'Lavanda', swatch: '#584BA8' },
  { key: 'rosa',    label: 'Rosa',    swatch: '#C4557E' },
  { key: 'azul',    label: 'Azul',    swatch: '#63B3ED' },
  { key: 'negro',   label: 'Negro',   swatch: '#111111' },
  { key: 'navidad', label: 'Navidad', swatch: '#C8323C' }
];

export const THEME_BG = {
  bosque: '#0A1512',
  azul: '#081426',
  marfil: '#F5F2EA',
  lavanda: '#F2F0F8',
  rosa: '#FDF2F5',
  negro: '#000000',
  navidad: '#0B1A13'
};

// Temas de fondo claro: la hora y la batería del teléfono van en oscuro.
const LIGHT_THEMES = ['marfil', 'lavanda', 'rosa'];

export const CONFETTI_PALETTES = {
  bosque: ['#7FC8A0', '#BFE6CE', '#EDF3EF', '#3E8C6A'],
  azul: ['#63B3ED', '#B6DCF7', '#EDF3FA', '#2C6C9E'],
  rosa: ['#C4557E', '#F0A8C4', '#FDF2F5', '#7E3355'],
  marfil: ['#2E5D4B', '#7FB79F', '#C9A34E', '#141A16'],
  lavanda: ['#584BA8', '#A79BE8', '#3F8C74', '#1B1630'],
  negro: ['#F2F2F2', '#BDBDBD', '#7FC8A0', '#6E6E6E'],
  navidad: ['#E5484D', '#2E8B57', '#E9C46A', '#F6F1E7', '#FFFFFF']
};

// Escalas de tamaño de texto. Multiplican la base de 16px de <html>, y como
// toda la tipografía está en rem, escala la interfaz entera de forma uniforme.
export const TEXT_SCALES = [
  { value: 1, label: 'Normal' },
  { value: 1.15, label: 'Grande' },
  { value: 1.3, label: 'Muy grande' },
  { value: 1.45, label: 'Enorme' }
];

export function normalizeTextScale(scale) {
  const n = Number(scale);
  return TEXT_SCALES.some((s) => s.value === n) ? n : 1;
}

export function applyTextScale(scale) {
  const value = normalizeTextScale(scale);
  document.documentElement.style.setProperty('--text-scale', String(value));
  // Para estilos que dependen del tamaño de texto (p. ej. adornos navideños)
  document.documentElement.setAttribute('data-text-scale', String(value));
  return value;
}

const LEGACY = { dark: 'bosque', light: 'marfil' };

// Migra los valores antiguos ('dark' | 'light') y valida la clave.
export function normalizeTheme(theme) {
  if (LEGACY[theme]) return LEGACY[theme];
  return THEMES.some((t) => t.key === theme) ? theme : 'bosque';
}

export function applyTheme(theme) {
  const key = normalizeTheme(theme);
  document.documentElement.setAttribute('data-theme', key);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_BG[key]);
  syncSystemBars(key);
  syncSnow(key);
  return key;
}

// En la app de Android, la hora y los íconos de arriba siguen el modo claro u
// oscuro del teléfono, no el color de RAP: se perdían sobre el fondo.
function syncSystemBars(key) {
  if (!isNativeAndroid) return;
  const style = LIGHT_THEMES.includes(key) ? SystemBarsStyle.Light : SystemBarsStyle.Dark;
  SystemBars.setStyle({ style }).catch(() => {});
}

// Temporada navideña: del 1 de diciembre al 6 de enero (Reyes).
export function isChristmasSeason(date = new Date()) {
  const m = date.getMonth();
  return m === 11 || (m === 0 && date.getDate() <= 6);
}

// Año de la temporada en curso (enero cuenta para la que empezó en diciembre).
export function christmasSeasonYear(date = new Date()) {
  return date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear();
}

// Copos de nieve: solo con el tema Navidad. Una capa fija que no bloquea toques.
export function syncSnow(theme) {
  const existing = document.getElementById('xmas-snow');
  if (theme === 'navidad') {
    if (!existing) {
      const el = document.createElement('div');
      el.id = 'xmas-snow';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
  } else if (existing) {
    existing.remove();
  }
}
