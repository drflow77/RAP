// Notification & Text-to-Speech Audio Service
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNative, isNativeIOS } from '../platform.js';

// Plugin propio de la app nativa (RapVoicePlugin.java en Android,
// RapVoicePlugin.swift en iOS): lee con la voz del teléfono como audio
// multimedia, para que salga por el altavoz o el Bluetooth del auto y, en
// iPhone, suene aunque esté en modo Silencio.
const RapVoice = registerPlugin('RapVoice');

// La lectura va frase por frase para poder pausarla y continuar donde se
// quedó (el navegador y Android solo saben detenerse, no pausar). `reading`
// guarda las frases y por dónde va: la frase `index` y la letra `at` dentro de
// ella. `run` invalida los avisos de una lectura que ya se detuvo o pausó.
let reading = null; // { key, sentences, index, at, mark, exact, until, state: 'playing' | 'paused', onEnd }
let run = 0;

// Para calcular por dónde va cuando no hay avisos de palabra: letras por
// segundo, lo que dura el silencio entre frases y un margen, estos dos también
// en letras. Medido con Paulina (15 por segundo); con menos, al continuar
// repite un poco en vez de saltarse algo.
const CHARS_PER_SECOND = 13;
const SENTENCE_GAP = 6;
const MARGIN = 12;

// Un aviso de la voz: va en la letra `at` de la frase `index`. `exact` dice si
// es un aviso de palabra; si no, desde ahí se cuenta el tiempo, sin pasar de
// la frase `until` (la última que puede empezar sin que llegue otro aviso).
function markPlace(index, at, { exact = false, until = index } = {}) {
  Object.assign(reading, { index, at, exact, until, mark: performance.now() });
}

function currentPlace() {
  const { sentences, until, exact, mark } = reading;
  let { index, at } = reading;
  const elapsed = Math.max(0, performance.now() - mark) / 1000;
  // Entre palabra y palabra no pasan 3 segundos: si pasaron, dejó de avisar
  if (!exact || elapsed > 3) {
    const read = elapsed * CHARS_PER_SECOND - MARGIN;
    at += Math.max(0, read);
    while (index < until && at > sentences[index].length) {
      at -= sentences[index].length + 1 + SENTENCE_GAP;
      index++;
    }
  }
  return { index, at: Math.min(Math.max(0, Math.floor(at)), sentences[index].length) };
}

// Para continuar se retrocede al inicio de lo que se estaba diciendo (después
// de una coma, punto y coma o dos puntos), o unas palabras si está muy lejos.
// Los signos del final no cuentan: tras «dijo a la mujer: “» no quedaría texto.
function phraseStart(sentence, at) {
  const before = sentence.slice(0, at).replace(/[^\p{L}\d]+$/u, '');
  let start = before.match(/^.*[,;:—]\s+/s)?.[0].length ?? 0;
  if (at - start > 90) start = before.lastIndexOf(' ', at - 40) + 1;
  return start < 15 ? 0 : start;
}

function keepPlace() {
  const { index, at } = currentPlace();
  Object.assign(reading, { index, at: phraseStart(reading.sentences[index], at) });
}

// Con la pantalla bloqueada el navegador puede callarse: ese tiempo no cuenta
document.addEventListener('visibilitychange', () => {
  if (reading?.state !== 'playing') return;
  if (document.hidden) Object.assign(reading, currentPlace(), { mark: Infinity });
  else if (reading.mark === Infinity) reading.mark = performance.now();
});

// Lo que falta por leer desde la frase `index`, letra `at`
function remaining(index, at) {
  const [first, ...rest] = reading.sentences.slice(index);
  return [first.slice(at), ...rest];
}

function splitSentences(text) {
  // Sin letras ni números (una comilla suelta) no hay nada que leer
  return (text.match(/[^.!?¿¡]+[.!?]*\s*/g) || [text]).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s));
}

const devotionalKey = (d) => `${d.title}|${d.passage}`;

