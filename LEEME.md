# WETCOM STUDIOS

- `index.html` es la portada, el buzón de ideas y la biblioteca.
- Los juegos se añaden en la lista `JUEGOS`, al principio de `wetcom/portal.js`.
- Las escenas 3D (seis letras y un fondo por juego) están en `wetcom/escenas.js`, y `wetcom/dibujo.js` mueve la cámara.
- Three.js está incluido en `wetcom/vendor/`.

## Buzón de ideas (FoX-MomEr)

Para conectarlo, una sola vez:

1. En https://console.firebase.google.com creá un proyecto.
2. Creá una base de datos **Firestore** (modo producción, con el nombre `(default)`).
3. En la pestaña **Reglas** de Firestore pegá el contenido de `firestore.rules` y tocá **Publicar**.
4. En **Configuración del proyecto** registrá una app web y copiá `projectId` y `apiKey`
   en `wetcom/firebase-config.js`.

Las ideas quedan en la colección `ideas` y se ven en la web (las últimas 100).
Para borrar una, hacelo desde la consola de Firebase.

- FoX-MomEr está en `foxmomer/` (usa el Three.js de `wetcom/vendor/`). El filtro de ideas está en `wetcom/filtro.js`.
