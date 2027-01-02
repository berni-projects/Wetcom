# WETCOM STUDIOS

- `index.html` es la portada y la biblioteca.
- Los juegos se añaden en la lista `JUEGOS`, al principio de `wetcom/portal.js`.
- Las escenas 3D (seis letras y un fondo por juego) están en `wetcom/escenas.js`, y `wetcom/dibujo.js` mueve la cámara.
- Three.js está incluido en `wetcom/vendor/`.

## Votación del póster de DROWNED

La página es `votacion.html`. Los pósters optimizados están en `imagenes/votacion/`.

Para activar el guardado de votos (una sola vez): en la consola de Firebase, proyecto `foxmomer`,
**Firestore → Reglas**, pegá el contenido de `firestore.rules` y tocá **Publicar**.

Los votos quedan en la colección `votos_drowned`. Es un voto por navegador: alguien que borre
sus datos o use otro dispositivo puede volver a votar.
