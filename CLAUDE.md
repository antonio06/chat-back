# chat-back

Servidor de un chat: registra usuarios por HTTP y reparte los mensajes en tiempo real por sockets.
Express 4 + TypeScript 3 + socket.io 2. El cliente está en otro repositorio, `antonio06/chat-front`: sus cambios se hacen allí, no aquí.

## Idioma
- Respóndeme en español. El código, los nombres, los comentarios, los mensajes de commit y los issues van en inglés.

## Comandos
- `npm install`: `package-lock.json` está en `.gitignore`, así que cada instalación puede traer versiones distintas.
- `npm start`: servidor de desarrollo, HTTP en http://localhost:3000 y sockets en el 8080. Se reinicia al guardar. Lo arranca Antonio, no Claude (ver Reglas).
- `npx -y -p typescript@4.9.5 tsc --noEmit -p . --listFiles false --diagnostics false`: comprueba los tipos. Usa TypeScript 4.9.5 solo para comprobar, sin instalarlo en el proyecto (ver Gotchas).
- `npx tslint -c tslint.json "src/**/*.ts"`: lint. Los avisos no cambian el código de salida: lee lo que imprime.
- No hay compilación (`build`) ni tests. La comprobación de tipos hace de build: además, un hook (`.claude/hooks/type-check-on-stop.mjs`) la ejecuta cuando Claude va a terminar su turno, si hay cambios sin commit en `src/`, `package.json` o `tsconfig.json`.

## Antes de dar una tarea por terminada
1. Comprobación de tipos sin errores
2. Lint sin avisos nuevos
3. Si has cambiado archivos, lanza el subagente `code-reviewer` (`.claude/agents/code-reviewer.md`) y espera a que termine, antes de darme el resumen. No hace falta si solo has cambiado archivos `.md` fuera de `.claude/`. Pásale solo el enunciado de la tarea (y el número del issue, si lo hay), sin tu explicación de los cambios. Enséñame sus hallazgos sin aplicarlos: yo decido cuáles se arreglan
4. Si has cambiado el comportamiento, dime qué probar con `npm start`. La prueba básica es arrancar también chat-front, entrar con dos usuarios en dos pestañas y enviar un mensaje desde cada una

## Arquitectura (respétala)
- `src/app.ts`: arranque. Configura Express y socket.io y conecta cada ruta y cada evento con su controlador. Sin lógica de negocio.
- `src/users/` y `src/conversation/`: una carpeta por dominio, con `controller.ts` (recibe la petición o el evento, valida y responde), `service.ts` (datos y lógica, sin Express ni sockets) y `utils.ts` (lectura de los datos de entrada).
- `src/constants/`: rutas, puerto HTTP y nombres de los eventos de socket. No los escribas a mano en otros archivos.
- `src/models/`: interfaces compartidas.
- `src/utils/`: funciones comunes.
- Los datos viven en memoria, en arrays de los servicios y del controlador de usuarios. Se pierden al reiniciar el servidor.

## Contrato con chat-front
Estos archivos tienen una copia equivalente en chat-front. Si cambias uno, avísame de que hay que cambiar el otro:
- `src/constants/socketEvents.ts` ↔ `src/api/socket-events.ts`
- `src/models/message.ts` y `src/models/user.ts` ↔ `src/api/models/`
- Los códigos de error de los controladores (`not-valid-username`, `user-already-exists`, `conversation-add-error`) ↔ `ErrorMessage` en `src/api/models/error.ts`

HTTP: `POST /addUser` con `{ userName }` devuelve `{ id, userName }`, o `{ error: { name, message } }` con estado 400 o 422.

Sockets: el cliente se conecta con `query: { userId }`.

| Evento | Sentido | Datos |
|---|---|---|
| `onConnected` | al que se conecta | `{ users }` |
| `loggedUser` | a todos | `User` |
| `sendMessage` | del cliente al servidor | `{ userId, text }` |
| `onNewMessage` | a todos | `Message` |
| `errorAddMessage` | al que envía | `{ message }` |

## Convenciones de código
- Exports nombrados, nunca `export default`.
- Archivos en camelCase (en chat-front van en kebab-case).
- Comillas simples, punto y coma, coma final en multilínea, 120 caracteres por línea, 150 líneas por archivo y línea en blanco antes de `return`.
- Los datos que llegan del cliente se validan en `utils.ts` antes de llegar al servicio.
- Los errores HTTP se crean con `http-errors` y `http-status` y se pasan a `next`.
- Finales de línea LF y salto de línea al final.

## Gotchas
- El `tsc` del proyecto (3.9) no sirve para comprobar los tipos en una instalación limpia: no entiende los tipos actuales de Express, da más de cien errores en `node_modules` y no enseña los de `src/`. Cuando se actualice TypeScript, cambia el comando de este archivo, de `.claude/settings.json` y de `.claude/hooks/type-check-on-stop.mjs` por `npx tsc`.
- Un servidor socket.io 4 no acepta por defecto clientes de la versión 2, que es la de chat-front. No lo actualices sin coordinar los dos repositorios.
- La variable `PORT` solo cambia el puerto HTTP. El de sockets está escrito en `src/app.ts`, y chat-front tiene los dos escritos en su código.
- `/addMessage` está en `src/constants/routes.ts`, pero no existe como ruta: los mensajes solo llegan por socket.

## Ramas
- Una tarea, un issue, una rama. Al empezar, crea la rama desde `master` con `git switch -c <tipo>/<descripcion-corta>`.
  Tipos: `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`. Ejemplo: `fix/remove-user-on-disconnect`.
- Antes de crearla, comprueba con `git status` que estás en `master` y sin cambios pendientes. Si no, para y avísame. No hagas `git pull`: lo hago yo antes de empezar.
- Nunca hagas commit, push ni merge, ni abras pull requests: los hago yo. Deja los cambios sin commit.
- El backlog vive en los issues de GitHub. Para añadir uno usa la skill `backlog-item`.
- Si la tarea resuelve un issue, dame `Closes #N` para la descripción del PR. Si solo lo resuelve en parte, no lo pongas y dime qué queda pendiente.
- Si durante una tarea encuentras un problema fuera de su alcance, no lo arregles: propónmelo y, si te digo que sí, usa la skill `backlog-item`.

## Reglas
- No instales dependencias nuevas sin preguntarme antes.
- No cambies la arquitectura de carpetas sin proponérmelo primero en plan mode.
- No arranques servidores en segundo plano ni pares procesos. Para comprobar algo en marcha, dime qué probar y lo hago yo.
- Si cambian los comandos, las versiones o la estructura, actualiza este archivo en la misma rama.
