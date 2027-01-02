// Votación del póster de DROWNED. Los votos se guardan en Firestore (API REST, sin librerías).
// Si cambiás esta lista, cambiá también la de firestore.rules.
const POSTERS = [
  { id: "azulejos", nombre: "Azulejos", alt: "Una puerta oscura en una pared de azulejos y una figura amarilla hundiéndose en el agua." },
  { id: "amarillo", nombre: "Amarillo", alt: "Fondo amarillo, un clavadista y una figura que se hunde en agua negra." },
  { id: "mosaico", nombre: "Mosaico", alt: "Mosaico antiguo de un nadador bajo el agua con guarda griega." },
  { id: "pintura", nombre: "Pintura", alt: "Pintura de una silueta que se asoma sobre una figura naranja que se hunde." }
];

(function () {
  const form = document.getElementById("votacion");
  const grilla = document.getElementById("posters");
  const boton = document.getElementById("votar");
  const aviso = document.getElementById("aviso");
  const visor = document.getElementById("visor");
  const visorImg = document.getElementById("visor-img");
  const visorNombre = document.getElementById("visor-nombre");
  const visorElegir = document.getElementById("visor-elegir");

  const COLECCION = "votos_drowned";
  const base = "projects/" + FIREBASE.proyecto + "/databases/(default)/documents";
  const url = ruta => "https://firestore.googleapis.com/v1/" + ruta + "?key=" + encodeURIComponent(FIREBASE.clave);

  let elegido = null;  // póster marcado
  let votado = null;   // póster ya votado desde este navegador
  let enviando = false;
  let enVisor = 0;

  // ── Lo que recuerda el navegador ──
  const leer = clave => { try { return localStorage.getItem(clave); } catch (e) { return null; } };
  const anotar = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch (e) {} };
  let votante = leer("drowned-votante");
  if (!votante) {
    votante = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    anotar("drowned-votante", votante);
  }

  // ── Tarjetas ──
  function crear(tag, clase, texto) {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }

  const tarjetas = POSTERS.map((poster, i) => {
    const tarjeta = crear("article", "poster");

    const ver = crear("button", "ver");
    ver.type = "button";
    ver.setAttribute("aria-label", "Ver en grande: " + poster.nombre);
    const img = crear("img");
    img.src = "imagenes/votacion/" + poster.id + ".jpg";
    img.alt = poster.alt;
    img.width = 640;
    img.height = 960;
    ver.append(img, crear("span", "lupa", "Ampliar"));
    ver.addEventListener("click", () => { mostrar(i); visor.showModal(); });

    const opcion = crear("label", "opcion");
    const radio = crear("input");
    radio.type = "radio";
    radio.name = "poster";
    radio.value = poster.id;
    radio.addEventListener("change", () => elegir(poster.id));
    opcion.append(radio, crear("span", "nombre", poster.nombre));

    const resultado = crear("div", "resultado");
    const pista = crear("div", "pista");
    const relleno = crear("div", "relleno");
    pista.append(relleno);
    const cifra = crear("p", "cifra");
    resultado.append(pista, cifra);
    resultado.hidden = true;

    tarjeta.append(ver, opcion, resultado);
    grilla.append(tarjeta);
    return { tarjeta, radio, resultado, relleno, cifra };
  });

  // ── Elegir ──
  function elegir(id) {
    if (votado || enviando) return;
    elegido = id;
    POSTERS.forEach((p, i) => {
      tarjetas[i].radio.checked = p.id === id;
      tarjetas[i].tarjeta.classList.toggle("elegido", p.id === id);
    });
    boton.disabled = false;
    aviso.textContent = "Elegiste «" + POSTERS.find(p => p.id === id).nombre + "». Se vota una sola vez.";
  }

  // ── Visor ──
  function mostrar(i) {
    enVisor = (i + POSTERS.length) % POSTERS.length;
    const poster = POSTERS[enVisor];
    visorImg.src = "imagenes/votacion/" + poster.id + "-grande.jpg";
    visorImg.alt = poster.alt;
    visorNombre.textContent = poster.nombre;
    visorElegir.hidden = Boolean(votado);
  }
  visor.querySelector(".cerrar").addEventListener("click", () => visor.close());
  visor.querySelectorAll(".flecha").forEach(f =>
    f.addEventListener("click", () => mostrar(enVisor + Number(f.dataset.paso))));
  visor.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") mostrar(enVisor - 1);
    if (e.key === "ArrowRight") mostrar(enVisor + 1);
  });
  visor.addEventListener("click", e => { if (e.target === visor) visor.close(); }); // clic afuera
  visorElegir.addEventListener("click", () => { elegir(POSTERS[enVisor].id); visor.close(); });

  // ── Firestore ──
  async function pedir(direccion, cuerpo) {
    const respuesta = await fetch(direccion, cuerpo && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo)
    });
    if (!respuesta.ok) {
      const error = new Error("Firestore " + respuesta.status);
      error.status = respuesta.status;
      throw error;
    }
    return respuesta.json();
  }

  async function contar(id) {
    const datos = await pedir(url(base + ":runAggregationQuery"), {
      structuredAggregationQuery: {
        structuredQuery: {
          from: [{ collectionId: COLECCION }],
          where: { fieldFilter: { field: { fieldPath: "poster" }, op: "EQUAL", value: { stringValue: id } } }
        },
        aggregations: [{ alias: "n", count: {} }]
      }
    });
    return Number(datos[0].result.aggregateFields.n.integerValue);
  }

  // Devuelve el póster que ya votó este navegador según la base, o null.
  async function votoGuardado() {
    try {
      const doc = await pedir(url(base + "/" + COLECCION + "/" + votante));
      return doc.fields.poster.stringValue;
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }

  // ── Resultados: solo se ven después de votar ──
  function cerrarVotacion(id) {
    votado = id;
    anotar("drowned-voto", id);
    form.classList.add("votado");
    boton.hidden = true;
    POSTERS.forEach((p, i) => {
      const t = tarjetas[i];
      t.radio.checked = p.id === id;
      t.radio.disabled = true;
      t.tarjeta.classList.toggle("elegido", p.id === id);
    });
  }

  async function verResultados() {
    aviso.textContent = "Contando votos…";
    try {
      const votos = await Promise.all(POSTERS.map(p => contar(p.id)));
      const total = votos.reduce((a, b) => a + b, 0);
      const maximo = Math.max(...votos);
      votos.forEach((n, i) => {
        const t = tarjetas[i];
        const parte = total ? Math.round(n * 100 / total) : 0;
        t.resultado.hidden = false;
        t.tarjeta.classList.toggle("lider", total > 0 && n === maximo);
        t.cifra.textContent = parte + "% · " + n + (n === 1 ? " voto" : " votos");
        requestAnimationFrame(() => { t.relleno.style.width = parte + "%"; });
      });
      aviso.textContent = "¡Gracias por votar! Van " + total + (total === 1 ? " voto." : " votos.");
    } catch (e) {
      aviso.textContent = "Tu voto quedó guardado, pero no se pudo cargar el recuento. Recargá la página.";
    }
  }

  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (!elegido || votado || enviando) return;
    enviando = true;
    boton.disabled = true;
    aviso.textContent = "Enviando tu voto…";
    const id = elegido;
    try {
      await pedir(url(base + ":commit"), { writes: [{
        update: { name: base + "/" + COLECCION + "/" + votante, fields: { poster: { stringValue: id } } },
        updateTransforms: [{ fieldPath: "fecha", setToServerValue: "REQUEST_TIME" }],
        currentDocument: { exists: false }
      }] });
      cerrarVotacion(id);
      await verResultados();
    } catch (e) {
      // puede que ya hubiera votado (por ejemplo, desde otra pestaña)
      const previo = await votoGuardado().catch(() => null);
      if (previo) {
        cerrarVotacion(previo);
        await verResultados();
      } else {
        boton.disabled = false;
        aviso.textContent = "No se pudo enviar el voto. Probá de nuevo.";
      }
    }
    enviando = false;
  });

  const anterior = leer("drowned-voto");
  if (POSTERS.some(p => p.id === anterior)) {
    cerrarVotacion(anterior);
    verResultados();
  }
})();
