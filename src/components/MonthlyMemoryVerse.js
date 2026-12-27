// MonthlyMemoryVerse Component — 12 citas bíblicas para memorizar al año (una por mes)
import { esc } from './escape.js';
import { icons } from './icons.js';
import { notificationService } from '../services/notificationService.js';

export const MONTHLY_MEMORY_VERSES = [
  {
    month: 1,
    monthName: "Enero",
    theme: "Finanzas bajo el orden de Dios",
    verses: [
      {
        passage: "Proverbios 3:9-10",
        verse: "Honra al Señor de tu sustancia, y de las primicias de todos tus frutos; y serán llenas tus trojes con abundancia."
      },
      {
        fromDay: 15,
        passage: "Lucas 16:10",
        verse: "El que es fiel en lo muy poco, también en lo más es fiel."
      }
    ]
  },
  {
    month: 2,
    monthName: "Febrero",
    theme: "El Amor",
    passage: "1 Corintios 13:13",
    verse: "Y ahora permanecen la fe, la esperanza, y la caridad, estas tres: empero la mayor de ellas es la caridad."
  },
  {
    month: 3,
    monthName: "Marzo",
    theme: "Fuerzas Nuevas",
    passage: "Isaías 40:31",
    verse: "Mas los que esperan al Señor tendrán nuevas fuerzas; levantarán las alas como águilas; correrán, y no se cansarán; caminarán, y no se fatigarán."
  },
  {
    month: 4,
    monthName: "Abril",
    theme: "Nueva Criatura",
    passage: "2 Corintios 5:17",
    verse: "De modo que si alguno está en Cristo, nueva criatura es: las cosas viejas pasaron; he aquí todas son hechas nuevas."
  },
  {
    month: 5,
    monthName: "Mayo",
    theme: "Confianza en Dios",
    passage: "Proverbios 3:5-6",
    verse: "Fíate del Señor de todo tu corazón, y no estribes en tu prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas."
  },
  {
    month: 6,
    monthName: "Junio",
    theme: "Paz en la Oración",
    passage: "Filipenses 4:6-7",
    verse: "Por nada estéis afanosos; sino sean notorias vuestras peticiones delante de Dios en toda oración y ruego, con hacimiento de gracias. Y la paz de Dios, que sobrepuja todo entendimiento, guardará vuestros corazones y vuestros entendimientos en Cristo Jesús."
  },
  {
    month: 7,
    monthName: "Julio",
    theme: "Valentía y Esfuerzo",
    passage: "Josué 1:9",
    verse: "Mira que te mando que te esfuerces y seas valiente: no temas ni desmayes, porque el Señor tu Dios será contigo en donde quiera que fueres."
  },
  {
    month: 8,
    monthName: "Agosto",
    theme: "Propósito Eterno",
    passage: "Romanos 8:28",
    verse: "Y sabemos que a los que a Dios aman, todas las cosas les ayudan a bien, es a saber, a los que conforme al propósito son llamados."
  },
  {
    month: 9,
    monthName: "Septiembre",
    theme: "Humildad en la Prueba",
    passage: "Génesis 50:20",
    verse: "Vosotros pensasteis mal sobre mí, mas Dios lo encaminó a bien, para hacer lo que vemos hoy, para mantener en vida a mucho pueblo."
  },
  {
    month: 10,
    monthName: "Octubre",
    theme: "Luz en medio de las tinieblas",
    passage: "Juan 8:12",
    verse: "Y hablóles Jesús otra vez, diciendo: Yo soy la luz del mundo: el que me sigue, no andará en tinieblas, mas tendrá la lumbre de la vida."
  },
  {
    month: 11,
    monthName: "Noviembre",
    theme: "La vida de David",
    passage: "Proverbios 4:23",
    verse: "Sobre toda cosa guardada guarda tu corazón; porque de él mana la vida."
  },
  {
    month: 12,
    monthName: "Diciembre",
    theme: "Conociendo a Jesús",
    verses: [
      {
        passage: "Juan 1:1",
        verse: "En el principio era el Verbo, y el Verbo era con Dios, y el Verbo era Dios."
      },
      {
        fromDay: 15,
        passage: "Lucas 2:14",
        verse: "Gloria en las alturas a Dios, y en la tierra paz, buena voluntad para con los hombres."
      }
    ]
  }
];

