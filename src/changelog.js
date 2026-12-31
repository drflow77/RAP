// Historial de versiones. La primera entrada es la versión actual: se muestra
// en Ajustes y en la barra lateral. Súbela (y añade sus cambios) con cada
// publicación, y mantén igual package.json y el CACHE_NAME de public/sw.js.
import { isNativeIOS } from './platform.js';

const HISTORY = [
  {
    version: '1.15.1',
    date: '2026-12-31',
    changes: [
      'Corregido: en la app de Android, la hora y la batería casi no se veían con algunos colores de RAP; ahora se leen bien con todos'
    ]
  },
  {
    version: '1.15.0',
    date: '2026-12-31',
    changes: [
      'Menú de abajo renovado: botones redondos más grandes, cada uno con su color, que rebotan al tocarlos; la pestaña donde estás se llena de color',
      'Los nombres del menú se leen mejor y crecen con el tamaño de texto que elijas en Ajustes',
      'Nuevo estilo de vidrio en «Escuchar», «Pausar», los pasos R · A · P, el botón principal y el menú; si tu teléfono pide menos transparencia, se ven sólidos'
    ]
  },
  {
    version: '1.14.2',
    date: '2026-12-27',
    changes: [
      'Corregido: al pausar la lectura y tocar «Continuar», volvía a empezar; ahora sigue donde se quedó, también a la mitad de un versículo largo',
      'Corregido: en Android la voz leía «Por tanto, id» como si fueran las letras en inglés («ay di»); ahora lo dice bien'
    ]
  },
  {
    version: '1.14.1',
    date: '2026-12-27',
    changes: [
      'Mac (versión web en Safari): el devocional y la Biblia se leen con la voz del sistema, que puede ser la de Siri; en Ajustes se explica cómo elegirla'
    ]
  },
  {
    version: '1.14.0',
    date: '2026-12-27',
    changes: [
      'Biblia: ahora puedes elegir entre la Reina-Valera 1909 y La Biblia en Español Sencillo, completa y en español actual; el selector «Versión» está al inicio de la Biblia y en cada capítulo',
      'Tus versículos guardados y resaltados se conservan al cambiar de versión',
      'Versión web: la segunda Biblia se descarga solo si la eliges (con internet, una sola vez) y después funciona sin conexión'
    ]
  },
  {
    version: '1.13.2',
    date: '2026-12-27',
    changes: [
      'Los versículos de enero, los de cada día y los de memorizar, ahora están en español actual, más fáciles de entender y de escuchar (La Biblia en Español Sencillo)'
    ]
  },
  {
    version: '1.13.1',
    date: '2026-12-26',
    changes: [
      'Portada más limpia: la cita del mes ya no se repite al abrir la app; la encuentras en Hoy, donde también la puedes escuchar'
    ]
  },
  {
    version: '1.13.0',
    date: '2026-12-26',
    changes: [
      'Devocional de enero completo: «Finanzas bajo el orden de Dios», 31 días; el último trae una carta compromiso para copiar y firmar',
      'Dos citas para memorizar en enero: Proverbios 3:9-10 y, desde el día 15, Lucas 16:10'
    ]
  },
  {
    version: '1.12.0',
    date: '2026-12-14',
    changes: [
      'Los días con dos o más citas muestran un botón para cada una; al tocarlo se abre la Biblia en ese pasaje (antes solo se podía abrir el primero)',
      'Biblia: toca uno o varios versículos y resáltalos en amarillo, verde, azul, rosa o naranja; quedan guardados en tu teléfono',
      'Al abrir un pasaje desde el devocional, sus versículos quedan marcados mientras lees el capítulo',
      'iPhone y iPad (versión web): el devocional se lee siempre con la voz del iPhone, que puede ser la de Siri; antes, al detener y volver a reproducir, cambiaba a una voz robótica',
      'Ajustes: en iPhone, cómo poner la voz de Siri para escuchar el devocional'
    ]
  },
  {
    version: '1.11.0',
    date: '2026-12-10',
    changes: [
      'Los versículos de los devocionales y los de memorizar ahora son de la Reina-Valera 1909, con «Señor» en lugar de «Jehová»; por eso algunas palabras cambian (por ejemplo, «caridad» por «amor»)',
      'iPhone y iPad: en la versión web, la lectura en voz alta va de corrido en lugar de frase por frase, para evitar saltos en el auto',
      'Versión web: el círculo del logo de la bienvenida se dibuja al abrir',
      'Términos y condiciones actualizados'
    ]
  },
  {
    version: '1.10.0',
    date: '2026-12-08',
    changes: [
      'Mientras la app lee en voz alta, el botón muestra unas barritas que se mueven, para que se note que está sonando (devocional, Biblia y cita del mes)',
      'La llama de la racha da un pequeño salto cuando sumas un día, y ahora también aparece en la computadora',
      'Oraciones respondidas: al registrar una, la palomita se dibuja',
      'App de Android: el logo de la bienvenida cobra vida al abrir; el aro se traza y la llama se enciende'
    ]
  },
  {
    version: '1.9.1',
    date: '2026-12-02',
    changes: [
      'Android: el muñeco de nieve o el reno se queda junto a «Escuchar devocional» en cualquier tamaño de letra; con letra grande el texto del botón usa dos renglones'
    ]
  },
  {
    version: '1.9.0',
    date: '2026-12-01',
    changes: [
      'Nuevo tema «Navidad»: pino, rojo y dorado, con luces en el encabezado y nieve suave de fondo (se apaga con «reducir movimiento»)',
      'Del 1 de diciembre al 6 de enero la app estrena el tema Navidad una sola vez; si eliges otro tema en Ajustes, se respeta',
      'Confeti navideño al marcar «ya oré»',
      'Un muñeco de nieve o un reno acompaña el botón «Escuchar devocional»'
    ]
  },
  {
    version: '1.8.0',
    date: '2026-11-30',
    changes: [
      'Explorar devocionales: el devocional de hoy aparece resaltado con la etiqueta «Hoy» y la lista se abre justo ahí',
      'Buscar devocionales ahora busca en todo el año, sin importar el mes elegido, y encuentra la palabra aunque se escriba sin acento («corazon» encuentra «corazón»)',
      'Oraciones respondidas: cada una se marca en verde, con una palomita junto a «Respondida», para distinguirlas mejor'
    ]
  },
  {
    version: '1.7.0',
    date: '2026-11-27',
    changes: [
      'Devocional de diciembre: «Conociendo a Jesús», del 4 al 31, con Navidad el día 25',
      'Cita del mes: ahora puede haber dos versículos; el segundo empieza el día 15 y el primero queda abajo como «Repaso». Con «Ver el siguiente» puedes adelantarte',
      'La reflexión, las preguntas para escribir y la oración se ven en párrafos separados, más fáciles de leer',
      'Lectura en voz alta: la «Y» al inicio de una frase ya no se lee como «i griega»'
    ]
  },
  {
    version: '1.6.0',
    date: '2026-11-14',
    changes: [
      'Cita del mes: botones «Escuchar» y «Repetir 3 veces» para aprenderla de oído; mientras suena, un solo botón rojo «Detener»',
      'Al empezar a escuchar algo nuevo, el botón de lo que sonaba antes vuelve solo a «Escuchar»'
    ]
  },
  {
    version: '1.5.0',
    date: '2026-11-14',
    changes: [
      'Biblia: nuevo botón «Escuchar capítulo» arriba del texto, con «Pausar», «Continuar» y ■ para detener, igual que el devocional (en Android, con la voz del teléfono)',
      'Biblia: al tocar uno o varios versículos, la barra trae «Escuchar» para oír solo esos versículos con su cita',
      'Botones de audio más grandes y fáciles de ver: verde para escuchar y continuar, contorno verde mientras suena y «Detener» en rojo (también en el devocional)'
    ]
  },
  {
    version: '1.4.0',
    date: '2026-11-12',
    changes: [
      'Ajustes › Acerca de: texto más corto, con la frase «Cada desafío se transforma en aprendizaje…» (Rom 8:28)',
      'Nueva hoja «Compartir RAP» con código QR para que otra persona la instale: Google Play en Android, y la versión web para iPhone y computadora; botones para compartir o copiar el enlace'
    ]
  },
  {
    version: '1.3.5',
    date: '2026-11-04',
    changes: [
      'Escuchar devocional: el botón está arriba, junto al título; «Pausar» y «Continuar» siguen donde se quedó la lectura, y ■ la detiene',
      'Devocional con una sola letra para reflexión, «Declaro hoy», «Para escribir» y declaración final; el versículo y la oración resaltan en cursiva',
      'Ajustes › Acerca de: nuevos «Términos y condiciones» y la «Política de privacidad», que ahora se leen dentro de la app con su mismo estilo',
      'Tarjeta del Salmo de hoy con el logo de YouTube en rojo; la cita del mes lleva contorno para distinguirse',
      'El logo de la Biblia late como un corazón con halo rojo: al pasar el cursor en computadora, y al entrar a la app o tocarlo en el teléfono'
    ]
  },
  {
    version: '1.3.4',
    date: '2026-11-03',
    changes: [
      'Nueva tarjeta «Escucha el Salmo de hoy» debajo del devocional: abre en YouTube el Short del día del canal Palabra Vida Abundante (solo con conexión)'
    ]
  },
  {
    version: '1.3.3',
    date: '2026-11-01',
    changes: [
      'Escuchar devocional: las citas se leen completas («Lucas capítulo 5, versículo 21») y ya no como una hora',
      'Android: la voz suena por el altavoz y pasa al Bluetooth del auto, en vez de sonar como llamada; baja la música mientras lee',
      'Recordatorio: al elegir la hora en Ajustes se pide permiso de avisos; en Android llega cada día aunque la app esté cerrada',
      'Cita del mes de noviembre: Proverbios 4:23',
      'Navegador e iPhone: la lectura usa sola la voz en español más natural del dispositivo; en Ajustes vuelve «Voz del devocional» con un ejemplo al elegir, e instrucciones para descargar una voz «Mejorada» en iPhone'
    ]
  },
  {
    version: '1.3.2',
    date: '2026-10-29',
    changes: ['Ajustes: se quitó la opción «Voz del devocional», que solo ofrecía «Automática»']
  },
  {
    version: '1.3.1',
    date: '2026-10-28',
    changes: ['Android: «Escuchar devocional» ahora lee en voz alta con la voz del teléfono (antes decía que no se podía)']
  },
  {
    version: '1.3.0',
    date: '2026-10-28',
    changes: [
      'Ajustes: nueva sección «Acerca de» con la descripción de RAP, la versión, la política de privacidad y las novedades',
      'Ajustes: se quitó la fila «Modo», que solo repetía si el color elegido es claro u oscuro'
    ]
  },
  {
    version: '1.2.2',
    date: '2026-10-25',
    changes: ['Política de privacidad publicada, con enlace al final de Ajustes']
  },
  {
    version: '1.2.1',
    date: '2026-10-24',
    changes: ['Devocional de noviembre: «La vida de David», del 4 al 30 (los días 1 al 3 siguen con los días apartados para Dios)']
  },
  {
    version: '1.2.0',
    date: '2026-10-18',
    changes: ['Preparada la versión nativa de Android (genérica, con el logo de la llama) para Google Play']
  },
  {
    version: '1.1.2',
    date: '2026-10-05',
    changes: ['Ajustes: la paleta de color muestra solo los círculos, sin nombres']
  },
  {
    version: '1.1.1',
    date: '2026-10-05',
    changes: ['Logo del canal en el botón Biblia de la versión PC']
  },
  {
    version: '1.1.0',
    date: '2026-10-05',
    changes: [
      'Plan de lectura bíblica del día, con casillas y acceso directo a la Biblia',
      'Biblia Reina-Valera 1909 sin conexión',
      'Nuevo tema de color: Negro',
      'Número de versión y novedades en Ajustes'
    ]
  },
  {
    version: '1.0.0',
    date: '2026-09-01',
    changes: ['Primera versión: devocional, 3 personas, petición, racha y respondidas']
  }
];

export const APP_VERSION = HISTORY[0].version;

// En la app de iPhone no se muestran los cambios que hablan de Android, de la
// versión web o de la computadora: ahí no aplican.
const OTHER_PLATFORMS = /Android|Google Play|versión web|navegador|computadora|versión PC/i;

export const CHANGELOG = isNativeIOS
  ? HISTORY
    .map((v) => ({ ...v, changes: v.changes.filter((t) => !OTHER_PLATFORMS.test(t)) }))
    .filter((v) => v.changes.length > 0)
  : HISTORY;
