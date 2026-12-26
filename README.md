# Asfalto podrido

Juego 3D de carreras y combate de coches para el navegador, inspirado en los clásicos de los noventa. Se corre por las calles reales de Barcelona, Lleida, Granollers y Castellbisbal contra cinco rivales.

Se gana de tres formas: cruzando la meta en primer lugar tras 3 vueltas, destrozando a todos los rivales o no dejando a nadie en pie antes de que se agote el tiempo.

- **Dificultades:** Fácil, Normal, Difícil y Nightmare. En Difícil y Nightmare hay minas en la calzada, menos en la contrarreloj. En Nightmare es de noche y hay peatones y sangre realista. Contenido violento, solo para adultos.
- **Ciudades:** cada una tiene 3 misiones. Con 2 cumplidas se abre la siguiente. El progreso se guarda en el navegador.
- **Carrera:** el marcador muestra tu puesto, la distancia en segundos con el rival de delante y un mapa del circuito con los objetos por colores. Ir justo detrás de otro coche da rebufo.
- **Modos:** carrera, contrarreloj (contra tu mejor tiempo), supervivencia (oleadas sin meta) y persecución (escapar de la policía en 16 controles).
- **Campeonato:** cuatro carreras puntuables (10, 7, 5, 3, 2 y 1 puntos, y 1 más por rival destrozado) con el clima sorteado al empezar. Los rivales aprietan más en cada prueba. Los daños pasan de una a otra, y entre pruebas se repara y se cambian los neumáticos. Los tres primeros llegan a la final contra Don Cárter; quien la gana se queda con su coche.
- **Fantasma:** en contrarreloj puedes correr contra tu mejor recorrido o contra el del líder del mes.
- **Retos con premio:** tres por ciudad, además de las misiones. Dan puntos para la tienda y no hacen falta para abrir ciudades.
- **Hora del día:** la de cada ciudad, amanecer, mediodía, tarde, atardecer, noche o la hora real.
- **Clima:** seco, cambiante, lluvia, tormenta, viento, niebla, nieve, al azar o el que hace ahora en la ciudad. Cambia el agarre, la frenada y lo que se ve. La contrarreloj es siempre en seco y sin viento.
- **Neumáticos:** de serie, de seco, de lluvia y de nieve. Se compran una vez y sirven para todos los coches.
- **Rivales:** cada uno conduce y habla a su manera. Si destrozas a uno, se acuerda en la siguiente carrera.
- **Armas:** aceite, clavos y minas que caen detrás, y un cañón de impulso hacia delante. Se recogen en las cajas rojas y verdes. Los rivales también las usan.
- **Averías:** los golpes dañan cada rueda y el motor, y se nota al conducir hasta que se repara.
- **Atajos:** cada ciudad tiene entre uno y cuatro, marcados en verde en el mapa, con vallas que se rompen y una rampa.
- **Sucesos:** camión cisterna que deja fuego y explota, calle cortada con rampa y rival con recompensa. No salen en la contrarreloj ni en línea.
- **En línea:** carreras de 2 a 4 personas con un código de sala. Todos corren con el coche de serie.
- **Tienda:** los puntos de cada carrera se acumulan y sirven para comprar cuatro coches más y seis mejoras de tres niveles por coche: motor, ruedas, conducción, blindaje, armas y nitro.

## Controles

| Tecla | Acción |
|---|---|
| Flechas o WASD | Conducir |
| Espacio | Derrapar (girando). Atropellar derrapando da bonus |
| Mayúsculas o N | Nitro, si lo has comprado |
| E o Intro | Usar el arma |
| Q | Cambiar de arma |
| R | Reparar (cuesta puntos) |
| F | Volver al circuito |
| C | Cambiar de cámara |
| P o Esc | Pausa |
| M | Silenciar |

Con mando: gatillos para acelerar y frenar, joystick o cruceta a los lados para girar, A o RB derrapar, B nitro, X reparar, Y cámara, cruceta arriba usar el arma y abajo cambiarla, LB volver al circuito y Start pausa.

