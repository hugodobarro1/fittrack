# Hoy

Asistente para el día a día: qué comes, qué cocinas, qué falta comprar, qué entrenas y qué tienes en la agenda. Móvil para llevarlo todo y tres vistas de tele (`#tele`): salón, cocina y gimnasio.

## Puesta en marcha (una vez)

1. En Vercel, en el proyecto: Storage, Create Database, Upstash for Redis, y conectarla al proyecto. Vuelve a desplegar.
2. En el móvil: Ajustes, Crear mi casa. En Chrome, menú, Añadir a pantalla de inicio.
3. En cada tele: abre la web con `#tele` y apunta con el móvil al código.
4. Google Calendar: Ajustes de Google Calendar, tu calendario, Integrar el calendario, Dirección secreta en formato iCal. Pégala en Ajustes.

Sin el paso 1 la app funciona igual, pero solo en ese dispositivo.

## Desarrollo

`npm run dev`, `npm test`, `npm run build`. `npm run demo` crea un solo HTML con datos inventados.

El motor (`src/lib/motor.js`) son funciones puras: el menú gasta el congelador, eso genera qué cocinar, y eso la compra. Los planes de nutrición y entreno se cambian sin tocar código: ver [docs/plan.md](docs/plan.md).

Los datos personales viven en el dispositivo y en la base de datos, nunca en este repositorio.