// La app nativa avisa qué frase empieza a leer, relativa a la primera que se
// le mandó, y también por qué letra va (`at`) si la voz lo permite.
let nativeBase = 0;
let nativeSkip = 0; // letras de la primera frase que ya se habían leído
let progressListening = false;
function listenNativeProgress() {
  if (progressListening) return;
  progressListening = true;
  RapVoice.addListener('progress', ({ index, at }) => {
    if (reading?.state !== 'playing') return;
    markPlace(nativeBase + index, (index === 0 ? nativeSkip : 0) + (at ?? 0), { exact: at !== undefined });
  }).catch(() => {});
}

function finishReading() {
  const onEnd = reading?.onEnd;
  reading = null;
  onEnd?.();
}

async function playNative(from, at = 0) {
  const current = ++run;
  nativeBase = from;
  nativeSkip = at;
  markPlace(from, at, { until: reading.sentences.length - 1 });
  listenNativeProgress();
  try {
    const result = await RapVoice.speak({ texts: remaining(from, at), rate: 0.95, pitch: 1.0 });
    if (current !== run || !reading) return;
    // Una llamada u otra app tomó el audio: queda en pausa para continuar
    if (result && result.completed === false) {
      keepPlace();
      reading.state = 'paused';
      reading.onEnd?.();
    } else {
      finishReading();
    }
  } catch (e) {
    console.warn('Error en la lectura de audio:', e);
    if (current !== run) return;
    const onEnd = reading?.onEnd;
    reading = null;
    onEnd?.();
    alert(isNativeIOS
      ? 'No se pudo leer en voz alta. Revisa que tu iPhone tenga una voz en español en Ajustes > Accesibilidad > Contenido leído > Voces.'
      : 'No se pudo leer en voz alta. Revisa que tu teléfono tenga una voz en español en Ajustes > Texto a voz.');
  }
}

// En iPhone, Safari saca la voz por un canal de audio aparte que puede abrirse
// y cerrarse con cada texto que se le manda; en CarPlay eso se puede oír como
// saltos entre frases. Ahí se manda todo en un solo bloque, y los avisos de
// palabra (onboundary) dicen por qué frase va, para la pausa. En los demás
// navegadores va frase por frase: Chrome corta los textos largos.
// (En iPhone y iPad todos los navegadores usan el motor de Safari.)
const isSafari = /Apple/.test(navigator.vendor);
const isAppleMobile = isSafari && navigator.maxTouchPoints > 1;
const MAX_BLOCK = 4000; // solo lo pasan capítulos largos de la Biblia

// Agrupa las frases desde `from`: [{ text, starts: [{ index, pos, skip }] }],
// donde `pos` es la posición de cada frase dentro del texto del bloque y `skip`
// las letras que ya se habían leído de ella (solo en la primera).
function speechBlocks(from, at) {
  const blocks = [];
  remaining(from, at).forEach((sentence, i) => {
    const last = blocks[blocks.length - 1];
    const start = { index: from + i, pos: 0, skip: i === 0 ? at : 0 };
    if (isAppleMobile && last && last.text.length + sentence.length < MAX_BLOCK) {
      last.starts.push({ ...start, pos: last.text.length + 1 });
      last.text += ` ${sentence}`;
    } else {
      blocks.push({ text: sentence, starts: [start] });
    }
  });
  return blocks;
}

// Safari borra de la memoria las frases que nadie guarda, aunque las siga
// leyendo, y con ellas se pierden sus avisos (por dónde va y cuándo termina).
let speaking = [];

