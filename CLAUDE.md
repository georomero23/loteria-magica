# Lotería Mágica

Lotería Mágica (nombre de trabajo) es un juego web: un roguelike de construcción de mazo (deckbuilding) inspirado en la lotería mexicana, con la estructura de Balatro. Este archivo fija la visión, las reglas v0, la arquitectura, las reglas de trabajo y el roadmap.

## 1. Visión

1. Partidas cortas, combos con multiplicadores y una tienda entre rondas.
2. El jugador juega contra el Gritón, completa patrones en su tabla y usa cartas de poder que rompen las reglas.
3. El juego es mobile-first y está en español de México.
4. El producto mínimo viable (MVP) sale en 8 a 10 semanas. Lo construye un solo desarrollador full-stack web.

## 2. Reglas v0 del core loop

Las reglas v0 son el punto de partida. El simulador mide su balance y cada número ajustable vive en `src/data/balance.ts`.

1. Una partida tiene 8 rondas. Cada ronda tiene una meta de puntos que sube de una ronda a la siguiente.
2. La tabla es de 4×4: 16 de las 54 cartas. Es la build del jugador. Se conserva toda la partida y se modifica en la tienda.
3. En cada ronda el Gritón baraja las 54 cartas y tiene un número limitado de gritos: 24 al inicio. Cada grito revela una carta. Si la carta está en la tabla, su celda se marca sola con un frijol.
4. Los patrones son línea (fila o columna), diagonal, cuatro esquinas, cuadrito (cualquier 2×2), centro (el 2×2 central) y llena. Cada patrón tiene fichas base y multiplicador base. Las dos cifras suben con las mejoras de la tienda.
5. Cantar puntúa a la vez todos los patrones completos en ese momento. Se canta un máximo de 3 veces por ronda.
   - Puntos = (fichas base de los patrones + valor de las cartas que los forman) × (suma de los multiplicadores), con los modificadores de las cartas de poder.
   - Al cantar, las celdas usadas se limpian y las cartas que ya salieron regresan al mazo del Gritón, que se rebaraja.
   - De ahí sale la tensión del juego: cantar pronto y rebarajar, o aguantar por un combo más grande antes de que se acaben los gritos.
6. Cada ronda trae 2 cambios y 1 frijol de la suerte. Un cambio reemplaza una celda sin marcar por otra carta al azar, sólo durante esa ronda. El frijol de la suerte marca la celda que el jugador elige.
7. Si se acaban los gritos y la ronda no llegó a la meta, la partida se pierde.
8. Pasar una ronda da pesos: una base, 1 peso por cada grito que sobró y 1 peso de interés por cada 5 pesos ahorrados, con tope de 5 pesos de interés.
9. La tienda entre rondas ofrece 3 cartas de poder, 1 mejora de patrón y 1 servicio de tabla: cambiar para siempre una carta de la tabla o subir el valor de una celda. Resurtir la tienda cuesta pesos. El jugador equipa hasta 5 cartas de poder y puede venderlas.
10. Cada una de las 54 cartas tiene nombre, un valor del 1 al 10 y etiquetas: personaje, animal, naturaleza, agua, cielo y objeto. Las cartas de poder reaccionan a esas etiquetas.

Cartas de poder de ejemplo:

| Carta | Efecto |
|---|---|
| El Valiente | +2 de multiplicador por cada personaje en los patrones cantados. |
| La Sirena | Las cartas de agua de la tabla se marcan con cualquier carta de agua que cante el Gritón. |
| El Sol | +15 fichas por cada carta de cielo en los patrones cantados. |
| El Gallo | El primer grito de cada ronda siempre es una carta de la tabla. |
| La Estrella | La llena puntúa ×2. |
| El Diablito | ×3 al multiplicador y un canto menos por ronda. |

### 2.1 Detalle de las reglas en el prototipo

1. Un cambio pone en la celda una carta al azar que no está en la tabla. Si esa carta ya salió en la baraja actual, la celda se marca sola.
2. Una carta que forma parte de dos patrones cantados suma su valor una sola vez. Sus etiquetas también cuentan una sola vez.
3. El centro también cuenta como cuadrito.
4. La ronda se gana en el canto que llega a la meta. Los gritos que sobran pagan pesos.
5. Con 0 gritos todavía se usan los cambios y el frijol de la suerte, y se canta. La partida se pierde cuando no queda canto ni jugada posible, o cuando el jugador termina la ronda sin llegar a la meta.
6. Las cartas de poder se aplican de izquierda a derecha, en el orden en que están equipadas. El orden se cambia en la tienda.
7. Resurtir renueva las 3 cartas de poder. Cuesta $2 y sube $1 con cada resurtido en la misma tienda. Una carta de poder se vende a la mitad de su precio.
8. El servicio de tabla es uno de dos: «Cambio permanente» (eliges la celda y 1 de 3 cartas) o «Pulir» (+3 al valor de una celda).
9. Las mejoras de patrón son Rayas (línea y diagonal), Cuadros (cuadrito y centro) y Orillas (cuatro esquinas y llena). Cada compra sube un nivel.
10. Además de las 6 cartas de poder de ejemplo, el prototipo trae El Cotorro (+3 gritos al cantar), La Rana (+$1 por cada animal marcado), La Maceta (+1 de multiplicador que crece +1 por ronda ganada) y La Chalupa (el primer resurtido de cada tienda es gratis).
11. Tres cartas tradicionales tienen nombre original: El Negrito es El Bailarín, El Apache es El Astrónomo y El Borracho es El Dormilón.

