# Asfalto podrido

Juego 3D de carreras y combate de coches para el navegador, inspirado en los clásicos de los noventa. Se corre por las calles reales de Castellbisbal, Granollers, Lleida y Barcelona contra cinco rivales.

Se gana de tres formas: cruzando la meta en primer lugar tras 3 vueltas, destrozando a todos los rivales o no dejando a nadie en pie antes de que se agote el tiempo.

- **Dificultades:** Fácil, Normal, Difícil y Nightmare. En Nightmare es de noche y hay peatones y sangre realista. Contenido violento, solo para adultos.
- **Ciudades:** cada una tiene 3 misiones. Con 2 cumplidas se abre la siguiente. El progreso se guarda en el navegador.
- **Carrera:** el marcador muestra tu puesto, la distancia en segundos con el rival de delante y un mapa del circuito con los objetos por colores. Ir justo detrás de otro coche da rebufo.
- **Tienda:** los puntos de cada carrera se acumulan y sirven para comprar cuatro coches más y seis mejoras de tres niveles por coche: motor, ruedas, conducción, blindaje, armas y nitro.

## Controles

| Tecla | Acción |
|---|---|
| Flechas o WASD | Conducir |
| Espacio | Derrapar (girando). Atropellar derrapando da bonus |
| Mayúsculas o N | Nitro, si lo has comprado |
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
| `js/datos.js` | Coches, mejoras, precios, premios, rivales, dificultades, ciudades y misiones |
| `js/graficos.js` | Render, cielo, texturas, partículas y calcas |
| `js/mundo.js` | Construcción de las ciudades y monumentos |
| `js/coches.js`, `js/gente.js` | Modelos de coches, zombis y peatones |
| `js/fisica.js` | Física con Rapier: suspensión, neumáticos, choques y daños |
| `js/juego.js` | Rivales, reglas, cámara y marcador |
| `js/menu.js` | Menús, tienda, configuración y teclado |
| `tools/coches.py` | Reduce el modelo «Car Concept» a `models/deportivo.bin` |
| `tools/mapas.py` | Genera `maps/*.json` desde OpenStreetMap |

## Despliegue en Vercel

Importa el repositorio con el framework «Other», sin comando de compilación. Cada push a `main` publica una versión nueva.

## Licencias de terceros

- Mapas: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Deportivos: a partir de [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), de Khronos Group y Unity Fan, licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplificado, deformado y repintado.
- `sounds/derrape.mp3`: [Car tire squeal skid loop](https://opengameart.org/content/car-tire-squeal-skid-loop), de Tom Haigh (audible-edge), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). `sounds/risas.mp3`: [Maniacal Laughter Pack 1](https://opengameart.org/content/maniacal-laughter-pack-1), de AuraVoice, CC0.
- `vendor/`: three.js r128 (MIT) y Rapier 0.21.0 (Apache 2.0).
