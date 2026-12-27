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
// guarda las frases y por cuál va; `run` invalida los avisos de una lectura
// que ya se detuvo o pausó.
let reading = null; // { key, sentences, index, state: 'playing' | 'paused', onEnd }
let run = 0;

function splitSentences(text) {
  // Sin letras ni números (una comilla suelta) no hay nada que leer
  return (text.match(/[^.!?¿¡]+[.!?]*\s*/g) || [text]).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s));
}

const devotionalKey = (d) => `${d.title}|${d.passage}`;

// Android avisa qué frase empieza a leer (RapVoicePlugin.java), relativa a
// la primera que se le mandó.
let nativeBase = 0;
let progressListening = false;
function listenNativeProgress() {
  if (progressListening) return;
  progressListening = true;
  RapVoice.addListener('progress', ({ index }) => {
    if (reading?.state === 'playing') reading.index = nativeBase + index;
  }).catch(() => {});
}

function finishReading() {
  const onEnd = reading?.onEnd;
  reading = null;
  onEnd?.();
}

async function playNative(from) {
  const current = ++run;
  nativeBase = from;
  listenNativeProgress();
  try {
    const result = await RapVoice.speak({ texts: reading.sentences.slice(from), rate: 0.95, pitch: 1.0 });
    if (current !== run || !reading) return;
    // Una llamada u otra app tomó el audio: queda en pausa para continuar
    if (result && result.completed === false) {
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

// Agrupa las frases desde `from`: [{ text, starts: [{ index, at }] }], donde
// `at` es la posición de cada frase dentro del texto del bloque.
function speechBlocks(sentences, from) {
  const blocks = [];
  for (let i = from; i < sentences.length; i++) {
    const last = blocks[blocks.length - 1];
    if (isAppleMobile && last && last.text.length + sentences[i].length < MAX_BLOCK) {
      last.starts.push({ index: i, at: last.text.length + 1 });
      last.text += ` ${sentences[i]}`;
    } else {
      blocks.push({ text: sentences[i], starts: [{ index: i, at: 0 }] });
    }
  }
  return blocks;
}

function playWeb(from) {
  const current = ++run;
  const synth = window.speechSynthesis;
  synth.cancel();
  const blocks = speechBlocks(reading.sentences, from);
  blocks.forEach(({ text, starts }, b) => {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 1.0;
    applyVoice(u);
    const markProgress = (charIndex) => {
      if (current !== run || !reading) return;
      for (const { index, at } of starts) if (at <= charIndex) reading.index = index;
    };
    u.onstart = () => markProgress(0);
    u.onboundary = (e) => markProgress(e.charIndex);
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
      sentences: splitSentences(speakableConjunctions(speakableReferences(speakableMarks(text)))),
      index: 0,
      state: 'playing',
      onEnd
    };
    if (isNative) playNative(0);
    else playWeb(0);
    return true;
  },

  // Pausa guardando la frase en curso; resumeSpeaking la vuelve a empezar
  pauseSpeaking() {
    if (reading?.state !== 'playing') return;
    reading.state = 'paused';
    halt();
  },

  resumeSpeaking(onEnd) {
    if (reading?.state !== 'paused') return;
    reading.state = 'playing';
    if (onEnd) reading.onEnd = onEnd;
    if (isNative) playNative(reading.index);
    else playWeb(reading.index);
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
