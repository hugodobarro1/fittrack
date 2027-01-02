# Hoy

La app de cada día de una sola persona: qué toca hoy, comida, congelador, cocina, compra, entreno y agenda. En el móvil está todo; en la tele, un pase sencillo de pantallas. Claude está dentro y puede cambiar cualquier cosa.

**Este repositorio es público: aquí no van datos ni planes personales.** Viven en el almacén y en una copia diaria en un repositorio privado.

## Cómo está hecha

- React y Vite, sin servidor propio: ficheros estáticos y unas funciones en `api/`, en Vercel.
- El estado es un mapa plano `clave → { v, t }`; gana la escritura más reciente. Funciona sin conexión y se sincroniza (`src/lib/sync.js`, `api/casa.js`) con Redis de Upstash.
- `src/lib/motor.js` lo calcula todo a partir de ese mapa: menú, raciones, qué cocinar, qué comprar, agenda y avisos. `hacer.js` y `entreno.js` son las acciones, sin pantalla ni red: las usan la app y el servidor.
- `api/claude.js`: la conversación. Las herramientas (`src/lib/claude-casa.js`) devuelven cambios y es la app quien los guarda, así que siempre se pueden deshacer.
- `src/lib/cuenta.js`: el interruptor para hablar con la cuenta de Claude de su dueño. No inicia sesión en la app (Anthropic no lo permite): abre Claude con el mensaje escrito, y Claude lee y apunta por el conector.
- `src/lib/agentes.js`: el equipo. Cada agente tiene modelo, instrucciones, herramientas y los datos que lee; añadir otro es añadir una entrada. La app decide a quién le toca sin gastar, y contesta sola lo más fácil (`atajo`). Al acabar una conversación, el modelo pequeño la resume y pone la memoria al día (`ordena`).
- `api/reloj.js`: cada 15 minutos manda las notificaciones que toquen (`src/lib/recordatorios.js`).
- `api/google.js`: Google Calendar en los dos sentidos. Con la app de Android, un toque: el móvil ya tiene el calendario y `Calendario.java` hace de puente (recoge lo pendiente, lo apunta y deja en el servidor cómo ha quedado; con la app cerrada, cada cuarto de hora). Sin ella, un guion en la cuenta de su dueño (`src/lib/guion-google.js`). Para probar el puente en un simulador o un móvil sin cuentas: `gradle assembleDebug assembleDebugAndroidTest`, instala los dos y `adb shell am instrument -w app.hoy.movil.test/app.hoy.movil.PruebaCalendario`.
- `api/permiso.js`: el permiso para la cuenta de Claude (OAuth con PKCE). El botón Conectar (`src/pantallas/CuentaClaude.jsx`) deja un pase de un solo uso en el navegador y abre Claude con el conector ya relleno; al volver solo se pide un sí, o nada. Sin pase, se autoriza con un código.
- `api/spotify.js`: el mando de Spotify (OAuth con PKCE; las fichas, solo en Redis). La música suena en Spotify. Sus normas no permiten usarlo con asistentes de IA, por voz ni en juegos: no lo conectes a las herramientas de Claude ni al personaje.
- `api/copia.js`: las copias de seguridad (`src/lib/servidor-copias.js`). Cada día se guarda sola una dentro del almacén (30 días, y una por mes dos años) y otra en un repositorio privado de GitHub con todo el historial (`src/lib/copia-github.js`), que entra sin llave: GitHub firma quién es. Si la de fuera se para, llega un aviso.
- `api/super.js`: precios del súper online y productos por su código de barras, de Open Food Facts (`src/lib/producto.js` limpia y comprueba lo que llega; el lector, `src/lib/lector.js`). `src/lib/super.js` decide qué producto y cuántos envases; `public/hoy-carrito.user.js` es el ayudante que, dentro de la web de la tienda y con la sesión de su dueño, mete la lista en el carrito. Nunca paga, y por el servidor no pasa ninguna cuenta del súper.
- `extension/`: la extensión del navegador que pasa la sesión de Mercadona a la app sin el favorito. Sin permisos ni red: solo actúa si Hoy ha abierto la tienda con un código de un solo uso (`hoy-traer`), y la app acepta la sesión sin preguntar si vuelve ese mismo código. Se instala desde `extension.html`; la ficha de la tienda va en `src/lib/extension.js`, y mientras esté vacía se ofrece el favorito.
- `android/`: la app de Android. Muestra la web publicada en una pantalla propia (`Inicio`), así que los cambios de la web llegan solos. Lo que una página no puede hacer ahí (avisos, dictado, voz, pantalla encendida) lo hace `Puente`, y su otro lado es `src/lib/nativa.js`. Los avisos no usan Google: el servidor los deja en un buzón y `Avisos` lo recoge cada cuarto de hora. `Tienda` abre el súper con el ayudante del carrito dentro. Google no deja entrar desde una app: `Cuenta` recibe la sesión de Mercadona abierta en el navegador con el marcador de `src/lib/traer.js`. Esa sesión no sale del móvil ni se escribe en registros, y `Renueva` la mantiene viva cada dos días. Se compila con `gradle assembleRelease` en `android/` (`HOY_LLAVE` y `HOY_CLAVE`, los ficheros de firma, fuera del repositorio) y el resultado se copia a `public/hoy.apk`. Los ayudantes (`public/hoy-*.js`) van dentro de la app y además se los baja ella sola (`Ayudantes`), así que un cambio ahí no pide versión nueva; la última línea de cada uno tiene que seguir siendo `// hoy:ayudante`. Al cambiar `android/` hay que subir `versionCode`, `Puente.VERSION` y `ULTIMA` en `nativa.js`: en Ajustes sale entonces el botón «Actualizar», que la baja (`Actualiza`) y se la pasa al instalador de Android.
- `src/tele/`: la página `/tv`, en JavaScript antiguo para que abra en televisiones de hace diez años.

## Desarrollo

```
npm install
npm run dev      # http://localhost:5173/?demo con datos inventados
npm test
npm run demo     # la demo en un solo fichero, dist-demo/index.html
```

| Variable | Para qué |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Almacén. Las pone la integración de Upstash |
| `ANTHROPIC_API_KEY` | Claude |
| `CLAUDE_TOPE_MES`, `CLAUDE_TOPE_DIA` | Tope de gasto en dólares. Si faltan, 12 y 2 |

La puesta en marcha, paso a paso, está dentro de la app: `/#empezar`. El formato de los planes, en [docs/plan.md](docs/plan.md).

Dibujos de ejercicios: Everkinetic. Dibujos de productos: OpenMoji. Los dos CC BY-SA 4.0, adaptados (`src/figuras/LICENCIA.md`).
