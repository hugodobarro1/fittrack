# Formato de un plan

Un plan es un JSON con cambios de menú o de entreno. Se convierte en un enlace, se abre en el móvil, se lee qué cambia y se acepta. El contenido va detrás de la almohadilla, así que nunca llega al servidor. **Los planes reales no se guardan en este repositorio, que es público.**

```
node scripts/plan-enlace.mjs plan.json
```

Se ve por apartados, con la semana en una lista y lo que cambia en negro. Si abre el enlace en un navegador que no está unido a la casa, la app ofrece copiarlo para pegarlo en la app.

Lo más cómodo es que llegue solo. `plan-envia.mjs` lo firma y lo deja en Hoy, a la espera de un sí, y manda un aviso al móvil si los tiene puestos. Hace falta la llave privada, que no está en el repositorio.

```
node scripts/plan-envia.mjs plan.json llave.pem
```

También se puede pegar el JSON en Ajustes, Tu equipo, Planes, Pegar un plan. Solo hace falta incluir los apartados que cambian. Al aplicarlo, los días que quedan se rehacen con lo nuevo y lo ya comido no se toca.

| Apartado | Qué lleva |
|---|---|
| `titulo` | Obligatorio |
| `de`, `porque`, `nota` | Quién lo manda, el motivo, y un aviso opcional que sale en Hoy |
| `perfil` | `edad, altura, peso, meta, semanas, actividad` |
| `horario` | `despertar, dormir, Desayuno, Comida, Merienda, Cena, entreno, cocina, cocinaFinde` (`"HH:MM"`), `diasEntreno` (fuerza), `diasCinta`, `diasCocina` (0 = lunes) |
| `gustos` | `no` (alimentos), `alergias`, `fav`, `vetadas` (platos) |
| `nutricion` | `kcal`, `prot`, `metas: [{ id, n, min o max, ideal }]`, `semana`, `semanasSinAjuste` (la app no propone cambiar kcal con los pesajes de esas primeras semanas), `cinturaMax` (en cm: si se alcanza, no propone subirlas), `ritmo` y `cinturaSube` (abajo), `arranque` (abajo), `antesFuerza` (texto corto junto al entreno los días de fuerza) |
| `recetas` | `{ id: plato }`; `null` quita uno propio |
| `menu` | `{ "2027-01-04": { Comida: "id" } }` para días sueltos |
| `entreno` | `sesiones, fases, ejercicios, fase, notas, dias, cinta, metas, arranque`. Cada uno sustituye entero al anterior |
| `memoria` | Lo que cada uno del equipo de la app debe tener siempre presente: `{ todos, nutricion, entreno, taller: ["Una frase"] }`. Hasta 12 frases por grupo, de 300 letras como mucho. Sustituye a lo que ese grupo tuviera de un plan anterior; lo que él ha contado no se toca |
| `suplementos` | `{ creatina: { on: true } }` (creatina, omega3, magnesio, vitd) |

## Comida

`nutricion.semana` fija el menú semanal: `{ "0": { "Comida": "lentejas", "Cena": "pizza" } }`. Con una lista de platos en lugar de uno, se alternan por semanas. Lo que no se fija lo elige la app.

`nutricion.ritmo` es el ritmo al que debe subir de peso y cuánto se corrige: `{ "min": 0.1, "max": 0.3, "paso": 100 }`, en kg por semana y kcal al día. Con cuatro pesajes o más en al menos dos semanas, si va por debajo de `min` la app propone sumar `paso`; por encima de `max`, quitarlo; dentro (los extremos incluidos), nada. Solo cuenta mientras le falte peso por ganar. Al llegar al objetivo, o sin `ritmo`, la propuesta sale de `peso`, `meta` y `semanas` del perfil. Entre un cambio y el siguiente pasan 14 días, y nunca se baja de 1500 kcal.

`nutricion.cinturaSube` frena las subidas si la cintura crece deprisa: `{ "cm": 2, "dias": 60 }`. Compara la última medida con las de esos días que tengan al menos 14 de diferencia. Va aparte de `cinturaMax`, que es un tope fijo.