function playWeb(from, at = 0) {
  const current = ++run;
  const synth = window.speechSynthesis;
  synth.cancel();
  markPlace(from, at, { until: reading.sentences.length - 1 });
  const blocks = speechBlocks(from, at);
  speaking = blocks.map(({ text }) => new SpeechSynthesisUtterance(text));
  blocks.forEach(({ starts }, b) => {
    const u = speaking[b];
    u.rate = 0.95;
    u.pitch = 1.0;
    applyVoice(u);
    // No todas las voces avisan palabra por palabra (onboundary); sin esos
    // avisos cuenta el tiempo desde que empezó el bloque.
    u.onstart = () => {
      if (current !== run || !reading) return;
      markPlace(starts[0].index, starts[0].skip, { until: starts[starts.length - 1].index });
    };
    u.onboundary = (e) => {
      if (current !== run || !reading) return;
      const { index, pos, skip } = starts.findLast((s) => s.pos <= e.charIndex) || starts[0];
      markPlace(index, e.charIndex - pos + skip, { exact: true, until: starts[starts.length - 1].index });
    };
    if (b === blocks.length - 1) {
      u.onend = () => {
        if (current === run) finishReading();
      };
    }
    u.onerror = (e) => {
      if (current === run && e.error !== 'interrupted' && e.error !== 'canceled') finishReading();
    };
    synth.speak(u);
  });
}

