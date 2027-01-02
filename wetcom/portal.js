// ── TUS JUEGOS ─────────────────────────────────────────────
// Para añadir uno: copiá un bloque y cambiá los datos.
//   zona:   "terror", "ficcion" o "deporte"
//   escena: fondo al pasar el mouse. 0 a 5 = las de las letras · 6 DROWNED · 7 NINPHADORAH · 8 F0 GRAND PRIX
//   url:    dirección del juego. Vacía = todavía sin enlace.
const JUEGOS = [
  { titulo: "DROWNED", zona: "terror", escena: 6, url: "https://poolrooms.wetcom.ar/", imagen: "imagenes/drowned.jpg", poster: true,
    texto: "Un complejo acuático sin dirección. Recuperá las cintas y cuidá el aire." },
  { titulo: "HAPPYHEAD", zona: "terror", escena: 1, url: "https://hh.wetcom.ar/", imagen: "imagenes/hh.jpg?v=2", poster: true,
    texto: "Sonríe. Ya no duele. Sobreviví a la infección de 1977 y llegá al refugio. Solo para mayores de 18." },
  { titulo: "NINPHADORAH", zona: "ficcion", escena: 7, url: "https://ninphadorah.wetcom.ar/", imagen: "imagenes/ninphadorah.jpg?v=2", poster: true,
    texto: "Una odisea entre mundos: veintitrés planetas, cuatro dimensiones y un infinito." },
  { titulo: "F0 GRAND PRIX", zona: "deporte", escena: 8, url: "https://fgp.wetcom.ar/", imagen: "imagenes/fgp.jpg",
    texto: "Elegí escudería y corré por copas de todo el mundo. Carrera rápida, modo historia y dos jugadores." },
  { titulo: "SKY PAULS", zona: "deporte", escena: 5, url: "https://sp.wetcom.ar/", imagen: "imagenes/sp.jpg?v=2", poster: true,
    texto: "Parkour y caída libre en primera persona, hasta 12 jugadores. Se juega en computadora, con teclado y mouse." }
];

// ── Tarjetas ──
function crear(tag, clase, texto) {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

JUEGOS.forEach(juego => {
  const zona = document.getElementById(juego.zona);
  const tarjeta = crear(juego.url ? "a" : "div", "tarjeta");
  if (juego.url) {
    tarjeta.href = juego.url;
  } else {
    tarjeta.tabIndex = 0;
  }
  if (juego.imagen) {
    const img = crear("img");
    img.src = juego.imagen;
    img.alt = "";
    if (juego.poster) img.className = "poster"; // vertical: se muestra entero
    tarjeta.append(img);
  }
  tarjeta.append(
    crear("h3", "", juego.titulo),
    crear("p", "", juego.texto),
    crear("span", "accion", juego.url ? "Jugar ▶" : "Próximamente")
  );
  // al pasar por la tarjeta, el fondo de la zona cambia a su escena
  const poner = () => { zona.dataset.escena = juego.escena; };
  const volver = () => { zona.dataset.escena = zona.dataset.base; };
  tarjeta.addEventListener("pointerenter", poner);
  tarjeta.addEventListener("focus", poner);
  tarjeta.addEventListener("pointerleave", volver);
  tarjeta.addEventListener("blur", volver);
  zona.querySelector(".tarjetas").append(tarjeta);
});