export function getMemorizedMap() {
  try {
    return JSON.parse(localStorage.getItem('rap_memorized_months_v1') || '{}');
  } catch (e) {
    return {};
  }
}

function getMonthEntry(month) {
  return MONTHLY_MEMORY_VERSES.find((m) => m.month === month) || MONTHLY_MEMORY_VERSES[0];
}

// Un mes puede tener uno o dos versículos; el segundo empieza en `fromDay`.
// El primero se guarda como memorizado con la clave del mes («12») para no
// perder lo que ya marcaron; el segundo, como «12.2».
export function getMemoryVersesForMonth(month) {
  const entry = getMonthEntry(month);
  const list = entry.verses || [{ passage: entry.passage, verse: entry.verse }];
  return list.map((v, i) => ({
    ...v,
    month: entry.month,
    monthName: entry.monthName,
    fromDay: v.fromDay || 1,
    number: i + 1,
    key: i === 0 ? String(entry.month) : `${entry.month}.${i + 1}`
  }));
}

export function getMemoryVerseForDate(date) {
  const list = getMemoryVersesForMonth(date.getMonth() + 1);
  return list.filter((v) => v.fromDay <= date.getDate()).pop() || list[0];
}

export function countMemorized(memorizedMap) {
  return MONTHLY_MEMORY_VERSES
    .flatMap((m) => getMemoryVersesForMonth(m.month))
    .filter((v) => memorizedMap[v.key]).length;
}

export function isMonthMemorized(memorizedMap, month) {
  return getMemoryVersesForMonth(month).every((v) => memorizedMap[v.key]);
}

// Modo práctica: oculta 1 de cada 3 palabras de más de 3 letras.
function toPracticeText(text) {
  return text
    .split(' ')
    .map((w, i) => (i % 3 === 1 && w.length > 3
      ? `<span class="blank">${'_'.repeat(Math.min(w.length, 7))}</span>`
      : esc(w)))
    .join(' ');
}

// Escuchar la cita: una vez, o tres seguidas para aprenderla de oído (hay
// quien ya no ve bien la letra y prefiere memorizar escuchando).
const audioKey = (item, times) => `memory:${item.key}:${times}`;

function speechText(item, times) {
  const once = `${item.verse} ${item.passage}.`;
  if (times === 1) return once;
  return [once, 'Otra vez.', once, 'Una vez más.', once].join(' ');
}

function memoryAudioState(item) {
  for (const times of [1, 3]) {
    if (notificationService.playbackState(audioKey(item, times)) !== 'idle') return times;
  }
  return 0;
}

function memoryAudioControls(item) {
  if (memoryAudioState(item)) {
    return `
      <button class="audio-stop" data-memory-audio="stop" title="Detener">
        ${icons.stop}<span>Detener</span>
      </button>
    `;
  }
  return `
    <button class="audio-btn" data-memory-audio="1">
      <span class="audio-icon">${icons.speaker}</span>
      <span>Escuchar</span>
    </button>
    <button class="audio-btn outline" data-memory-audio="3">
      <span class="audio-icon">${icons.repeat}</span>
      <span>Repetir 3 veces</span>
    </button>
  `;
}

// Cada versículo de la tarjeta tiene sus botones de audio; se redibujan
// todos porque empezar uno corta al otro.
function bindMemoryAudio(container, verses) {
  const paint = () => {
    container.querySelectorAll('.memory-audio[data-memory-key]').forEach((box) => {
      const item = verses.find((v) => v.key === box.dataset.memoryKey);
      if (item) box.innerHTML = memoryAudioControls(item);
    });
    bindMemoryAudio(container, verses);
  };
  container.querySelectorAll('.memory-audio[data-memory-key]').forEach((box) => {
    const item = verses.find((v) => v.key === box.dataset.memoryKey);
    box.querySelectorAll('[data-memory-audio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-memory-audio');
        if (action === 'stop') notificationService.stopSpeaking();
        else {
          const times = Number(action);
          notificationService.speakText(audioKey(item, times), speechText(item, times), paint);
        }
        paint();
      });
    });
  });
}