## 3. Arquitectura

### 3.1 Stack

1. Vite + TypeScript + Preact, con Vitest para las pruebas.
2. Una dependencia nueva entra sólo con el OK del dueño del proyecto.

### 3.2 Carpetas

| Ruta | Contenido |
|---|---|
| `src/engine/` | Lógica pura del juego, sin acceso al DOM. |
| `src/data/cartas.ts` | Las 54 cartas. |
| `src/data/poderes.ts` | Las cartas de poder. |
| `src/data/patrones.ts` | Los patrones y sus celdas. |
| `src/data/balance.ts` | Todos los números ajustables. |
| `src/ui/` | Componentes de Preact. |
| `tools/sim.ts` | Simulador sin interfaz (headless) que juega miles de partidas. |

### 3.3 Motor

1. El estado del juego es 100 % serializable a JSON.
2. Cada cambio de estado pasa por una función (estado, acción) → nuevo estado. El estado de entrada queda intacto.
3. El generador de números aleatorios (RNG) usa semilla, por ejemplo mulberry32, y su estado vive dentro del estado del juego.
4. `Math.random` está prohibido en `src/engine/`.
5. Misma semilla + mismas acciones = misma partida. El reto diario y la re-simulación de partidas en el servidor para validar el ranking dependen de esta regla.

### 3.4 Cartas de poder

1. Cada carta de poder es un objeto en `src/data/poderes.ts`.
2. El objeto reacciona al juego con hooks: `alIniciarRonda`, `alGritar`, `alMarcar`, `alCantar`, `modificarPuntos`, `alTerminarRonda` y `enTienda`.
3. Agregar una carta de poder es agregar un objeto. El motor no cambia.

### 3.5 Interfaz

1. Mobile-first: pantallas de 360 px de ancho, táctil y con botones grandes.
2. Al cantar se ve el desglose del cálculo: fichas × multiplicador.
3. La partida en curso se guarda en localStorage.

### 3.6 Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta el juego en la red local, para abrirlo desde el celular. |
| `npm test` | Corre las pruebas de Vitest. |
| `npm run typecheck` | Revisa los tipos con TypeScript. |
| `npm run build` | Revisa los tipos y genera `dist/`. |
| `npm run sim` | Corre el simulador. Acepta `partidas=N`, `semilla=N`, `estrategia=nombre`, `gritos=N`, `metas=a,b,…` y `json=archivo`. |

El deploy a GitHub Pages corre con `.github/workflows/deploy.yml` en cada push a `main`.

## 4. Reglas de trabajo

1. Cada fase arranca con un plan de implementación por pasos. El código empieza después del OK del dueño del proyecto.
2. Las pruebas de Vitest del motor van antes que la UI: puntuación, detección de patrones, hooks y determinismo por semilla.
3. Commits pequeños, con mensajes claros en español.
4. Si el simulador muestra que una regla v0 es aburrida o está rota, se avisa con datos y se propone el cambio. Ninguna regla v0 cambia sin avisar al dueño del proyecto.
5. Ética y legal:
   - Sin loot boxes pagadas, sin apuestas con dinero y sin premios con valor real.
   - Arte y textos originales. No se usan ilustraciones, tipografía ni la marca de Lotería Don Clemente.
   - Los nombres tradicionales de las cartas son provisionales. Si alguno se presta a estereotipos, se propone un reemplazo original.
6. Toda la UI va en español de México.

## 5. Roadmap

### 5.1 Fase 1: prototipo en gris

1. Una partida completa que se juega en el navegador: 8 rondas, tienda, 10 cartas de poder y 3 mejoras de patrón.
2. Arte provisional con emoji, texto y CSS, sin assets.
3. La partida en curso se guarda en localStorage.
4. Un simulador headless (script de Node) juega miles de partidas con una estrategia simple y reporta puntos por ronda, patrones por canto y porcentaje de victorias en cada ronda. Con él se ajusta el balance: la ronda 1 se gana más del 90 % de las veces y la ronda 8 es difícil sin una build buena.
5. Deploy a GitHub Pages con GitHub Actions, para compartir el link con 5 testers.
6. Fuera de la Fase 1: Firebase, login, backend, anuncios, compras, analítica, sonido y animaciones elaboradas.

La Fase 1 está terminada cuando:

1. `npm test` pasa.
2. El simulador corre y muestra su reporte.
3. Con `npm run dev` se juega una partida completa en el celular.

### 5.2 Fase 2

25 cartas de poder, 3 niveles de apuesta, reto diario con semilla por fecha y un resultado para compartir estilo Wordle, y PWA (aplicación web instalable que funciona sin conexión).

### 5.3 Fase 3

Pulido (animaciones, sonido y respuesta visual), un onboarding de 3 minutos y analítica de embudo y de retención al día 1 y al día 7 (D1/D7).

### 5.4 Fase 4

Lanzamiento en itch.io y CrazyGames, y medición.

### 5.5 Fase 5

1. Monetización honesta: desbloqueo del «juego completo» por 79 a 99 MXN, cosméticos de tabla y un anuncio con recompensa sólo para un reintento diario.
2. Guardado en la nube con Firebase Auth + Firestore: un documento por jugador.
3. Validación de compras y del ranking en Cloud Functions. Requiere el plan Blaze con alerta de presupuesto.
4. Empaquetado con Capacitor para Google Play.

Las fases 2 a 5 no se implementan en la Fase 1.