## Desarrollo

Sitio estático, sin compilación. Necesita un servidor local, porque los mapas se cargan con `fetch`:

    npx serve .

| Archivo | Contenido |
|---|---|
| `js/datos.js` | Coches, mejoras, precios, premios, rivales, dificultades, ciudades y misiones |
| `js/ruido.js` | Ruido procedural para suelo, fachadas, cielo, agua, humo y fuego |
| `js/normales.js` | Mapas de normales de fachadas, losetas, piedra, troncos y grietas |
| `js/destrozos.js` | Muebles que se rompen, cascotes, onda expansiva y marcas de bala |
| `js/ametralladora.js` | Ametralladora: balas, trazadoras, fogonazo y retroceso |
| `js/optica.js` | Reflejo del suelo mojado, niebla con volumen, enfoque y desenfoque por movimiento |
| `js/rebote.js` | Iluminación global: luz que rebota en fachadas y suelo, farolas y faros |
| `js/sombras.js` | Sombras suaves del sol, con penumbra según la distancia |
| `js/oclusion.js` | Oclusión ambiental: cielo visible en cada calle y huecos de los materiales |
| `js/rugosidad.js` | Mapas de rugosidad: qué brilla y qué es mate |
| `js/graficos.js` | Render, cielo, texturas, partículas y calcas |
| `js/mundo.js` | Construcción de las ciudades y monumentos |
| `js/calle.js` | Volumen de las fachadas, mobiliario urbano, cables y coches aparcados |
| `js/coches.js`, `js/gente.js` | Modelos de coches, zombis y peatones |
| `js/coches3d.js` | Carga los modelos de coche de `coches3d/`; si alguno falla, sale la carrocería de `js/coches.js` |
| `js/fisica.js` | Física con Rapier: suspensión, neumáticos, choques y daños |
| `js/clima.js` | Hora, cielo, lluvia, nieve, viento, agarre, neumáticos y tiempo real |
| `api/tiempo.js` | Consulta el tiempo actual a Open-Meteo y lo guarda 15 minutos |
| `js/efectos.js` | Piezas sueltas, turbo de derrape y repetición |
| `js/modos.js` | Modos de juego, frases y carácter de los rivales, policía |
| `js/entrada.js` | Mando, vibración y gráficos automáticos |
| `js/marcas.js`, `api/marcas.js` | Clasificación de contrarreloj: pantalla y servidor |
| `js/fotos.js` | Carga de las fotos de materiales y cielos; si fallan, se usan las texturas dibujadas |
| `js/fantasma.js` | Grabación, compresión y dibujo del fantasma de la contrarreloj |
| `js/minas.js` | Minas de los niveles difíciles: dónde salen, explosión y cómo las esquivan los rivales |
| `js/impacto.js` | Explosiones, quemaduras, polvo y hojas |
| `js/reflejos.js` | Reflejos de la calle en los coches, solo con gráficos altos |
| `js/barrio.js` | Grafitis, carteles, vallas publicitarias, parches del asfalto y árboles |
| `js/averias.js` | Daños por rueda y del motor |
| `js/armas.js` | Armas, cajas y trampas |
| `js/rivales.js` | Tácticas de los rivales |
| `js/trafico.js` | Coches que circulan, semáforos y palomas |
| `js/atajos.js` | Busca los atajos de cada ciudad y pone rampas y vallas |
| `js/eventos.js` | Cisterna, calle cortada y recompensa |
| `js/red.js`, `api/sala.js` | Carreras en línea: conexión entre navegadores y servidor que los presenta |
| `js/campeonato.js` | Calendario, puntos, reparaciones, jefe final y su pantalla |
| `js/juego.js` | Rivales, reglas, cámara y marcador |
| `js/menu.js` | Menús, tienda, configuración y teclado |
| `tools/coches.py` | Reduce el modelo «Car Concept» a `models/deportivo.bin` |
| `tools/coches3d.js`, `tools/coches3d.ps1` | Reducen los coches de carreras (GLB) y componen sus texturas |
| `tools/aparcados.js`, `tools/aparcados.ps1` | Lo mismo con los coches aparcados |
| `tools/mapas.py` | Genera `maps/*.json` desde OpenStreetMap |