`nutricion.arranque` reduce cantidades las primeras semanas: `[{ dicho: "Media ración de desayuno.", media: ["plato"], sin: { "otro": ["pan"] }, salvo: ["lentejas"] }]`, una entrada por semana. En un plato de tanda, la media ración es del táper y lo de `dia` va entero. Los días que toca un plato de `salvo`, `sin` no quita nada. Cuenta desde su primer día y se salta las pausas. La compra, el congelador y las kcal del día ya lo tienen en cuenta; al acabarse la lista, ración entera.

El plan se compara con lo que ya hay: él ve y aplica solo la diferencia, así que se puede mandar entero sin miedo.

Un plato: `{ n, slot, min, ing, pasos, tipo }`, con gramos en crudo por ración.

- `slot`: Desayuno, Comida, Merienda o Cena.
- `tanda`: raciones que salen de una vez. Lo que sobra va al congelador. Sin `tanda` se cocina en el momento.
- `dia`: ingredientes que se hacen el mismo día aunque el resto sea de tanda (arroz, pasta).
- `vispera`, `remojo`: texto del aviso de la noche anterior.
- `tipo`: legumbre, pescado, azul, ensalada, carne, roja, huevo. Cuenta para las metas.

Los alimentos y sus valores están en `src/data/alimentos.js`; los platos de serie en `src/data/recetas.js`. La app ajusta la parte no cocinada en tanda para llegar a las kcal del día.

## Entreno

- `sesiones`: `{ "Pecho, dominadas y pierna": ["Dominadas", { n, series, reps: [8, 12], pausa, nota, fallo, sube, junto, en }] }`. `series` es una lista de `normal`, `aprox`, `dura`, `tope` (al fallo) o `baja` (seguir con menos peso sin descansar; no cuenta para subir de peso). `en` cambia algo solo en una fase: `{ construir: { series: [...] } }`. `fallo: true` convierte las series duras en series al fallo. `junto: true` lo une con el ejercicio de debajo: se alternan y se descansa al acabar la vuelta.
- `fases`: `{ id: { n, series, reps, pausa, min, lema, dura, ultimo } }`. `dura` es el número de sesiones hechas para pasar a la siguiente. `ultimo` cambia el último ejercicio de cada sesión.
- En una fase, `puestos: [4, 4, 3, 3, 2]` da el número de series según el orden del ejercicio (el último valor vale para el resto). `confirma: "texto"` hace que la app pregunte antes de empezarla; mientras tanto se sigue en la anterior.
- `metas`: `[{ n: "10 dominadas", ejercicio: "Dominadas", reps: 10 }, { n, peso: 80 }, { n, cinta: 20 }, { n, semana: 5 }]`. Con `kg` en lugar de `reps` cuenta el peso. `cinta` son minutos seguidos y `semana`, sesiones por semana.
- `arranque`: con qué kg empezar la primera vez, `{ "Press mancuernas": 10 }`. Es el peso por mano, el total contando la barra o el de la única mancuerna, según el ejercicio. En cuanto hay una sesión hecha, mandan sus marcas.
- `ejercicios`: nuevos, `{ "Nombre": { muscle, cues: [], bw } }`.
- `dias`: excepciones a los días fijos, `{ "2027-01-02": true, "2027-01-01": false }`. `true` es fuerza y `false` es descanso, también de cinta.
- `cinta`: `{ calienta, suave, andar, trotar, pasos: [{ dura, rondas, corre, anda }], extra }`. Minutos y km/h. `dura` es el número de cintas hechas para pasar al siguiente escalón. `extra` es un texto por fase de fuerza para después de la cinta.
- `fijo: true` en un ejercicio deja las repeticiones quietas en lugar de subirlas.

Los de serie van en `src/data/ejercicios.js`. Hay además una biblioteca de más de 200, `src/data/catalogo.js`: sus nombres valen tal cual en `sesiones` y `arranque`, sin definirlos en `ejercicios`. Se buscan con la herramienta `mira`, `que: "ejercicios"` y `busca`.

Sus rutinas (`rutina/ID`) son suyas y van aparte: un plan no las toca, y lo que hace con ellas no cuenta para las fases ni para qué sesión toca.
