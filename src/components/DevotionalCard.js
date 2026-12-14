// DevotionalCard Component — "R" (Relación con Dios)
import { notificationService } from '../services/notificationService.js';
import { icons } from './icons.js';
import { esc } from './escape.js';
import { splitPassage } from '../services/bibleService.js';

// Compañeros navideños junto al botón de escuchar (solo se ven con el tema
// Navidad). Un muñeco de nieve los días nones y un reno los pares (según el día que se está viendo).
const SNOWMAN = `
<svg viewBox="0 0 64 72" width="56" height="63" focusable="false">
  <path d="M10 32 L-1 26 M54 32 L65 26" stroke="#8B5E3C" stroke-width="2.5" stroke-linecap="round" fill="none"/>
  <circle cx="32" cy="55" r="16" fill="#F6F9FC" stroke="#B9C7D6" stroke-width="1.5"/>
  <circle cx="32" cy="32" r="12" fill="#F6F9FC" stroke="#B9C7D6" stroke-width="1.5"/>
  <rect x="20" y="14" width="24" height="4.5" rx="2.2" fill="#2E8B57" stroke="#1B5C39" stroke-width="1"/>
  <rect x="25" y="2" width="14" height="14" rx="2.5" fill="#2E8B57" stroke="#1B5C39" stroke-width="1"/>
  <rect x="25" y="10.5" width="14" height="3.5" fill="#E9C46A"/>
  <circle cx="28" cy="29" r="1.7" fill="#23302A"/><circle cx="36" cy="29" r="1.7" fill="#23302A"/>
  <path d="M32 33 L42 35.5 L32 37 Z" fill="#F08A3C"/>
  <path d="M21 42 Q32 48 43 42 L43 47 Q32 53 21 47 Z" fill="#E5484D"/>
  <path d="M38 46 L41 58 L35 57 Z" fill="#E5484D"/>
  <circle cx="32" cy="54" r="1.6" fill="#23302A"/><circle cx="32" cy="61" r="1.6" fill="#23302A"/>
</svg>`;

const REINDEER = `
<svg viewBox="0 0 72 72" width="54" height="54" focusable="false">
  <g stroke="#C9A06B" stroke-width="3" stroke-linecap="round" fill="none">
    <path d="M24 22 L18 8 M18 8 L11 11 M20 14 L12 18"/>
    <path d="M48 22 L54 8 M54 8 L61 11 M52 14 L60 18"/>
  </g>
  <ellipse cx="21" cy="30" rx="6" ry="4" fill="#A9743F" transform="rotate(-25 21 30)"/>
  <ellipse cx="51" cy="30" rx="6" ry="4" fill="#A9743F" transform="rotate(25 51 30)"/>
  <ellipse cx="36" cy="40" rx="17" ry="20" fill="#B9824A"/>
  <ellipse cx="36" cy="50" rx="10" ry="8" fill="#E4C79B"/>
  <circle cx="29" cy="36" r="2.4" fill="#23302A"/><circle cx="43" cy="36" r="2.4" fill="#23302A"/>
  <circle cx="30" cy="35.2" r=".8" fill="#fff"/><circle cx="44" cy="35.2" r=".8" fill="#fff"/>
  <circle cx="36" cy="48" r="5" fill="#E5484D"/>
  <circle cx="34.4" cy="46.4" r="1.4" fill="#fff" opacity=".6"/>
  <path d="M33 56 Q36 58.5 39 56" stroke="#23302A" stroke-width="1.6" fill="none" stroke-linecap="round"/>
</svg>`;