## Despliegue en Vercel

Importa el repositorio con el framework «Other», sin comando de compilación. Cada push a `main` publica una versión nueva.

## Carreras en línea (opcional)

Usan la misma base de datos que la clasificación, solo para que los jugadores se encuentren: `api/sala.js` guarda el código de la sala dos horas y los datos de conexión de cada uno (incluida su IP) dos minutos. Después los navegadores hablan directamente entre sí por WebRTC, y el de quien crea la sala reparte los mensajes.

- Para averiguar su dirección, el navegador pregunta a los servidores STUN públicos de Google y Cloudflare.
- No hay servidor de reenvío (TURN), así que algunas redes de móvil o de empresa no podrán conectarse.
- Cada jugador manda sobre su propio coche. No hay control de trampas: está pensado para jugar con conocidos.

## Clasificación de contrarreloj (opcional)

Sin base de datos, el juego la oculta y todo lo demás funciona igual. Para activarla, en el proyecto de Vercel: **Storage** → **Upstash** → **Redis**, plan gratuito, conectar al proyecto y volver a desplegar. `api/marcas.js` lee `KV_REST_API_URL` y `KV_REST_API_TOKEN`.

- Guarda el apodo, el tiempo, un resumen de un código al azar del navegador y, de los diez primeros de cada ciudad, el recorrido comprimido (unos 8 KB). Caduca a los 62 días y cada persona puede borrar lo suyo.
- El servidor rechaza tiempos imposibles, pero no puede comprobar que la carrera se haya jugado de verdad.
- Para quitar un apodo a mano, borra su entrada en `asfalto:crono:AAAA-MM:ciudad` y en la misma clave acabada en `:apodos`.
- Pruebas: `node --test tests/marcas.test.js tests/tiempo.test.js tests/sala.test.js`.

## Licencias de terceros

- Tiempo real: [Open-Meteo](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Su servicio gratuito es solo para uso no comercial.
- Mapas: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Deportivos: a partir de [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), de Khronos Group y Unity Fan, licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplificado, deformado y repintado.
- `coches3d/`: coches de carreras de [Daniel Zhabotinsky](https://sketchfab.com/DanielZhabotinsky) y coches aparcados de [Comrade1280](https://sketchfab.com/comrade1280), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reducidos y repintados; la lista completa está en `coches3d/LICENCIA.txt`.
- `modelos/`: personas y movimientos de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licencia MIT (texto en `modelos/LICENCIA.txt`), reducidos. `gente.bin` lleva las mallas y las posturas; los `.jpg`, la ropa y las caras. Los dibuja `js/modelos.js`; si no cargan, salen los muñecos de `js/gente.js`.
- `textures/`: fotos de [Poly Haven](https://polyhaven.com), CC0, reducidas: `asphalt_04`, `concrete_pavement`, `red_bricks_04`, `painted_plaster_wall`, `leafy_grass`, `clay_roof_tiles_02` y los cielos `kloofendal_48d_partly_cloudy_puresky`, `qwantani_late_afternoon_puresky`, `belfast_sunset_puresky`, `qwantani_sunrise_puresky` y `kloofendal_overcast_puresky`.
- `sounds/derrape.mp3`: [Car tire squeal skid loop](https://opengameart.org/content/car-tire-squeal-skid-loop), de Tom Haigh (audible-edge), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). `sounds/risas.mp3`: [Maniacal Laughter Pack 1](https://opengameart.org/content/maniacal-laughter-pack-1), de AuraVoice, CC0.
- `vendor/`: three.js r128 (MIT) y Rapier 0.21.0 (Apache 2.0).
