# Asfalto podrido

Juego 3D de carreras y combate de coches para el navegador, inspirado en los clásicos de los noventa. Conduces por una ciudad llena de zombis contra cinco rivales.

Se gana de tres formas: completando 3 vueltas, destrozando a todos los rivales o acabando con los 120 zombis antes de que se agote el tiempo.

## Controles

| Tecla | Acción |
|---|---|
| Flechas o WASD | Conducir |
| Espacio | Derrapar |
| R | Reparar (cuesta puntos) |
| F | Salir de un atasco |
| C | Cambiar de cámara |
| P o Esc | Pausa |
| M | Sonido |

En pantallas táctiles aparecen botones.

## Desarrollo

Es un sitio estático, sin compilación ni dependencias que instalar. Para probarlo:

    npx serve .

Todo el juego está en `index.html`. Coches, rivales, circuito y tiempos se cambian en el bloque «ajustes». `vendor/` contiene three.js r128 (licencia MIT).

## Despliegue en Vercel

Importa el repositorio con la opción «Other» como framework, sin comando de compilación y con la raíz como carpeta de salida. Cada push a la rama principal publica una versión nueva.
