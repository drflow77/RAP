// ¿Corre dentro del contenedor nativo (Capacitor: Android o iOS) y no en un navegador?
// Capacitor inyecta window.Capacitor antes de cargar la página, así que no hace
// falta importar el paquete en la versión web.
export const isNative = Boolean(window.Capacitor?.isNativePlatform?.());

// ¿Es la app nativa de iPhone/iPad?
export const isNativeIOS = isNative && window.Capacitor?.getPlatform?.() === 'ios';

// ¿Es la app nativa de Android?
export const isNativeAndroid = isNative && window.Capacitor?.getPlatform?.() === 'android';

// Para los estilos que solo cambian en la app nativa (html[data-native]).
if (isNative) document.documentElement.setAttribute('data-native', '');
