# RAP · Diario de Oración

PWA de oración diaria en español basada en el método **RAP**: **R**elación (devocional del día),
**A**mor (tres personas por quienes orar) y **P**etición (tu petición personal).

> "Nunca estás demasiado ocupado para no orar."

## Qué incluye

- **365 devocionales**, uno por día del año, con versículo, reflexión y declaración.
- **Biblia completa** en dos versiones de dominio público (Reina-Valera 1909 y La Biblia en Español
  Sencillo) sin conexión: libros y capítulos,
  búsqueda por cita o por palabra, versículos guardados y enlaces para comparar en RV60, NVI y NTV.
- **Método RAP** en tres pasos, con contactos frecuentes y marca de "ya oré".
- **12 versículos para memorizar** (uno por mes) con modo práctica.
- **Racha de constancia** con anillo de progreso y calendario mensual.
- **Muro de testimonios** para registrar oraciones respondidas.
- **7 temas de color**: Bosque, Marfil, Lavanda, Rosa, Azul, Negro y Navidad (luces y nieve; se estrena solo del 1 de dic. al 6 de ene.).
- **Funciona sin conexión** e instalable como app en el teléfono.

Todos los datos (oraciones, testimonios, racha, ajustes) se guardan **solo en el dispositivo**,
en `localStorage`. No hay servidor ni cuentas: nada sale del teléfono. Desde Ajustes se puede
descargar una copia de seguridad y restaurarla.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # genera dist/ con base /RAP/
npm run preview  # sirve la build en http://localhost:4173/RAP/
```

Vite + JavaScript sin framework. Los componentes viven en `src/components/*.js` y exportan
funciones `render<X>(container, props)`; todos los estilos están en `src/style.css` sobre
variables CSS.

## Biblia

El texto vive en `public/data/biblia/<versión>.json` y se genera con
`node scripts/build-bible.js ruta/a/SpaRV.json` a partir de la Reina-Valera 1909 de
[scrollmapper/bible_databases](https://github.com/scrollmapper/bible_databases)
(`formats/json/SpaRV.json`). El script moderniza la ortografía de 1909 ("á" → "a", "fué" → "fue").

La Biblia en Español Sencillo (AudioBiblia.org, Irma Flores; dominio público) se genera con
`node scripts/build-bible-usfm.js ruta/a/carpeta` a partir de los USFM de
[eBible.org](https://ebible.org/find/details.php?id=spabes). En la web se descarga solo cuando
alguien la elige y queda en su propia caché (`BIBLE_CACHE` en `public/sw.js`): si se corrige el
texto, hay que subir el número de esa caché. En las apps nativas va dentro del paquete.

Para agregar otra versión (por ejemplo RV1960 o NTV, **solo con licencia** de sus dueños):
deja su JSON con el mismo formato en `public/data/biblia/` y súmala a `BIBLE_VERSIONS` en
`src/services/bibleService.js`. El selector de versión aparece solo cuando hay más de una.
Ojo: este repositorio es público, así que un texto con licencia no debe subirse aquí.

## Short del día (canal Palabra Vida Abundante)

En el paso R, debajo del devocional, aparece la tarjeta **Escucha el Salmo de hoy** con el
Short del canal [Palabra Vida Abundante](https://www.youtube.com/@PalabraVidaAbundante).
Tocarla abre el Short en YouTube (en Android, en la app de YouTube o en el navegador).

La lista vive en [`public/shorts.json`](public/shorts.json) y la app la descarga al abrirse
desde https://drflow77.github.io/RAP/shorts.json, también la app de Android. Para añadir un
Short **no hace falta publicar otra versión en Play Store**: basta con editar el archivo y
hacer push a `main`.

Para añadir uno, agrega al final de la lista:

```json
{
  "fecha": "2026-11-04",
  "titulo": "Salmo 100",
  "pasaje": "Salmo 100",
  "url": "https://youtube.com/shorts/ID_DEL_SHORT"
}
```

- `fecha` (`AAAA-MM-DD`): el día en que se muestra. Si un día no tiene Short, la tarjeta
  muestra el más reciente anterior. Las fechas futuras se pueden dejar listas de antemano.
- `titulo`: lo que se lee en grande. `pasaje` se muestra debajo si es distinto del título.
- `url`: el enlace de YouTube (Compartir → Copiar enlace). Solo se aceptan enlaces de
  `youtube.com` o `youtu.be`.
- Cuidado con las comas: cada entrada va separada por una coma, pero la última no lleva.
  Si el JSON queda mal escrito la tarjeta deja de aparecer (la app sigue funcionando).

Las entradas con `"ejemplo": true` solo se ven con `npm run dev`; en la web publicada y en
Android se ignoran. Cuando subas los Shorts reales, sustitúyelas o bórralas.

Sin conexión la tarjeta no aparece: la lista no se guarda en caché (el service worker la deja
pasar a la red) y nada más en la app depende de ella.

## Despliegue

Cada push a `main` publica automáticamente en GitHub Pages mediante
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

La build usa `base: '/RAP/'` porque Pages sirve el sitio en una subcarpeta. Para alojarla en la
raíz de otro dominio:

```bash
BASE_PATH=/ npm run build
```

## Tipografía

Newsreader (editorial) y Manrope (interfaz), cargadas desde Google Fonts. Sin conexión, la app
funciona igual pero cae a las fuentes del sistema.

## App nativa de Android (Google Play)

La misma app web se empaqueta con [Capacitor](https://capacitorjs.com) (`appId` en
`capacitor.config.json`, proyecto en `android/`).

```bash
npm run android        # build web (base ./) + sync + abre Android Studio
npm run build:native   # solo build + sync
```

En Android Studio: **Build → Generate Signed App Bundle** (AAB) para subir a Play Console.
Ícono de 512 px para la ficha de Play: `android/play-store-icon-512.png`. Antes de cada
publicación sube `versionCode` y `versionName` en `android/app/build.gradle`.
