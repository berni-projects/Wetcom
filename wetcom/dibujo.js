// Dibuja con Three.js cada escena dentro de su elemento [data-escena].
(function () {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("lienzo"), antialias: true });
  } catch (e) {
    return; // sin WebGL quedan los degradados de portal.css
  }
  document.body.classList.add("con-gl");
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));

  const DISTANCIA = 14;
  const camara = new THREE.PerspectiveCamera(40, 1, .1, 200);
  const hechas = []; // cada escena se arma la primera vez que se ve
  const raton = { x: 0, y: 0 }, suave = { x: 0, y: 0 };
  addEventListener("pointermove", e => {
    raton.x = e.clientX / innerWidth * 2 - 1;
    raton.y = 1 - e.clientY / innerHeight * 2;
  });
  const lienzo = renderer.domElement;
  let ancho = 0, alto = 0;

  function cuadro(ms) {
    if (ancho !== lienzo.clientWidth || alto !== lienzo.clientHeight) {
      ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
      renderer.setSize(ancho, alto, false);
    }
    suave.x += (raton.x - suave.x) * .06;
    suave.y += (raton.y - suave.y) * .06;
    const t = ms / 1000;
    const m = suave;

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    document.querySelectorAll("[data-escena]").forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= alto) return; // fuera de la vista
      const n = el.dataset.escena;
      const e = hechas[n] || (hechas[n] = ESCENAS[n]());

      // alto visible: en franjas angostas la cámara abre más para que entre todo
      const visible = 10 * Math.max(1, r.height / (2.4 * r.width));
      camara.aspect = r.width / r.height;
      camara.fov = 2 * Math.atan(visible / 2 / DISTANCIA) * 180 / Math.PI;
      // la cámara gira alrededor de la escena siguiendo al mouse
      const giro = m.x * .32, sube = m.y * .18 + (e.altura || 0) / DISTANCIA;
      camara.position.set(
        DISTANCIA * Math.sin(giro) * Math.cos(sube),
        DISTANCIA * Math.sin(sube),
        DISTANCIA * Math.cos(giro) * Math.cos(sube));
      camara.lookAt(0, 0, 0);
      camara.updateProjectionMatrix();

      e.animar(t, m, visible);
      renderer.setViewport(r.left, alto - r.bottom, r.width, r.height);
      renderer.setScissor(r.left, alto - r.bottom, r.width, r.height);
      renderer.render(e.scene, camara);
    });
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