export function renderDevotionalCard(container, devotional, { onOpenPassage, date = new Date() } = {}) {
  if (!devotional) {
    container.innerHTML = `
      <div class="rap-card text-center">
        <p class="section-subtitle">Cargando devocional del día…</p>
      </div>
    `;
    return;
  }

  // Textos del botón de audio según el estado de la lectura
  const AUDIO = {
    idle: { icon: icons.speaker, label: 'Escuchar devocional' },
    playing: { icon: icons.pause, label: 'Pausar' },
    paused: { icon: icons.play, label: 'Continuar' }
  };
  const audioState = notificationService.playbackState(devotional);
  // Una cita por botón: los días con dos o tres citas abren cada una
  const passages = splitPassage(devotional.passage);

  container.innerHTML = `
    <div class="devotional-card">
      <div class="devotional-head">
        <div class="devotional-theme">${esc(devotional.theme)}</div>
        <h2 class="devotional-title">${esc(devotional.title)}</h2>
        <div class="audio-controls">
          <button id="btn-audio-listen" class="audio-btn ${audioState === 'playing' ? 'active' : ''}">
            <span class="audio-icon">${AUDIO[audioState].icon}</span>
            <span id="audio-text">${AUDIO[audioState].label}</span>
          </button>
          <button id="btn-audio-stop" class="audio-stop" ${audioState === 'idle' ? 'hidden' : ''} title="Detener y volver al inicio">
            ${icons.stop}<span>Detener</span>
          </button>
          <span class="xmas-buddy" aria-hidden="true">${date.getDate() % 2 ? SNOWMAN : REINDEER}</span>
        </div>
        ${devotional.pending ? '<span class="pending-tag">Devocional en espera</span>' : ''}
      </div>

      <div class="devotional-body">
        <blockquote class="verse-box">
          <p class="verse-text">“${esc(devotional.verse)}”</p>
          <span class="verse-passage">${esc(devotional.passage)}</span>
          ${onOpenPassage && passages.length === 1 ? `
          <button class="verse-open-bible" data-target="${esc(passages[0].target)}">
            ${icons.bible}<span>Leer el capítulo completo</span>
          </button>` : ''}
          ${onOpenPassage && passages.length > 1 ? `
          <div class="verse-open-list">
            <span class="verse-open-label">Leer en la Biblia</span>
            ${passages.map((p) => `
            <button class="verse-open-bible" data-target="${esc(p.target)}" aria-label="Abrir ${esc(p.label)} en la Biblia">
              ${icons.bible}<span>${esc(p.label)}</span>
            </button>`).join('')}
          </div>` : ''}
        </blockquote>

        ${devotional.pending ? `
        <div class="pending-box">
          <p class="pending-text">
            La enseñanza completa de ${esc(devotional.monthName)} se publicará al inicio del mes.
            Mientras tanto puedes meditar en el pasaje de hoy y orar con él.
          </p>
        </div>` : ''}

        ${devotional.reflection ? `
        <div class="reflection-box">
          <span class="section-label">Reflexión</span>
          <p class="reflection-body">${esc(devotional.reflection)}</p>
        </div>` : ''}

        ${devotional.declaration ? `
        <div class="declaration-box">
          <span class="section-label">${icons.star} Declaro hoy</span>
          <p class="declaration-text">${esc(devotional.declaration)}</p>
        </div>` : ''}

        ${devotional.prayerPrompt ? `
        <div class="write-box">
          <span class="section-label">${icons.pen} Para escribir</span>
          <p class="write-text">${esc(devotional.prayerPrompt)}</p>
        </div>` : ''}

        ${devotional.prayer ? `
        <div class="prayer-box">
          <span class="section-label">Oración</span>
          <p class="prayer-text">“${esc(devotional.prayer)}”</p>
        </div>` : ''}

        ${devotional.closingDeclaration ? `
        <div class="closing-box">
          <span class="section-label">${icons.star} Declaración final</span>
          <p class="closing-text">“${esc(devotional.closingDeclaration)}”</p>
          ${devotional.closingPassage ? `<span class="closing-passage">${esc(devotional.closingPassage)}</span>` : ''}
        </div>` : ''}

        <div class="card-footer-actions">
          <button id="btn-share-devotional" class="action-pill-btn">
            ${icons.share}
            <span>Compartir devocional</span>
          </button>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('.verse-open-bible').forEach((btn) => {
    btn.addEventListener('click', () => {
      notificationService.stopSpeaking();
      onOpenPassage(btn.dataset.target);
    });
  });

  // Audio: escuchar → pausar → continuar donde se quedó; ■ detiene
  const audioBtn = container.querySelector('#btn-audio-listen');
  const stopBtn = container.querySelector('#btn-audio-stop');

  // Se buscan los botones cada vez: si la tarjeta se volvió a pintar
  // mientras leía, al terminar se actualiza la tarjeta nueva.
  const paintAudio = () => {
    const audioBtn = container.querySelector('#btn-audio-listen');
    const stopBtn = container.querySelector('#btn-audio-stop');
    if (!audioBtn || !stopBtn) return;
    const state = notificationService.playbackState(devotional);
    audioBtn.classList.toggle('active', state === 'playing');
    audioBtn.querySelector('.audio-icon').innerHTML = AUDIO[state].icon;
    audioBtn.querySelector('#audio-text').textContent = AUDIO[state].label;
    stopBtn.hidden = state === 'idle';
  };

  audioBtn?.addEventListener('click', () => {
    const state = notificationService.playbackState(devotional);
    if (state === 'playing') notificationService.pauseSpeaking();
    else if (state === 'paused') notificationService.resumeSpeaking(paintAudio);
    else notificationService.speakDevotional(devotional, paintAudio);
    paintAudio();
  });

  stopBtn?.addEventListener('click', () => {
    notificationService.stopSpeaking();
    paintAudio();
  });

  // Share Devotional Handler
  const shareBtn = container.querySelector('#btn-share-devotional');
  shareBtn?.addEventListener('click', async () => {
    const textToShare = [
      devotional.title,
      `“${devotional.verse}” (${devotional.passage})`,
      devotional.reflection,
      devotional.declaration ? `Declaro hoy: ${devotional.declaration}` : null,
      devotional.prayerPrompt ? `Para escribir: ${devotional.prayerPrompt}` : null,
      devotional.prayer ? `Oración: “${devotional.prayer}”` : null,
      devotional.closingDeclaration ? `Declaración final: “${devotional.closingDeclaration}” (${devotional.closingPassage})` : null,
      '“Nunca estás demasiado ocupado para no orar.”'
    ].filter(Boolean).join('\n\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Devocional RAP — ${devotional.title}`,
          text: textToShare,
          url: window.location.href
        });
      } catch (err) {
        console.log('Share dismissed');
      }
    } else {
      navigator.clipboard.writeText(textToShare);
      alert('Devocional copiado al portapapeles para compartir.');
    }
  });
}
