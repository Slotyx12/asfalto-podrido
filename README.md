# Asfalto podrido

Juego 3D de carreras y combate de coches para el navegador, inspirado en los clásicos de los noventa. Se corre por las calles reales de Castellbisbal, Granollers, Lleida y Barcelona contra cinco rivales.

Se gana de tres formas: completando 3 vueltas, destrozando a todos los rivales o no dejando a nadie en pie antes de que se agote el tiempo.

- **Dificultades:** Fácil, Normal, Difícil y Nightmare. En Nightmare es de noche y hay peatones y sangre realista. Contenido violento, solo para adultos.
- **Ciudades:** cada una tiene 3 misiones. Con 2 cumplidas se abre la siguiente. El progreso se guarda en el navegador.

## Controles

| Tecla | Acción |
|---|---|
| Flechas o WASD | Conducir |
| Espacio | Derrapar |
| R | Reparar (cuesta puntos) |
| F | Volver al circuito |
| C | Cambiar de cámara |
| P o Esc | Pausa |
| M | Silenciar |

## Desarrollo

Sitio estático, sin compilación. Necesita un servidor local, porque los mapas se cargan con `fetch`:

    npx serve .

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Coches, rivales, dificultades, ciudades y misiones |
| `js/graficos.js` | Render, cielo, texturas, partículas y calcas |
| `js/mundo.js` | Construcción de las ciudades y monumentos |
| `js/coches.js`, `js/gente.js` | Modelos de coches, zombis y peatones |
| `js/juego.js` | Física, rivales y reglas |
| `js/menu.js` | Menús, configuración y teclado |
| `tools/mapas.py` | Genera `maps/*.json` desde OpenStreetMap |

## Despliegue en Vercel

Importa el repositorio con el framework «Other», sin comando de compilación. Cada push a `main` publica una versión nueva.

## Licencias de terceros

- Mapas: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- `vendor/`: three.js r128, licencia MIT.