function memorizedBadge(item, memorizedMap) {
  const done = !!memorizedMap[item.key];
  return `
    <button class="memory-status-badge ${done ? 'memorized' : ''}" data-memorized-key="${esc(item.key)}">
      ${done ? '✓ Memorizada' : 'Por memorizar'}
    </button>
  `;
}

function extraVerse(item, label, memorizedMap) {
  return `
    <div class="memory-extra">
      <div class="memory-verse-header">
        <span class="memory-extra-label">${label}</span>
        ${memorizedBadge(item, memorizedMap)}
      </div>
      <p class="memory-extra-quote">“${esc(item.verse)}”</p>
      <span class="memory-verse-passage">${esc(item.passage)}</span>
      <div class="audio-controls memory-audio" data-memory-key="${esc(item.key)}">${memoryAudioControls(item)}</div>
    </div>
  `;
}

export function renderMonthlyMemoryVerse(container, { currentDate, onMemorizedToggle }) {
  const verses = getMemoryVersesForMonth(currentDate.getMonth() + 1);
  const item = getMemoryVerseForDate(currentDate);
  const review = verses.slice(0, item.number - 1);
  const next = verses[item.number];

  const memorizedMap = getMemorizedMap();
  const isPracticing = container.dataset.practiceMode === 'true';
  const showNext = container.dataset.showNext === 'true';
  const rerender = () => renderMonthlyMemoryVerse(container, { currentDate, onMemorizedToggle });

  container.innerHTML = `
    <div class="memory-verse-card">
      <div class="memory-verse-header">
        <span class="memory-tag">Cita del mes · ${esc(item.monthName)}${verses.length > 1 ? ` · ${item.number} de ${verses.length}` : ''}</span>
        ${memorizedBadge(item, memorizedMap)}
      </div>

      <p class="memory-verse-quote">${isPracticing ? toPracticeText(item.verse) : `“${esc(item.verse)}”`}</p>

      <div class="audio-controls memory-audio" data-memory-key="${esc(item.key)}">${memoryAudioControls(item)}</div>

      <div class="memory-actions">
        <span class="memory-verse-passage">${esc(item.passage)}</span>
        <button id="btn-practice-hide" class="link-btn">
          ${isPracticing ? 'Ver completo' : 'Modo práctica'}
        </button>
      </div>

      ${review.map((v) => extraVerse(v, 'Repaso', memorizedMap)).join('')}

      ${next ? `
        <button id="btn-show-next" class="memory-next-btn" aria-expanded="${showNext}">
          ${showNext ? 'Ocultar el siguiente' : `Ver el siguiente (desde el día ${next.fromDay})`}
        </button>
        ${showNext ? extraVerse(next, `Siguiente · desde el día ${next.fromDay}`, memorizedMap) : ''}
      ` : ''}
    </div>
  `;

  bindMemoryAudio(container, verses);

  container.querySelectorAll('[data-memorized-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.memorizedKey;
      const updated = !memorizedMap[key];
      memorizedMap[key] = updated;
      localStorage.setItem('rap_memorized_months_v1', JSON.stringify(memorizedMap));
      if (updated && onMemorizedToggle) onMemorizedToggle(true);
      rerender();
    });
  });

  container.querySelector('#btn-practice-hide')?.addEventListener('click', () => {
    container.dataset.practiceMode = isPracticing ? 'false' : 'true';
    rerender();
  });

  container.querySelector('#btn-show-next')?.addEventListener('click', () => {
    container.dataset.showNext = showNext ? 'false' : 'true';
    rerender();
  });
}
