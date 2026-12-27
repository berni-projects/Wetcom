// Las seis escenas en Three.js.
// Letras de la portada: 0 W magia · 1 E zombis · 2 T ilusionista · 3 C espacio · 4 O rostro · 5 M carreras
// Fondos de los juegos:  6 DROWNED · 7 NINPHADORAH · 8 F0 GRAND PRIX
// Medidas: se ven 10 unidades de alto y lo importante va en |x| < 2.
// Cada escena devuelve { scene, base:[x,y,z del punto que mira], altura, animar(t, raton, altoVisible) }
(function () {
  const T = THREE;
  let semilla = 7;
  const azar = (a = 0, b = 1) => { semilla = (semilla * 16807) % 2147483647; return a + (b - a) * semilla / 2147483647; };

  // ── ayudas ──
  const mate = (color, extra) => new T.MeshLambertMaterial(Object.assign({ color }, extra));
  const liso = (color, extra) => new T.MeshBasicMaterial(Object.assign({ color }, extra));
  function malla(padre, geo, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); padre.add(m); return m;
  }
  const caja = (p, w, h, d, mat, x, y, z) => malla(p, new T.BoxGeometry(w, h, d), mat, x, y, z);
  const bola = (p, r, mat, x, y, z) => malla(p, new T.SphereGeometry(r, 32, 24), mat, x, y, z);
  const cil = (p, r1, r2, h, mat, x, y, z) => malla(p, new T.CylinderGeometry(r1, r2, h, 24), mat, x, y, z);
  // cápsula entre dos puntos (brazos, piernas)
  function hueso(p, a, b, r, mat) {
    const va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va);
    const m = malla(p, new T.CapsuleGeometry(r, d.length(), 6, 12), mat);
    m.position.copy(va.add(vb).multiplyScalar(.5));
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  const tubo = (p, puntos, r, mat) => malla(p, new T.TubeGeometry(
    new T.CatmullRomCurve3(puntos.map(v => new T.Vector3(...v))), 40, r, 8), mat);

  function textura(w, h, pintar) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    pintar(c.getContext("2d"), w, h);
    return new T.CanvasTexture(c);
  }
  function degradado(paradas) {
    return textura(4, 256, (g) => {
      const d = g.createLinearGradient(0, 0, 0, 256);
      paradas.forEach(([p, c]) => d.addColorStop(p, c));
      g.fillStyle = d; g.fillRect(0, 0, 4, 256);
    });
  }
  const halo = textura(128, 128, (g) => {
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(.3, "rgba(255,255,255,.45)"); d.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  });
  function brillo(p, color, tam, x, y, z, opacidad = 1) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: halo, color, opacity: opacidad, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(tam, tam, 1); s.position.set(x, y, z); p.add(s); return s;
  }
  function nube(p, n, color, tam, rx, ry, z0, z1) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([azar(-rx, rx), azar(-ry, ry), azar(z0, z1)], i * 3);
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ map: halo, color, size: tam, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    p.add(pts);
    // mueve las partículas y las hace reaparecer por el otro lado
    pts.mover = (vx, vy, dt) => {
      for (let i = 0; i < n; i++) {
        pos[i * 3] += vx * dt; pos[i * 3 + 1] += vy * dt;
        if (pos[i * 3 + 1] > ry) pos[i * 3 + 1] -= 2 * ry;
        if (pos[i * 3 + 1] < -ry) pos[i * 3 + 1] += 2 * ry;
        if (pos[i * 3] > rx) pos[i * 3] -= 2 * rx;
      }
      geo.attributes.position.needsUpdate = true;
    };
    return pts;
  }
  const paso = () => { let antes = 0; return t => { const d = Math.min(t - antes, .05); antes = t; return Math.max(d, 0); }; };

  // ── W: biblioteca mágica ──
  function magia() {
    const s = new T.Scene(), dt = paso();
    s.background = degradado([[0, "#0a0718"], [1, "#1d0f08"]]);
    s.fog = new T.Fog(0x0d0810, 18, 46);
    s.add(new T.AmbientLight(0x9a7f66, .75));
    const luz = new T.PointLight(0xffb45a, 1.1, 30); luz.position.set(0, 2, 2); s.add(luz);

    const piso = textura(256, 256, g => {
      for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(24,45%,${azar(9, 16)}%)`; g.fillRect(i * 32, 0, 31, 256); }
    });
    piso.wrapS = piso.wrapT = T.RepeatWrapping; piso.repeat.set(8, 8);
    malla(s, new T.PlaneGeometry(60, 60), mate(0xffffff, { map: piso }), 0, -4.5, -12).rotation.x = -Math.PI / 2;

    // estanterías: pasillo central y más filas a los costados
    const madera = mate(0x2a170a), libros = [];
    [-13, -8, -3.3, 3.3, 8, 13].forEach(x => {
      const lado = Math.sign(x);
      for (let y = -4.4; y < 7; y += 1.5) {
        caja(s, 1, .12, 30, madera, x + lado * .4, y, -9);
        for (let z = 5; z > -23; z -= .34) libros.push([x, y + .06, z, azar(.8, 1.3), azar(.2, .31)]);
      }
      for (let z = 6; z > -25; z -= 5) caja(s, 1.1, 13, .22, madera, x + lado * .4, 1.3, z);
    });
    const inst = new T.InstancedMesh(new T.BoxGeometry(.7, 1, 1), mate(0xffffff), libros.length);
    const o = new T.Object3D(), col = new T.Color(), tonos = [0x8c1f16, 0x1d5a52, 0xa0701c, 0x3a2a6b, 0x6b3a1c, 0x2d5030];
    libros.forEach(([x, y, z, h, g], i) => {
      o.position.set(x + Math.sign(x) * .1, y + h / 2, z); o.scale.set(1, h, g); o.updateMatrix();
      inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, col.setHex(tonos[Math.floor(azar(0, 6))]));
    });
    s.add(inst);

    // ventanal con luna
    const arco = (r, base) => { const f = new T.Shape(); f.moveTo(-r, base); f.lineTo(r, base); f.lineTo(r, 1.5); f.absarc(0, 1.5, r, 0, Math.PI); f.lineTo(-r, base); return new T.ShapeGeometry(f, 32); };
    malla(s, arco(2.75, -2.6), liso(0x6a4516, { fog: false }), 0, .6, -20.1);
    malla(s, arco(2.45, -2.3), liso(0x1a2766, { fog: false }), 0, .6, -20);
    bola(s, .85, liso(0xfff4d0, { fog: false }), .5, 3, -20);
    brillo(s, 0x8fa0ff, 6, .5, 3, -19.5, .6);
    caja(s, .14, 6.4, .05, liso(0x6a4516, { fog: false }), 0, 1.3, -19.6);
    caja(s, 4.9, .14, .05, liso(0x6a4516, { fog: false }), 0, .6, -19.6);
    const estrellas = nube(s, 60, 0xffffff, .2, 2.2, 1.8, -19.9, -19.8); estrellas.position.y = 1.5;

    const velas = [];
    for (let i = 0; i < 16; i++) {
      const v = new T.Group();
      cil(v, .09, .09, .8, mate(0xeadfc0, { emissive: 0x44341c }), 0, 0, 0);
      brillo(v, 0xff9a30, 1.3, 0, .6, 0, .8);
      bola(v, .08, liso(0xffe28a), 0, .55, 0).scale.y = 2;
      v.position.set(azar(-2.6, 2.6), azar(.2, 4.6), azar(-11, 3)); v.y0 = v.position.y; v.f = azar(0, 6);
      s.add(v); velas.push(v);
    }

    const volando = [], tapa = mate(0x7a1c12), hoja = mate(0xf2e6c4, { emissive: 0x3a3424, side: T.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const b = new T.Group(), alas = [];
      [-1, 1].forEach(l => {
        const ala = new T.Group();
        caja(ala, .75, .05, 1, tapa, l * .38, -.05, 0);
        caja(ala, .68, .08, .9, hoja, l * .36, .02, 0);
        b.add(ala); alas.push(ala);
      });
      b.alas = alas; b.k = i; b.rotation.x = .55; s.add(b); volando.push(b);
    }
    const polvo = nube(s, 500, 0xffc85a, .12, 9, 6, -14, 6);

    return { scene: s, animar(t) {
      velas.forEach(v => { v.position.y = v.y0 + .14 * Math.sin(t * 1.3 + v.f); });
      volando.forEach(b => {
        b.position.set(Math.sin(t * .35 + b.k * 2.4) * 1.7, -1.4 + b.k * .75 + Math.sin(t * .5 + b.k * 1.7), -1 - b.k * .9);
        b.rotation.y = Math.sin(t * .4 + b.k) * .7;
        const a = .2 + .55 * Math.abs(Math.sin(t * 4 + b.k));
        b.alas[0].rotation.z = -a; b.alas[1].rotation.z = a;
      });
      polvo.mover(.05, .15, dt(t));
    } };
  }

  // ── E: zombis ──
  function zombis() {
    const s = new T.Scene(), dt = paso();
    s.background = degradado([[0, "#0b0004"], [.55, "#4a0806"], [.8, "#8a1d04"], [1, "#1a0402"]]);
    s.fog = new T.Fog(0x2a0503, 18, 50);
    s.add(new T.AmbientLight(0x8b7a80, .55));
    const rojo = new T.DirectionalLight(0xff4020, .9); rojo.position.set(4, 3, -3); s.add(rojo);
    const frente = new T.DirectionalLight(0xbfd8c0, .75); frente.position.set(-2, 3, 6); s.add(frente);

    bola(s, 1.5, liso(0xc81a0c, { fog: false }), 1.4, 3.6, -16);
    brillo(s, 0xff2a10, 9, 1.4, 3.6, -15, .7);
    malla(s, new T.PlaneGeometry(70, 60), mate(0x160806), 0, -4, -15).rotation.x = -Math.PI / 2;

    // edificios rotos
    const muro = mate(0x1c090a), ventana = [liso(0xff7a14), liso(0xb83a06), liso(0x2a0d08)];
    for (let i = 0; i < 40; i++) {
      const w = azar(1.4, 2.8), h = azar(2, 8), x = -28 + i * 1.45, z = azar(-18, -9);
      caja(s, w, h, 1.2, muro, x, -4 + h / 2, z);
      for (let j = 0; j < 3; j++) caja(s, azar(.2, .6), azar(.4, 1.6), 1.2, muro, x + azar(-w / 2, w / 2), -4 + h + .2, z).rotation.z = azar(-.5, .5);
      for (let y = -3.3; y < h - 4.6; y += .75) for (let dx = -w / 2 + .35; dx < w / 2 - .2; dx += .55)
        if (azar() > .72) caja(s, .22, .32, .05, ventana[Math.floor(azar(0, 3))], x + dx, y, z + .63);
    }
    const llamas = [];
    for (let i = 0; i < 90; i++) {
      const f = brillo(s, azar() > .5 ? 0xff6a08 : 0xc82804, 2, azar(-18, 18), -4, azar(-12, -6), .55);
      f.f = azar(0, 1); f.v = azar(.4, .9); llamas.push(f);
    }

    function zombi(x, z, esc, k) {
      const g = new T.Group(); g.position.set(x, -1, z); g.scale.setScalar(esc); g.k = k;
      const piel = mate(k === 1 ? 0x7c9a5c : 0x8f9a6e), ropa = mate(0x2b2030), sangre = mate(0x5c0307), hueso_ = mate(0xe6d9b4, { emissive: 0x2a2416 });
      hueso(g, [-.3, -1, 0], [-.42, -2.9, .05], .2, ropa);
      hueso(g, [.3, -1, 0], [.5, -2.9, -.05], .2, ropa);
      const torso = malla(g, new T.CapsuleGeometry(.55, .9, 8, 20), piel, 0, -.1, 0); torso.scale.z = .65;
      malla(g, new T.CylinderGeometry(.56, .5, .55, 20, 1, true), ropa, 0, -.75, 0).scale.z = .67;
      // herida abierta con costillas y tripas
      bola(g, .4, sangre, -.05, -.15, .24).scale.set(1, 1.15, .45);
      for (let i = 0; i < 4; i++) {
        const y = .15 - i * .18;
        tubo(g, [[-.45, y - .06, .34], [-.2, y, .46], [0, y + .02, .46]], .035, hueso_);
        tubo(g, [[0, y + .02, .46], [.18, y - .01, .44]], .03, hueso_);
      }
      g.tripas = tubo(g, [[-.25, -.45, .4], [.15, -.55, .48], [.25, -.7, .42], [-.02, -.85, .46], [.05, -1.3, .4]], .085, mate(0xa3303a, { emissive: 0x200406 }));
      // cabeza
      const c = new T.Group(); c.position.set(0, 1.25, .05); g.add(c); g.cabeza = c;
      bola(c, .42, piel).scale.set(.9, 1.12, .9);
      [-.16, .16].forEach(dx => {
        bola(c, .11, liso(0x0a0000), dx, .08, .31);
        bola(c, .045, liso(0xffd450), dx, .08, .41);
        brillo(c, 0xffb020, .4, dx, .08, .45, .7);
      });
      bola(c, .2, liso(0x1a0002), 0, -.23, .27).scale.set(1.1, .65, .7);
      for (let i = -3; i <= 3; i++) {
        malla(c, new T.ConeGeometry(.028, .11, 6), hueso_, i * .055, -.17, .42).rotation.x = Math.PI;
        if (i % 3) malla(c, new T.ConeGeometry(.026, .09, 6), hueso_, i * .05, -.3, .41);
      }
      // brazos estirados con garras
      [-1, 1].forEach(l => {
        const mano = [l * .95, k === l + 1 ? .7 : -.15, .9];
        hueso(g, [l * .5, .45, 0], [l * .95, -.05, .25], .15, piel);
        hueso(g, [l * .95, -.05, .25], mano, .11, piel);
        for (let d = -1; d <= 1; d++) hueso(g, mano, [mano[0] + d * .13, mano[1] + .24, mano[2] + .12], .028, piel);
      });
      s.add(g); return g;
    }
    const horda = [zombi(0, 2, 1.1, 0), zombi(-1.7, -.8, .95, 1), zombi(1.75, -1.4, 1, 2), zombi(-6, -4, 1.1, 1), zombi(6.5, -3, 1.05, 0)];

    // goteo desde arriba
    const goteo = new T.Group(); s.add(goteo);
    const sangre = liso(0x86050a, { fog: false });
    caja(goteo, 40, 1, .1, sangre, 0, .35, 0);
    const gotas = [];
    for (let x = -14; x < 14; x += .28) {
      const l = azar(.1, 1), r = azar(.045, .1);
      const g = new T.Group(); g.position.x = x;
      cil(g, r, r * .7, l, sangre, 0, -l / 2, 0); bola(g, r * 1.15, sangre, 0, -l, 0);
      g.f = azar(0, 6); goteo.add(g); gotas.push(g);
    }
    const ascuas = nube(s, 260, 0xff8a20, .14, 10, 6, -9, 7);

    return { scene: s, animar(t, m, alto) {
      horda.forEach(g => {
        g.rotation.z = .05 * Math.sin(t * 1.4 + g.k * 2);
        g.rotation.y = .18 * Math.sin(t * .6 + g.k);
        g.cabeza.rotation.z = .2 * Math.sin(t * .9 + g.k * 3);
        g.tripas.position.y = .03 * Math.sin(t * 2 + g.k);
      });
      llamas.forEach(f => {
        const v = (t * f.v + f.f) % 1;
        f.position.y = -4 + v * 2.6; f.scale.setScalar(2.4 * (1 - v) + .3); f.material.opacity = .65 * (1 - v);
      });
      goteo.position.y = alto / 2;
      gotas.forEach(g => { g.scale.y = .8 + .3 * Math.sin(t * .5 + g.f); });
      ascuas.mover(.2, .9, dt(t));
    } };
  }

  // ── T: ilusionista ──
  function ilusionista() {
    const s = new T.Scene(), dt = paso();
    s.background = new T.Color(0x0b0603);
    s.add(new T.AmbientLight(0x80604a, .55));
    const foco = new T.SpotLight(0xffe2b0, 1.9, 30, .55, .6); foco.position.set(0, 6, 2); foco.target.position.set(0, -2, -1);
    s.add(foco, foco.target);
    const tablas = (rx, ry) => {
      const t = textura(256, 256, g => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = `hsl(24,52%,${azar(17, 30)}%)`; g.fillRect(i * 32, 0, 30, 256);
          for (let j = 0; j < 40; j++) { g.fillStyle = "rgba(20,8,2,.22)"; g.fillRect(i * 32 + azar(0, 28), azar(0, 256), 1, azar(8, 50)); }
        }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
    };
    const fino = (w, h, mat, x, y, z) => malla(s, new T.PlaneGeometry(w, h, 40, 40), mat, x, y, z);
    fino(30, 18, mate(0xffffff, { map: tablas(5, 1) }), 0, 4, -6);
    fino(30, 20, mate(0xffffff, { map: tablas(5, 3) }), 0, -4, 1).rotation.x = -Math.PI / 2;
    fino(16, 18, mate(0x8a6a50, { map: tablas(3, 1) }), -13, 4, 0).rotation.y = Math.PI / 2;
    fino(16, 18, mate(0x8a6a50, { map: tablas(3, 1) }), 13, 4, 0).rotation.y = -Math.PI / 2;

    cil(s, .06, .06, 3, mate(0x141414), 0, 6.3, -1);
    cil(s, .25, .65, .7, mate(0x1d1d1d), 0, 4.6, -1);
    bola(s, .3, liso(0xfff2c8), 0, 4.25, -1);
    brillo(s, 0xffd890, 2.6, 0, 4.2, -.9, .8);
    const cono = malla(s, new T.ConeGeometry(2.8, 8.2, 48, 1, true), liso(0xffdca0, { transparent: true, opacity: .085, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, .15, -1);
    const sombra = malla(s, new T.CircleGeometry(1, 40), liso(0x000000, { transparent: true, opacity: .6, depthWrite: false }), 0, -3.97, -1);
    sombra.rotation.x = -Math.PI / 2;

    // hombre de traje en plancha
    const h = new T.Group(); h.position.set(0, .2, -1); s.add(h);
    const traje = mate(0x1b2032, { emissive: 0x07080f }), piel = mate(0xd9a47c), negro = mate(0x0a0a0c);
    const tronco = hueso(h, [-.8, .02, 0], [.3, 0, 0], .36, traje); tronco.scale.z = .9;
    hueso(h, [.35, .02, .17], [1.55, .02, .17], .15, traje);
    hueso(h, [.35, .02, -.17], [1.55, -.05, -.17], .15, traje);
    [.17, -.17].forEach(z => hueso(h, [1.72, -.02, z], [1.72, .25, z], .11, negro));
    [.42, -.42].forEach(z => { hueso(h, [-.6, .05, z], [.25, -.22, z], .11, traje); bola(h, .11, piel, .42, -.25, z); });
    caja(h, .5, .07, .26, mate(0xeeeade), -.72, .36, 0);
    caja(h, .42, .06, .09, mate(0xa4101c, { emissive: 0x220204 }), -.66, .4, 0);
    hueso(h, [-1.15, .03, 0], [-.95, .03, 0], .13, piel);
    bola(h, .3, piel, -1.45, .08, 0).scale.set(1.1, 1, .95);
    bola(h, .31, mate(0x1f1008), -1.5, .15, -.02).scale.set(1.1, .8, 1);
    const polvo = nube(s, 160, 0xffe0a0, .07, 2.4, 4, -2.6, .6);

    return { scene: s, animar(t) {
      const sube = .18 * Math.sin(t * 1.1);
      h.position.y = .2 + sube; h.rotation.y = .28 * Math.sin(t * .4); h.rotation.z = .035 * Math.sin(t * .8);
      sombra.scale.set(2 - sube, .8 - sube * .5, 1);
      cono.material.opacity = .085 + .012 * Math.sin(t * 7);
      polvo.mover(.02, -.1, dt(t));
    } };
  }

  // ── C: espacio ──
  function espacio() {
    const s = new T.Scene(), dt = paso();
    s.background = degradado([[0, "#02030c"], [1, "#071234"]]);
    s.add(new T.AmbientLight(0x35406a, .85));
    const sol = new T.DirectionalLight(0xfff0dc, 1.15); sol.position.set(-4, 4, 5); s.add(sol);
    for (let i = 0; i < 80; i++)
      brillo(s, [0x1a48c8, 0x7a18a0, 0x0c6a9a][i % 3], azar(4, 11), azar(-20, 20), i % 2 ? azar(-9, -1) : azar(-4, 9), azar(-22, -14), azar(.12, .3));
    nube(s, 1400, 0xffffff, .14, 30, 18, -26, -8);
    const cerca = nube(s, 160, 0xbfdcff, .12, 10, 9, -7, 7);

    const bandas = textura(64, 256, g => {
      for (let y = 0; y < 256; y += 3) { g.fillStyle = `hsl(${azar(18, 38)},${azar(45, 70)}%,${azar(35, 68)}%)`; g.fillRect(0, y, 64, azar(3, 9)); }
    });
    const planeta = new T.Group(); planeta.position.set(.9, 2.9, -3); planeta.rotation.set(.35, 0, -.35); s.add(planeta);
    const globo = bola(planeta, .9, mate(0xffffff, { map: bandas }));
    [[1.15, 1.4, 0xb9a98a], [1.45, 1.75, 0x8a7c66], [1.8, 1.92, 0xd8ccb0]].forEach(([a, b, c]) =>
      malla(planeta, new T.RingGeometry(a, b, 72), liso(c, { side: T.DoubleSide, transparent: true, opacity: .85 })).rotation.x = -Math.PI / 2);
    bola(s, .45, mate(0x2a9ac8), -1.55, 1.3, -2);
    bola(s, 2.6, mate(0x6a3a8a), -13, -3, -15);

    const nave = new T.Group(); s.add(nave);
    const casco = new T.MeshPhongMaterial({ color: 0xb8c4d8, shininess: 80 }), azul = mate(0x18b8ff, { emissive: 0x0a4a66 });
    const perfil = [[0, -1], [.24, -.95], [.32, -.2], [.25, .5], [.12, .95], [0, 1.2]].map(p => new T.Vector2(...p));
    malla(nave, new T.LatheGeometry(perfil, 32), casco).scale.z = .75;
    bola(nave, .14, new T.MeshPhongMaterial({ color: 0x0a7ad0, emissive: 0x0a3a66, shininess: 120 }), 0, .4, .2).scale.set(1, 2, .8);
    [-1, 1].forEach(l => {
      const f = new T.Shape(); f.moveTo(0, .15); f.lineTo(l * 1.25, -.7); f.lineTo(l * 1.25, -.95); f.lineTo(0, -.75);
      malla(nave, new T.ExtrudeGeometry(f, { depth: .07, bevelEnabled: false }), casco, 0, 0, -.05);
      caja(nave, .1, .6, .14, azul, l * 1.22, -.75, 0);
      cil(nave, .15, .18, .7, casco, l * .42, -.7, 0);
    });
    const chorros = [-.42, .42].map(x => {
      const c = malla(nave, new T.ConeGeometry(.15, 1.3, 20, 1, true), liso(0x40a8ff, { transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }), x, -1.7, 0);
      c.rotation.x = Math.PI;
      brillo(nave, 0x3090ff, 1.3, x, -1.15, .1);
      return c;
    });

    return { scene: s, animar(t, m) {
      globo.rotation.y = t * .12;
      nave.position.set(.15 * Math.sin(t * .7), -.4 + .18 * Math.sin(t * 1.2), .5);
      nave.rotation.set(-.25, m.x * .7 + .25 * Math.sin(t * .5), -m.x * .25 + .05 * Math.sin(t * .9));
      chorros.forEach((c, i) => { c.scale.y = 1 + .15 * Math.sin(t * 33 + i) + .08 * Math.sin(t * 57); });
      cerca.mover(0, -2.2, dt(t));
    } };
  }

  // ── O: el rostro ──
  function rostro() {
    const s = new T.Scene();
    s.background = new T.Color(0x050706);
    const amb = new T.AmbientLight(0x77807a, .5); s.add(amb);
    const luz = new T.DirectionalLight(0xe8f0dc, .75); luz.position.set(-2, 3, 5); s.add(luz);
    const RX = 1.55, RY = 2.25, RZ = 1.2;
    const sup = (x, y, extra = .025) => RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2)) + extra;
    const manchas = textura(256, 256, g => {
      g.fillStyle = "#d4d2bf"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${azar(60, 120)},${azar(60, 100)},60,${azar(.03, .12)})`; g.beginPath(); g.arc(azar(0, 256), azar(0, 256), azar(1, 7), 0, 7); g.fill(); }
    });
    const cara = new T.Group(); cara.position.y = .7; s.add(cara);
    malla(cara, new T.SphereGeometry(1, 64, 48), mate(0xffffff, { map: manchas })).scale.set(RX, RY, RZ);

    // banda pegada a la cara entre dos curvas
    function franja(ancho, arriba, abajo, mat, extra) {
      const nx = 48, ny = 10, pos = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const x = -ancho + 2 * ancho * i / nx, y = abajo(x) + (arriba(x) - abajo(x)) * j / ny;
        pos.push(x, y, sup(x, y, extra));
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + nx + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return malla(cara, g, mat);
    }
    const A = 1.3, arriba = x => -.85 + .8 * (x / A) ** 2, abajo = x => -1.5 + 1.45 * (x / A) ** 2;
    franja(A, arriba, abajo, liso(0x160002, { side: T.DoubleSide }), .03);
    const diente = mate(0xd9d0a4, { emissive: 0x25220f });
    for (let x = -1.14; x <= 1.15; x += .12) {
      [[arriba(x), -1], [abajo(x), 1]].forEach(([y, d]) => {
        const largo = Math.min(azar(.15, .25), (arriba(x) - abajo(x)) * .48);
        malla(cara, new T.ConeGeometry(.062, largo, 6), diente, x, y + d * largo / 2, sup(x, y, .06)).rotation.z = d < 0 ? Math.PI : 0;
      });
    }
    const labio = mate(0x6a0408, { emissive: 0x180002 });
    [arriba, abajo].forEach(f => tubo(cara, Array.from({ length: 25 }, (_, i) => { const x = -A + i * A / 12; return [x, f(x), sup(x, f(x), .05)]; }), .045, labio));

    // ojos que siguen al mouse
    const ojos = [-.62, .62].map(x => {
      bola(cara, .42, liso(0x060606), x, .55, sup(x, .55, -.2)).scale.set(1, .8, .6);
      const ojo = new T.Group(); ojo.position.set(x, .55, sup(x, .55, -.14)); cara.add(ojo);
      bola(ojo, .27, mate(0xe8e4d6, { emissive: 0x2a2a24 }));
      bola(ojo, .085, liso(0x000000), 0, 0, .225);
      bola(ojo, .022, liso(0xffffff), -.035, .04, .3);
      return ojo;
    });
    const sangre = mate(0x78040a, { emissive: 0x200002 });
    const hilos = [];
    [[-.62, .34, .75], [.62, .34, 1], [-.9, null, .6], [-.3, null, .85], [.15, null, .5], [.75, null, .7]].forEach(([x, y0, l]) => {
      const y = y0 === null ? abajo(x) : y0;
      const pts = [0, .33, .66, 1].map(k => { const px = x + .04 * Math.sin(k * 7 + x * 5), py = y - l * k; return [px, py, sup(px, py, .06)]; });
      tubo(cara, pts, .033, sangre);
      hilos.push(bola(cara, .065, sangre, ...pts[3]));
    });
    const niebla = [];
    for (let i = 0; i < 14; i++) niebla.push(brillo(s, 0x35504a, azar(3, 7), azar(-12, 12), azar(-5, 5), azar(-10, -5), .14));
    const motas = nube(s, 500, 0x8a9088, .06, 12, 7, -8, 3);
    const dt = paso();

    return { scene: s, animar(t, m) {
      const k = Math.floor(t * 11), r = n => Math.abs(Math.sin(n * 91.7) * 4375.5) % 1;
      const f = (r(k) > .93 ? .25 : 1) * (r(Math.floor(t * 3) + 9) > .8 && r(k + 2) > .5 ? .6 : 1);
      amb.intensity = .5 * f; luz.intensity = .75 * f;
      cara.position.x = (r(Math.floor(t * 14)) - .5) * .03;
      cara.rotation.set(-m.y * .1, m.x * .18, .03 * Math.sin(t * .4));
      ojos.forEach(o => o.rotation.set(-m.y * .5, m.x * .6, 0));
      hilos.forEach((g, i) => g.scale.setScalar(1 + .25 * Math.sin(t * 2 + i)));
      motas.mover(.1, -.05, dt(t));
    } };
  }

  // ── M: carreras ──
  function carreras() {
    const s = new T.Scene(), dt = paso();
    s.background = degradado([[0, "#1c1040"], [.25, "#5a2a5c"], [.42, "#ffa640"], [1, "#ffb860"]]);
    s.fog = new T.Fog(0xd8884a, 30, 95);
    s.add(new T.AmbientLight(0xa090b0, .7));
    const luz = new T.DirectionalLight(0xffd0a0, .85); luz.position.set(1, 5, 4); s.add(luz);
    const PISO = -3;

    const asfalto = textura(512, 256, g => {
      for (let i = 0; i < 2; i++) { g.fillStyle = i ? "#d8140c" : "#f0f0f0"; g.fillRect(0, i * 128, 512, 128); }
      g.fillStyle = "#26262c"; g.fillRect(36, 0, 440, 256);
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${azar(0, .07)})`; g.fillRect(azar(36, 474), azar(0, 256), 2, 2); }
      g.fillStyle = "#f4f4f4"; [182, 324].forEach(x => g.fillRect(x, 0, 6, 128));
    });
    asfalto.wrapS = asfalto.wrapT = T.RepeatWrapping; asfalto.repeat.set(1, 30);
    malla(s, new T.PlaneGeometry(9, 120), liso(0xffffff, { map: asfalto }), 0, PISO, -48).rotation.x = -Math.PI / 2;
    const pasto = textura(8, 64, g => { g.fillStyle = "#245c20"; g.fillRect(0, 0, 8, 64); g.fillStyle = "#2f7228"; g.fillRect(0, 0, 8, 32); });
    pasto.wrapS = pasto.wrapT = T.RepeatWrapping; pasto.repeat.set(1, 15);
    malla(s, new T.PlaneGeometry(160, 120), liso(0xffffff, { map: pasto }), 0, PISO - .02, -48).rotation.x = -Math.PI / 2;

    const publico = textura(256, 64, g => {
      g.fillStyle = "#171226"; g.fillRect(0, 0, 256, 64);
      for (let y = 4; y < 64; y += 7) for (let x = 3; x < 256; x += 6) { g.fillStyle = `hsl(${azar(0, 360)},65%,${azar(35, 70)}%)`; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    });
    publico.wrapS = T.RepeatWrapping; publico.repeat.set(8, 1);
    [-1, 1].forEach(l => {
      const g = new T.Group(); g.position.set(l * 8.5, PISO + 1.6, -40); g.rotation.y = -l * Math.PI / 2; s.add(g);
      malla(g, new T.PlaneGeometry(90, 3.2), liso(0xffffff, { map: publico }));
      caja(g, 90, .35, .6, mate(0xc0201a), 0, 1.75, 0);
    });
    bola(s, 4, liso(0xffee90, { fog: false }), 0, 7, -80);
    brillo(s, 0xff9030, 30, 0, 7, -79, .8);

    function coche(color, x, z) {
      const g = new T.Group(); g.position.set(x, PISO, z); s.add(g);
      const pintura = new T.MeshPhongMaterial({ color, shininess: 90 }), negro = mate(0x0c0c0e), vidrio = new T.MeshPhongMaterial({ color: 0x14283c, shininess: 130 });
      caja(g, 1.7, .5, 2.6, pintura, 0, .55, 0);
      // cabina: se angosta hacia arriba
      const geo = new T.BoxGeometry(1.4, .5, 1.3), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .7); p.setZ(i, p.getZ(i) * .6); }
      geo.computeVertexNormals();
      malla(g, geo, [pintura, pintura, pintura, pintura, vidrio, vidrio], 0, 1.05, -.1);
      caja(g, 1.75, .09, .34, negro, 0, .98, 1.18);
      [-.55, .55].forEach(dx => caja(g, .08, .18, .1, negro, dx, .86, 1.18));
      [-1, 1].forEach(l => [-.85, .85].forEach(dz => cil(g, .38, .38, .34, negro, l * .85, .38, dz).rotation.z = Math.PI / 2));
      [-.58, .58].forEach(dx => { caja(g, .4, .14, .05, liso(0xff2414), dx, .65, 1.32); brillo(g, 0xff1808, .9, dx, .65, 1.4, .8); });
      caja(g, .45, .2, .05, liso(0xf2f2f2), 0, .5, 1.32);
      caja(g, 1.5, .18, .1, negro, 0, .34, 1.3);
      [-.4, .4].forEach(dx => cil(g, .08, .08, .15, mate(0x999999), dx, .34, 1.38).rotation.x = Math.PI / 2);
      return g;
    }
    const coches = [coche(0xe01810, 0, -2.5), coche(0x1a5ae8, -1.6, -11), coche(0xf8c008, 1.7, -8)];

    const n = 90, pos = new Float32Array(n * 6), geo = new T.BufferGeometry(), lineas = [];
    for (let i = 0; i < n; i++) lineas.push({ x: (azar() > .5 ? 1 : -1) * azar(2.2, 9), y: azar(-2, 6), z: azar(-50, 12) });
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    s.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4 })));

    return { scene: s, altura: 1.2, animar(t) {
      asfalto.offset.y = (t * 3) % 1; pasto.offset.y = (t * 1.5) % 1;
      coches.forEach((c, i) => {
        c.position.y = PISO + .015 * Math.sin(t * 37 + i * 2);
        c.rotation.y = .04 * Math.cos(t * .8 + i * 2);
      });
      coches[0].position.x = .25 * Math.sin(t * .8);
      const d = dt(t) * 45;
      lineas.forEach((l, i) => {
        l.z += d; if (l.z > 12) l.z -= 62;
        pos.set([l.x, l.y, l.z, l.x, l.y, l.z - 2.2], i * 6);
      });
      geo.attributes.position.needsUpdate = true;
    } };
  }

  // ── DROWNED: complejo de piletas inundado ──
  function piletas() {
    const s = new T.Scene();
    s.background = new T.Color(0x07100d);
    s.fog = new T.Fog(0x0d1a16, 14, 42);
    s.add(new T.AmbientLight(0x6f8a7c, .55));
    const lampara = new T.PointLight(0xfff0c8, 1.1, 34); lampara.position.set(1, 4, -7); s.add(lampara);
    const agua_luz = new T.PointLight(0x2fd6a8, .9, 22); agua_luz.position.set(-3, -3.6, 0); s.add(agua_luz);
    const azulejos = (rx, ry, color) => {
      const t = textura(128, 128, g => {
        g.fillStyle = "#4d5a52"; g.fillRect(0, 0, 128, 128);
        for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
          g.fillStyle = `hsl(${color},${azar(10, 18)}%,${azar(58, 68)}%)`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
        }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
    };
    const plano = (w, h, mat, x, y, z) => malla(s, new T.PlaneGeometry(w, h, 30, 30), mat, x, y, z);
    plano(70, 28, mate(0xd8d8c4, { map: azulejos(28, 11, 70) }), 0, 6, -18);
    plano(70, 46, mate(0x6fd0b0, { map: azulejos(28, 18, 150) }), 0, -5, -2).rotation.x = -Math.PI / 2;
    plano(70, 46, mate(0x77776a, { map: azulejos(14, 9, 60) }), 0, 6.5, -2).rotation.x = Math.PI / 2;
    const pilar = mate(0xd4d2c0, { map: azulejos(2, 11, 70) });
    [[-11, -6], [-5.5, -12], [5, -10], [10.5, -5], [-17, -12], [17, -11]].forEach(([x, z]) => caja(s, 1.5, 12, 1.5, pilar, x, 1, z));
    // boca de túnel al fondo
    const arco = new T.Shape(); arco.moveTo(-1.7, -5); arco.lineTo(1.7, -5); arco.lineTo(1.7, -.8); arco.absarc(0, -.8, 1.7, 0, Math.PI); arco.lineTo(-1.7, -5);
    malla(s, new T.ShapeGeometry(arco, 24), liso(0x020504), -1.5, 0, -17.9);
    // borde y escalera
    const borde = mate(0xc4c2ae, { map: azulejos(20, 1, 70) });
    caja(s, 70, 1.2, 5, borde, 0, -2.6, -15.5);
    const cromo = new T.MeshPhongMaterial({ color: 0xc8d4d4, shininess: 120, specular: 0xffffff });
    [2.6, 4].forEach(x => tubo(s, [[x, -5, -1.4], [x, -1, -1.5], [x, .2, -2], [x, .1, -2.9], [x, -1.4, -3.2]], .1, cromo));
    [-4, -3, -2].forEach(y => cil(s, .09, .09, 1.4, cromo, 3.3, y, -1.4).rotation.z = Math.PI / 2);
    // tubos de luz
    const tubos = [-7, 1, 9].map((x, i) => {
      const m = caja(s, 3, .12, .5, liso(0xfff6d8, { fog: false }), x, 6.35, -8 - i);
      brillo(s, 0xffeab0, 5, x, 6, -8 - i, .45);
      return m;
    });
    // agua
    const geo = new T.PlaneGeometry(70, 46, 90, 60), base = geo.attributes.position.array.slice();
    const agua = malla(s, geo, new T.MeshPhongMaterial({ color: 0x1d8a72, transparent: true, opacity: .55, shininess: 140, specular: 0xcfffee }), 0, -2.9, -2);
    agua.rotation.x = -Math.PI / 2;
    return { scene: s, altura: 1.1, animar(t) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        p.setZ(i, .07 * Math.sin(x * 1.3 + t * 1.2) + .05 * Math.sin(y * 1.7 - t * 1.5) + .03 * Math.sin((x + y) * 3 + t * 2));
      }
      p.needsUpdate = true; geo.computeVertexNormals();
      lampara.intensity = Math.sin(t * 13) > .96 ? .35 : 1.1;
      tubos[1].visible = lampara.intensity > 1;
    } };
  }

  // ── NINPHADORAH: odisea entre mundos ──
  function odisea() {
    const s = new T.Scene();
    s.background = degradado([[0, "#07041a"], [.55, "#1d0f3a"], [1, "#120a1c"]]);
    s.add(new T.AmbientLight(0x4a4470, .8));
    const sol = new T.DirectionalLight(0xffe2b0, 1.2); sol.position.set(-5, 5, 4); s.add(sol);
    [[-12, -3, 0x8a3a10], [-6, 3, 0x5a1878], [3, 0, 0x7a1860], [11, -1, 0x0c5a80], [16, 4, 0x103a80]].forEach(([x, y, c]) => {
      for (let i = 0; i < 6; i++) brillo(s, c, azar(8, 16), x + azar(-4, 4), y + azar(-3, 3), azar(-22, -16), .3);
    });
    nube(s, 1500, 0xfff4e0, .16, 34, 18, -26, -9);

    // mundo en primer plano: solo asoma su curva
    const tierra = textura(512, 256, g => {
      g.fillStyle = "#14506e"; g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 260; i++) { g.fillStyle = `hsl(${azar(80, 150)},${azar(25, 45)}%,${azar(20, 34)}%)`; g.beginPath(); g.ellipse(azar(0, 512), azar(0, 256), azar(4, 26), azar(3, 14), azar(0, 3), 0, 7); g.fill(); }
      for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(230,245,255,.16)"; g.beginPath(); g.ellipse(azar(0, 512), azar(0, 256), azar(12, 50), azar(2, 6), 0, 0, 7); g.fill(); }
    });
    const mundo = bola(s, 14, mate(0xffffff, { map: tierra }), 0, -17.4, -5);
    bola(s, 14.25, liso(0x6fc8ff, { transparent: true, opacity: .16, side: T.BackSide, blending: T.AdditiveBlending, depthWrite: false }), 0, -17.4, -5);

    const planeta = new T.Group(); planeta.position.set(6, 2.6, -4); planeta.rotation.set(.45, 0, .3); s.add(planeta);
    bola(planeta, 1.15, mate(0xc08a48));
    malla(planeta, new T.TorusGeometry(2, .13, 8, 90), liso(0x9a938c)).rotation.x = Math.PI / 2;
    const otros = [[-6.5, 2.8, -7, .75, 0x2a9a8a], [-3, -.4, -12, .5, 0xb8503a], [2.5, 4, -14, .65, 0x7a5ac8], [11, -.5, -10, .9, 0x3a78c0], [-12, 0, -9, 1.2, 0x9a4a7a]]
      .map(([x, y, z, r, c]) => bola(s, r, mate(c, { map: tierra }), x, y, z));

    // órbitas inclinadas con sus soles
    const orbitas = [[6.5, 2, .25, 0xd09050], [8.5, 2.6, -.3, 0x50a8a8], [10.5, 3.2, .05, 0xc8c0b0]].map(([a, b, giro, color], i) => {
      const g = new T.Group(); g.rotation.z = giro; g.position.z = -2 - i; s.add(g);
      const pts = Array.from({ length: 121 }, (_, k) => new T.Vector3(a * Math.cos(k * Math.PI / 60), b * Math.sin(k * Math.PI / 60), 0));
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color, transparent: true, opacity: .45 })));
      const astro = brillo(g, color, .9, 0, 0, 0);
      return { g, a, b, astro, fase: i * 2.1, vel: .28 - i * .06 };
    });

    // haces de luz desde el mundo
    const haces = [-.55, -.2, .12, .45].map((ang, i) => {
      const h = new T.Group(); h.position.set(-6, -4.2, -3); h.rotation.z = -ang - .25; s.add(h);
      malla(h, new T.ConeGeometry(.8, 14, 24, 1, true), liso(0xffc8a0, { transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, 7, 0).rotation.x = Math.PI;
      h.base = h.rotation.z; h.f = i * 1.7; return h;
    });

    const nave = new T.Group(); s.add(nave);
    const casco = mate(0x26304a, { emissive: 0x0a1428 });
    malla(nave, new T.ConeGeometry(.22, 1.2, 12), casco).rotation.z = -Math.PI / 2;
    const ala = new T.Shape(); ala.moveTo(.2, 0); ala.lineTo(-.55, .55); ala.lineTo(-.4, 0); ala.lineTo(-.55, -.55);
    malla(nave, new T.ShapeGeometry(ala), liso(0x34405c, { side: T.DoubleSide }));
    brillo(nave, 0x70d8ff, 1.3, -.65, 0, 0);
    hueso(nave, [-2.6, 0, 0], [-.7, 0, 0], .025, liso(0x60c0e0, { transparent: true, opacity: .5 }));

    return { scene: s, animar(t) {
      mundo.rotation.y = t * .03;
      otros.forEach((p, i) => { p.rotation.y = t * (.1 + i * .03); });
      orbitas.forEach(o => { const k = t * o.vel + o.fase; o.astro.position.set(o.a * Math.cos(k), o.b * Math.sin(k), 0); });
      haces.forEach(h => { h.rotation.z = h.base + .05 * Math.sin(t * .5 + h.f); });
      const x = ((t * 1.1 + 6) % 24) - 12;
      nave.position.set(x, .4 + .5 * Math.sin(x * .35), 0);
      nave.rotation.z = Math.atan(.175 * Math.cos(x * .35));
    } };
  }

  // ── F0 GRAND PRIX: monoplazas entre secuoyas gigantes ──
  function granPremio() {
    const s = new T.Scene(), dt = paso();
    s.background = degradado([[0, "#3f7fc4"], [.45, "#bfe0e8"], [1, "#d8ecd8"]]);
    s.fog = new T.Fog(0xaccfc4, 24, 80);
    s.add(new T.HemisphereLight(0xdff0ff, 0x355025, .85));
    const sol = new T.DirectionalLight(0xfff0cc, .8); sol.position.set(5, 8, 4); s.add(sol);
    const PISO = -3, LARGO = 100;

    const asfalto = textura(512, 256, g => {
      for (let i = 0; i < 2; i++) { g.fillStyle = i ? "#d81818" : "#f2f2f2"; g.fillRect(0, i * 128, 512, 128); }
      g.fillStyle = "#34353a"; g.fillRect(34, 0, 444, 256);
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${azar(0, .08)})`; g.fillRect(azar(34, 476), azar(0, 256), 2, 2); }
      g.fillStyle = "#eee"; g.fillRect(253, 0, 6, 120);
    });
    asfalto.wrapS = asfalto.wrapT = T.RepeatWrapping; asfalto.repeat.set(1, 25);
    malla(s, new T.PlaneGeometry(10, 120), liso(0xffffff, { map: asfalto }), 0, PISO, -48).rotation.x = -Math.PI / 2;
    malla(s, new T.PlaneGeometry(160, 120), mate(0x3f7030), 0, PISO - .03, -48).rotation.x = -Math.PI / 2;

    // secuoyas y barreras que pasan a los costados
    const tronco = mate(0x8a3f22), copa = [mate(0x1f5a2c), mate(0x2c7036)], moviles = [];
    for (let i = 0; i < 76; i++) {
      const g = new T.Group(), lado = i % 2 ? 1 : -1;
      const r = azar(.4, .85), h = azar(7, 13);
      cil(g, r * .7, r, h, tronco, 0, h / 2, 0);
      for (let k = 0; k < 4; k++) malla(g, new T.ConeGeometry(2.3 - k * .4, 2.6, 9), copa[i % 2], 0, h * .6 + k * 1.3, 0);
      g.position.set(lado * azar(7.5, 22), PISO, -(i / 76) * LARGO + 8);
      s.add(g); moviles.push(g);
    }
    for (let i = 0; i < 50; i++) {
      const m = caja(s, .3, .55, 3.6, mate(i % 4 < 2 ? 0xd81818 : 0xf0f0f0), (i % 2 ? 1 : -1) * 5.8, PISO + .28, -Math.floor(i / 2) * 4 + 8);
      moviles.push(m);
    }
    // arco de largada
    const cartel = textura(512, 96, g => {
      g.fillStyle = "#14141a"; g.fillRect(0, 0, 512, 96);
      for (let x = 0; x < 512; x += 16) for (let y = 0; y < 2; y++) { g.fillStyle = (x / 16 + y) % 2 ? "#fff" : "#000"; g.fillRect(x, 80 + y * 8, 16, 8); }
      g.fillStyle = "#ff2a2a"; g.font = "bold 52px Orbitron, sans-serif"; g.textAlign = "center"; g.fillText("F0 GRAND PRIX", 256, 60);
    });
    caja(s, 11, 1.9, .3, liso(0xffffff, { map: cartel }), 0, 2.4, -16);
    [-5.6, 5.6].forEach(x => caja(s, .35, 6.4, .35, mate(0x22222a), x, .2, -16));

    function monoplaza(color, x, z) {
      const g = new T.Group(); g.position.set(x, PISO, z); s.add(g);
      const pintura = new T.MeshPhongMaterial({ color, shininess: 90 }), negro = mate(0x101012), llanta = mate(0xb8b8c0);
      caja(g, .7, .36, 2.5, pintura, 0, .55, .1);
      const trompa = cil(g, .1, .33, 1.3, pintura, 0, .52, -1.75); trompa.rotation.x = -Math.PI / 2;
      [-.55, .55].forEach(dx => caja(g, .42, .3, 1.2, pintura, dx, .48, .35));
      cil(g, .14, .3, .9, pintura, 0, .92, .75).rotation.x = -Math.PI / 2;
      bola(g, .2, mate(0xf4f4f4), 0, .92, .05);
      caja(g, 1.9, .08, .5, negro, 0, .25, -2.35);
      caja(g, 1.7, .1, .55, negro, 0, 1.25, 1.5);
      [-.85, .85].forEach(dx => caja(g, .08, .55, .65, pintura, dx, 1.05, 1.5));
      caja(g, .12, .6, .2, negro, 0, .85, 1.45);
      const ruedas = [];
      [-1, 1].forEach(l => [-1.55, 1.1].forEach(dz => {
        const r = new T.Group(); r.position.set(l * .92, .46, dz); g.add(r);
        cil(r, .46, .46, .46, negro).rotation.z = Math.PI / 2;
        caja(r, .48, .5, .09, llanta);
        ruedas.push(r);
        caja(g, .6, .05, .07, negro, l * .5, .5, dz);
      }));
      caja(g, .22, .14, .06, liso(0xff3020), 0, .52, 1.4);
      g.ruedas = ruedas; return g;
    }
    const coches = [monoplaza(0xe0141c, -.3, -1), monoplaza(0x1c3fd0, 2.4, -7), monoplaza(0xf2c010, -2.4, -9.5)];

    return { scene: s, altura: 1.6, animar(t) {
      const d = dt(t) * 16;
      moviles.forEach(o => { o.position.z += d; if (o.position.z > 10) o.position.z -= LARGO; });
      asfalto.offset.y = (t * 16 / (120 / 25)) % 1;
      coches.forEach((c, i) => {
        c.position.y = PISO + .012 * Math.sin(t * 40 + i * 2);
        c.ruedas.forEach(r => { r.rotation.x = -t * 22; });
        c.rotation.y = .03 * Math.sin(t * .9 + i * 2);
      });
      coches[0].position.x = -.3 + .5 * Math.sin(t * .7);
      coches[1].position.z = -7 + 1.6 * Math.sin(t * .5);
    } };
  }

  window.ESCENAS = [magia, zombis, ilusionista, espacio, rostro, carreras, piletas, odisea, granPremio];
})();
