// Textos de Ajustes › Acerca de y de «Compartir RAP». Los enlaces viven aquí
// para que el QR (scripts/build-qr.js) y el texto que se comparte digan lo mismo.

export const LINKS = {
  play: 'https://play.google.com/store/apps/details?id=app.rap.oracion',
  web: 'https://drflow77.github.io/RAP/',
  ios: 'https://apps.apple.com/app/id6845249774'
};

// Frase final de «Acerca de» (la misma de RopiCalc).
export const ABOUT_QUOTE = '“Cada desafío se transforma en aprendizaje, cada rechazo en mejora. Porque sé que todo obra para bien (Rom 8:28).”';

const SHARE_INTRO = 'Te comparto RAP Oración, un diario de oración para cada día: Relación, Amor y Petición.';

export const SHARE_TEXT = [
  SHARE_INTRO,
  `Android (Google Play): ${LINKS.play}`,
  `iPhone y computadora: ${LINKS.web}`
].join('\n\n');

// La app de iPhone solo comparte el App Store: Apple no permite promover otras
// tiendas dentro de la app (regla 2.3.10).
export const SHARE_TEXT_IOS = `${SHARE_INTRO}\n\n${LINKS.ios}`;
