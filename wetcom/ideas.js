// Buzón de ideas para FoX-MomEr, guardadas en Firestore (API REST, sin librerías).
(function () {
  const form = document.getElementById("form-idea");
  const campo = document.getElementById("idea");
  const boton = form.querySelector("button");
  const aviso = document.getElementById("aviso-idea");
  const lista = document.getElementById("lista-ideas");
  const cuenta = document.getElementById("cuenta");
  const vacia = document.getElementById("sin-ideas");
  const contar = () => { cuenta.textContent = campo.value.length + " / 200"; };
  campo.addEventListener("input", contar);

  // Tope por día y por navegador (se anota en el propio navegador).
  const TOPE = 5;
  const hoy = () => new Date().toLocaleDateString("es-AR");
  function enviadasHoy() {
    try {
      const dato = JSON.parse(localStorage.getItem("ideas-dia"));
      return dato && dato.dia === hoy() ? dato.n : 0;
    } catch (e) { return 0; }
  }
  function anotarEnvio() {
    try { localStorage.setItem("ideas-dia", JSON.stringify({ dia: hoy(), n: enviadasHoy() + 1 })); } catch (e) {}
  }
  const LLENO = "Ya mandaste tus " + TOPE + " ideas de hoy. Volvé mañana.";

  if (!FIREBASE.proyecto || !FIREBASE.clave) {
    campo.disabled = boton.disabled = true;
    aviso.textContent = "El buzón de ideas todavía no está conectado.";
    return;
  }

  const base = "projects/" + FIREBASE.proyecto + "/databases/(default)/documents";
  const url = ruta => "https://firestore.googleapis.com/v1/" + ruta + "key=" + encodeURIComponent(FIREBASE.clave);

  async function pedir(direccion, opciones) {
    const respuesta = await fetch(direccion, opciones);
    if (!respuesta.ok) throw new Error("Firestore " + respuesta.status);
    return respuesta.json();
  }

  function fila(texto, fecha) {
    const li = document.createElement("li");
    const p = document.createElement("p");
    p.textContent = texto; // nunca como HTML: lo escribe cualquiera
    const hora = document.createElement("time");
    hora.dateTime = fecha.toISOString();
    hora.textContent = fecha.toLocaleDateString("es-AR");
    li.append(p, hora);
    return li;
  }

  async function cargar() {
    try {
      const datos = await pedir(url(base + "/ideas?orderBy=fecha%20desc&pageSize=100&"));
      lista.replaceChildren(...(datos.documents || []).filter(d => esIdea(d.fields.texto.stringValue)).map(d =>
        fila(d.fields.texto.stringValue, new Date(d.fields.fecha.timestampValue))));
      vacia.hidden = lista.children.length > 0;
    } catch (e) {
      aviso.textContent = "No se pudo cargar la lista de ideas.";
    }
  }

  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    const texto = campo.value.trim();
    if (texto.length < 3) { aviso.textContent = "Escribí un poco más."; return; }
    if (!esIdea(texto)) { aviso.textContent = "Eso no parece una idea. Contanos qué le pondrías al juego."; return; }
    if (esCompleja(texto)) { aviso.textContent = "Esa idea es demasiado grande. Probá con una sola cosa, más simple."; return; }
    if (enviadasHoy() >= TOPE) { aviso.textContent = LLENO; return; }
    boton.disabled = true;
    aviso.textContent = "Enviando…";
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    try {
      await pedir(url(base + ":commit?"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ writes: [{
          update: { name: base + "/ideas/" + id, fields: { texto: { stringValue: texto } } },
          updateTransforms: [{ fieldPath: "fecha", setToServerValue: "REQUEST_TIME" }],
          currentDocument: { exists: false }
        }] })
      });
      lista.prepend(fila(texto, new Date()));
      vacia.hidden = true;
      campo.value = "";
      contar();
      anotarEnvio();
      const quedan = TOPE - enviadasHoy();
      aviso.textContent = quedan > 0 ? "¡Listo! Tu idea quedó anotada. Hoy te quedan " + quedan + "." : "¡Listo! Tu idea quedó anotada. " + LLENO;
    } catch (e) {
      aviso.textContent = "No se pudo enviar. Probá de nuevo.";
    }
    boton.disabled = false;
  });

  cargar();
})();