function halt() {
  run++;
  speaking = [];
  if (isNative) RapVoice.stop().catch(() => {});
  else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

// Las citas bíblicas se dicen completas: «Lucas 5:21» se leía «5:21 horas».
// «Lucas 5:21-25» → «Lucas capítulo 5, versículos 21 al 25».
function speakableReferences(text) {
  return text.replace(
    /(?<!\d)(\d+):(\d+(?:\s*[-–,]\s*\d+)*)(?!\d)(?!\s*(?:a\.?\s?m|p\.?\s?m|hrs|horas)\b)/gi,
    (_, chapter, verses) => {
      const parts = verses.split(/\s*([-–,])\s*/);
      let spoken = parts[0];
      for (let i = 1; i < parts.length; i += 2) {
        spoken += (parts[i] === ',' ? ' y ' : ' al ') + parts[i + 1];
      }
      return `capítulo ${chapter}, ${parts.length > 1 ? 'versículos' : 'versículo'} ${spoken}`;
    }
  );
}

// Algunas voces leen la «Y» mayúscula suelta como letra («i griega»).
function speakableConjunctions(text) {
  return text.replace(/(?<![\p{L}\d])Y(?![\p{L}\d])/gu, 'y');
}

// Las voces de Android leen «id» (de ir: «Por tanto, id») como la sigla en
// inglés, «ay di». Con acento la leen bien, y las del iPhone suenan igual.
function speakableGo(text) {
  return text.replace(/(?<![\p{L}\d])([Ii])d(?![\p{L}\d])/gu, (_, i) => (i === 'I' ? 'Íd' : 'íd'));
}

// Las viñetas y las rayas para escribir (la carta compromiso del 31 de enero)
// son solo para la vista: algunas voces las leen como «viñeta» o «guion bajo».
function speakableMarks(text) {
  return text.replace(/[•_]+/g, ' ');
}

// Calidad de una voz del navegador, para elegir la más natural sin que haya
// que tocar Ajustes. En iPhone las voces «Mejorada»/«Premium» se descargan en
// Ajustes > Accesibilidad > Contenido leído. Las voces de broma de Apple
// (Grandma, Rocko…) también dicen ser español y se descartan.
const NOVELTY_VOICES = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Good News|Grandma|Grandpa|Jester|Junior|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
const REGION_SCORE = { 'es-MX': 5, 'es-US': 4, 'es-419': 3, 'es-ES': 1 };

function voiceScore(v) {
  let score = REGION_SCORE[v.lang.replace('_', '-')] || 0;
  if (/premium/i.test(v.name)) score += 30;
  else if (/mejorad|enhanced|natural|neural/i.test(v.name)) score += 20;
  else if (/google|online/i.test(v.name)) score += 10;
  return score;
}

// Safari en una Mac: RAP lee con la voz del sistema (ver applyVoice)
export const isMacSafari = isSafari && !isAppleMobile && !isNative;

// Voces en español del navegador, de la más natural a la menos
export function getSpanishVoices() {
  if (!('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('es') && !NOVELTY_VOICES.test(v.name))
    .sort((a, b) => voiceScore(b) - voiceScore(a));
}

// Voz elegida en Ajustes; si no hay (o ya no está), la más natural.
// En Safari (iPhone, iPad y Mac), sin voz elegida, no se fija ninguna: así el
// sistema usa su voz predeterminada para leer, que puede ser una de Siri. Las
// voces de Siri no salen en getVoices(), y fijar una de la lista sonaba
// robótica a partir de la segunda lectura (en la primera la lista aún venía
// vacía).
function applyVoice(utterance, voiceURI) {
  let preferredURI = voiceURI;
  if (preferredURI === undefined) {
    try {
      preferredURI = JSON.parse(localStorage.getItem('rap_settings_v1') || '{}').voiceURI || null;
    } catch (e) {
      preferredURI = null;
    }
  }
  if (isSafari && !preferredURI) {
    utterance.lang = 'es-MX';
    return;
  }
  const voices = getSpanishVoices();
  const chosen = (preferredURI && voices.find((v) => v.voiceURI === preferredURI)) || voices[0];
  utterance.lang = chosen ? chosen.lang : 'es-MX';
  if (chosen) utterance.voice = chosen;
}

const REMINDER_ID = 1;
const REMINDER_TITLE = 'Tiempo de oración RAP';
const REMINDER_BODY = 'Nunca estás demasiado ocupado para no orar. Tómate 2 minutos para tu devocional y tus 3 personas.';

export const notificationService = {
  isSupported() {
    return isNative || 'Notification' in window;
  },

  async requestPermission() {
    if (isNative) {
      try {
        const { display } = await LocalNotifications.requestPermissions();
        return display === 'granted';
      } catch (e) {
        console.warn('Error requesting notification permission:', e);
        return false;
      }
    }
    if (!this.isSupported()) return false;
    try {
      const perm = await Notification.requestPermission();
      return perm === 'granted';
    } catch (e) {
      console.warn('Error requesting notification permission:', e);
      return false;
    }
  },

  getPermissionStatus() {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  },

  // Recordatorio diario. En Android lo programa el sistema y llega aunque la
  // app esté cerrada; en el navegador solo puede avisar con la app abierta
  // (lo revisa initDailyReminderChecker en main.js).
  async scheduleDailyReminder(time, { askPermission = false } = {}) {
    if (!isNative || !time) return false;
    try {
      let { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted' && askPermission) {
        ({ display } = await LocalNotifications.requestPermissions());
      }
      if (display !== 'granted') return false;

      const [hour, minute] = time.split(':').map(Number);
      await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
      await LocalNotifications.schedule({
        notifications: [{
          id: REMINDER_ID,
          title: REMINDER_TITLE,
          body: REMINDER_BODY,
          schedule: { on: { hour, minute }, allowWhileIdle: true },
          // Una alarma exacta obliga a pedir otro permiso (Alarmas y
          // recordatorios) y, sin él, el aviso no se programaba. Basta con que
          // llegue alrededor de la hora elegida.
          isExactNotification: false
        }]
      });
      return true;
    } catch (e) {
      console.warn('No se pudo programar el recordatorio:', e);
      return false;
    }
  },

  sendNotification(title, options = {}) {
    if (isNative) {
      LocalNotifications.schedule({
        notifications: [{ id: 2, title, body: options.body || REMINDER_BODY }]
      }).catch((e) => console.warn('Failed to trigger notification:', e));
      return;
    }
    if (!this.isSupported() || Notification.permission !== 'granted') return;
    try {
      const defaultOptions = {
        icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
        badge: `${import.meta.env.BASE_URL}icons/icon-192.png`,
        tag: 'rap-daily-reminder',
        renotify: true,
        body: options.body || 'Nunca estás demasiado ocupado para orar 🙏 Tómate 2 minutos hoy.',
        ...options
      };

      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(title, defaultOptions);
        });
      } else {
        new Notification(title, defaultOptions);
      }
    } catch (e) {
      console.error('Failed to trigger notification:', e);
    }
  },

  // Speech Synthesis for Audio Devotional Reading.
  // En la app nativa (Capacitor) se usa el motor de voz del teléfono con el
  // plugin propio: el WebView de Android no trae speechSynthesis y el de
  // iPhone se calla en modo Silencio.
  speakDevotional(devotional, onEnd = null) {
    if (!isNative && !('speechSynthesis' in window)) {
      alert('Tu navegador no soporta lectura de audio.');
      return false;
    }

    // Los días en espera solo tienen título, pasaje y versículo: se leen esos.
    const textToRead = [
      `${devotional.title}.`,
      `Pasaje bíblico: ${devotional.passage}.`,
      `${devotional.verse}.`,
      devotional.reflection ? `Reflexión: ${devotional.reflection}` : null,
      devotional.declaration ? `Declaración de fe: ${devotional.declaration}` : null,
      devotional.prayerPrompt ? `Para escribir: ${devotional.prayerPrompt}` : null,
      devotional.prayer ? `Oración: ${devotional.prayer}` : null,
      devotional.closingDeclaration ? `Declaración final: ${devotional.closingDeclaration}` : null
    ].filter(Boolean).join(' ');

    return this.speakText(devotionalKey(devotional), textToRead, onEnd);
  },

  // Lee cualquier texto (capítulos y versículos de la Biblia). `key` identifica
  // la lectura para saber si un botón está sonando, en pausa o sin lectura.
  speakText(key, text, onEnd = null) {
    if (!isNative && !('speechSynthesis' in window)) {
      alert('Tu navegador no soporta lectura de audio.');
      return false;
    }

    this.stopSpeaking();
    reading = {
      key,
      sentences: splitSentences(speakableGo(speakableConjunctions(speakableReferences(speakableMarks(text))))),
      index: 0,
      at: 0,
      state: 'playing',
      onEnd
    };
    if (isNative) playNative(0);
    else playWeb(0);
    return true;
  },

  // Pausa guardando por dónde va; resumeSpeaking continúa desde ahí
  pauseSpeaking() {
    if (reading?.state !== 'playing') return;
    keepPlace();
    reading.state = 'paused';
    halt();
  },

  resumeSpeaking(onEnd) {
    if (reading?.state !== 'paused') return;
    reading.state = 'playing';
    if (onEnd) reading.onEnd = onEnd;
    if (isNative) playNative(reading.index, reading.at);
    else playWeb(reading.index, reading.at);
  },

  // 'playing' | 'paused' | 'idle' para el devocional (o la clave de speakText) dado
  playbackState(devotionalOrKey) {
    const key = typeof devotionalOrKey === 'string' ? devotionalOrKey : devotionalKey(devotionalOrKey);
    if (!reading || reading.key !== key) return 'idle';
    return reading.state;
  },

  // Clave de la lectura en curso o en pausa (null si no hay)
  currentKey() {
    return reading?.key ?? null;
  },

  // Muestra breve al elegir una voz en Ajustes (solo navegador)
  previewVoice(voiceURI) {
    if (isNative || !('speechSynthesis' in window)) return;
    this.stopSpeaking();
    const utterance = new SpeechSynthesisUtterance('Sobre toda cosa guardada guarda tu corazón; porque de él mana la vida. Proverbios capítulo 4, versículo 23.');
    utterance.rate = 0.95;
    applyVoice(utterance, voiceURI || null);
    window.speechSynthesis.speak(utterance);
  },

  // Avisa a la lectura que se detiene (onEnd), para que su botón vuelva a
  // «Escuchar» aunque la haya cortado otra lectura nueva
  stopSpeaking() {
    const onEnd = reading?.onEnd;
    reading = null;
    halt();
    onEnd?.();
  },

  isSpeaking() {
    return reading?.state === 'playing';
  }
};
