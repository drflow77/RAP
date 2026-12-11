// WelcomeMemoryModal Component — Portada: eslogan + versículo del mes a memorizar
import { MONTHLY_MEMORY_VERSES, getMemorizedMap, getMemoryVerseForDate, countMemorized, isMonthMemorized } from './MonthlyMemoryVerse.js';
import { esc } from './escape.js';
import { isNative } from '../platform.js';

// El ícono de RAP (public/brand/logo-rap.svg) dibujado aquí mismo para poder
// animarlo con CSS al abrir la app nativa: el aro se traza y la llama se
// enciende y parpadea suave (.welcome-logo-svg en style.css). Sin animación
// se ve idéntico al ícono.
const RAP_LOGO_SVG = `
  <svg class="welcome-logo-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="RAP">
    <defs>
      <radialGradient id="wl-fondo" cx="50%" cy="40%" r="75%">
        <stop offset="0" stop-color="#16345E"/><stop offset="1" stop-color="#050F22"/>
      </radialGradient>
      <linearGradient id="wl-aro" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#5EE3F5"/><stop offset="1" stop-color="#1E9FE0"/>
      </linearGradient>
      <linearGradient id="wl-fuego" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#FFD35C"/><stop offset="0.45" stop-color="#FF9A1F"/><stop offset="1" stop-color="#F0531C"/>
      </linearGradient>
      <radialGradient id="wl-brillo" cx="50%" cy="58%" r="30%">
        <stop offset="0" stop-color="#FF9A1F" stop-opacity="0.35"/><stop offset="1" stop-color="#FF9A1F" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="512" height="512" fill="url(#wl-fondo)"/>
    <circle class="logo-glow" cx="256" cy="270" r="150" fill="url(#wl-brillo)"/>
    <path class="logo-ring" pathLength="1" d="M256 78.8 A177.2 177.2 0 1 1 130.7 130.7"
          fill="none" stroke="url(#wl-aro)" stroke-width="32" stroke-linecap="round"/>
    <g transform="translate(256 265.8) scale(21.66) translate(-5.5 -6)">
      <path class="logo-flame" d="M5.5 1C6 3.5 9 4 9 7.2A3.6 3.6 0 0 1 5.5 11 3.6 3.6 0 0 1 2 7.2C2 5 3.4 4.4 3.9 3.2c.3 1.2 1.3 1.4 1.6 2.4.5-1.2 0-3.1 0-4.6Z" fill="url(#wl-fuego)"/>
    </g>
  </svg>`;

// Logo de la Fundación para la versión web, con la misma animación: el círculo
// se traza y las letras aparecen. El círculo es el de logo-faa.png dibujado
// como línea; las letras van aparte (logo-faa-texto.png) como máscara, para
// tomar el color de cada tema. Sin animación se ve igual que logo-faa.png.
const faaLogo = (textUrl) => `
  <div class="welcome-logo" role="img" aria-label="Fundación Amigos Axapusco">
    <svg viewBox="0 0 403 397" aria-hidden="true">
      <path class="logo-ring" pathLength="1" d="M27.2 130.4 A191.9 194.2 0 1 1 22.3 251.6"
            fill="none" stroke="currentColor" stroke-width="7.4"/>
    </svg>
    <div class="faa-text" style="-webkit-mask-image:url('${textUrl}');mask-image:url('${textUrl}')"></div>
  </div>`;

export function renderWelcomeMemoryModal(container, { currentDate, onClose }) {
  const currentMonth = currentDate.getMonth() + 1;
  const item = getMemoryVerseForDate(currentDate);

  const memorizedMap = getMemorizedMap();
  const memorizedCount = countMemorized(memorizedMap);

  const dots = MONTHLY_MEMORY_VERSES.map((m) => {
    if (isMonthMemorized(memorizedMap, m.month)) return 'done';
    if (m.month === currentMonth) return 'current';
    return '';
  });

  // Ruta estable (no lleva hash), así el service worker puede precachearla.
  const logoTextUrl = `${import.meta.env.BASE_URL}brand/logo-faa-texto.png`;

  container.innerHTML = `
    <div class="welcome-overlay" id="welcome-overlay">
      <div class="welcome-inner">
        <div class="welcome-brand">
          ${isNative
            ? RAP_LOGO_SVG
            : faaLogo(logoTextUrl)}
        </div>

        <div>
          <div class="welcome-eyebrow">Relación · Amor · Petición</div>
          <h1 class="welcome-headline">Nunca estás demasiado ocupado para no orar</h1>
        </div>

        <div class="welcome-card">
          <div class="welcome-card-head">
            <span class="eyebrow">Versículo de ${esc(item.monthName)}</span>
            <span class="welcome-card-index">${currentMonth} de 12</span>
          </div>

          <p class="welcome-verse">“${esc(item.verse)}”</p>

          <div class="welcome-card-foot">
            <span class="welcome-card-passage">${esc(item.passage)}</span>
            <span class="welcome-card-progress">${memorizedCount} ${memorizedCount === 1 ? 'versículo memorizado' : 'versículos memorizados'} este año</span>
          </div>

          <div class="year-dots">
            ${dots.map((state) => `<div class="year-dot ${state}"></div>`).join('')}
          </div>
        </div>

        <button id="btn-enter-rap" class="cta-btn">Comenzar mi oración de hoy</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-enter-rap')?.addEventListener('click', () => {
    sessionStorage.setItem('rap_welcome_seen', 'true');
    container.innerHTML = '';
    if (onClose) onClose();
  });
}
