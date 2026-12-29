// Las cosas que fueron llegando como ideas: el 6-7 en el inodoro y el robot compañero.
function crearCosas(scene, camara) {
  const color = hex => new THREE.Color(hex).convertSRGBToLinear();
  const mat = (hex, rough = .6, metal = 0, extra) =>
    new THREE.MeshStandardMaterial(Object.assign({ color: color(hex), roughness: rough, metalness: metal }, extra));
  function pieza(padre, geo, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  }
  const grupo = (padre, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const bola = (r, n = 24) => new THREE.SphereGeometry(r, n, n);
  const cil = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);
  const caja = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const aro = (r, t) => new THREE.TorusGeometry(r, t, 16, 48);
  const torno = puntos => new THREE.LatheGeometry(puntos.map(p => new THREE.Vector2(p[0], p[1])), 48);
  function tubo(padre, puntos, radio, material) {
    const v = puntos.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0));
    pieza(padre, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), 64, radio, 16), material);
    [v[0], v[v.length - 1]].forEach(p => pieza(padre, bola(radio), material, p.x, p.y, p.z));
  }

  // ── Inodoro gigante ──
  const loza = mat(0xf4f5f2, .15, .05, { side: THREE.DoubleSide });
  const cromo = mat(0xd8dde2, .2, .9);
  const inodoro = grupo(scene, 0, 0, -24);
  pieza(inodoro, torno([[0, 0], [2.2, 0], [2, .4], [1.3, 1], [1.4, 1.7], [2.6, 2.6], [3.2, 3.6], [3.3, 4]]), loza);
  pieza(inodoro, torno([[3.1, 4], [2.7, 3.2], [1.6, 2.6], [0, 2.4]]), loza);
  pieza(inodoro, aro(3.15, .35), loza, 0, 4.1).rotation.x = Math.PI / 2;
  const agua = pieza(inodoro, new THREE.CircleGeometry(2.4, 48), mat(0x6fc3e0, .05, .2), 0, 3.05);
  agua.rotation.x = -Math.PI / 2;
  pieza(inodoro, caja(5.4, 4.4, 1.5), loza, 0, 5.4, -3.9);
  pieza(inodoro, caja(5.8, .45, 1.8), loza, 0, 7.8, -3.9);
  pieza(inodoro, cil(.25, .25, .3), cromo, -1.9, 6.7, -3.05).rotation.x = Math.PI / 2;
  pieza(inodoro, caja(1, .22, .2), cromo, -1.5, 6.7, -2.85);
  // rollo de papel
  const papel = mat(0xfaf6ec, .9);
  const rollo = grupo(inodoro, 5.6, 0, 1);
  pieza(rollo, cil(.12, .12, 3), cromo, 0, 1.5);
  pieza(rollo, cil(1, 1.2, .2), cromo, 0, .1);
  const vuelta = pieza(rollo, cil(.85, .85, 1.4), papel, 0, 3);
  vuelta.rotation.z = Math.PI / 2;
  pieza(rollo, cil(.3, .3, 1.42), mat(0x9b7a54, .9), 0, 3).rotation.z = Math.PI / 2;
  pieza(rollo, caja(1.35, 1.8, .04), papel, 0, 2.1, .86);

  // ── El 6 y el 7 ──
  const piel6 = mat(0xff8a2a, .45), piel7 = mat(0x3fa9ff, .45);
  const blanco = mat(0xffffff, .3), negro = mat(0x141414, .5), rosa = mat(0xff6f8d, .7);
  const numeros = grupo(inodoro, 0, 4.6, 0);
  const seis = grupo(numeros, -1.75, 0, 0), siete = grupo(numeros, 1.75, 0, 0);
  tubo(seis, [[1, 4.4], [0, 4.6], [-.95, 3.7], [-1.2, 2.2], [-.95, .8], [0, .35], [.95, .8], [1.15, 1.6], [.7, 2.35], [-.2, 2.5], [-1.05, 2]], .52, piel6);
  tubo(siete, [[-1.2, 4.4], [0, 4.45], [1.2, 4.4]], .55, piel7);
  tubo(siete, [[1.2, 4.4], [.55, 2.8], [-.1, 1.4], [-.35, .35]], .55, piel7);
  // caras: ojos apretados por el esfuerzo, cejas, boca y cachetes
  function cara(padre, x, y) {
    const c = grupo(padre, x, y, .55);
    [-.33, .33].forEach(dx => {
      pieza(c, bola(.27), blanco, dx, 0, 0).scale.z = .55;
      pieza(c, bola(.11), negro, dx * .8, -.02, .15);
      pieza(c, caja(.5, .1, .1), negro, dx, .33, .14).rotation.z = dx > 0 ? .4 : -.4;
      pieza(c, bola(.13), rosa, dx * 1.75, -.34, .02).scale.z = .4;
    });
    pieza(c, aro(.2, .05), negro, 0, -.48, .08).scale.y = .55;
  }
  cara(seis, 0, 4.4);
  cara(siete, 0, 4.3);
  // brazos con guantes: hacen el gesto "six seven", uno sube mientras el otro baja
  const brazo = (padre, lado, piel) => {
    const b = grupo(padre, lado * 1.05, 2.3, 0);
    tubo(b, [[0, 0], [lado * .9, -.45, .5], [lado * 1.3, -.1, 1.4]], .18, piel);
    const mano = grupo(b, lado * 1.3, -.05, 1.6);
    pieza(mano, bola(.38), blanco).scale.set(1, .45, 1.1);
    [-.28, -.09, .1, .29].forEach(dx => pieza(mano, cil(.085, .085, .42, 12), blanco, dx, 0, .46).rotation.x = Math.PI / 2);
    pieza(mano, bola(.14), blanco, -lado * .42, 0, .1);
    return b;
  };
  const brazo6 = brazo(seis, -1, piel6), brazo7 = brazo(siete, 1, piel7);
  // lo que cae al agua (versión dibujito) y las salpicaduras
  const marron = mat(0x6b3f1d, .7);
  const regalo = grupo(inodoro, 0, 4.4, 1.2);
  [[.55, 0], [.4, .32], [.26, .6], [.12, .82]].forEach(([r, y]) => pieza(regalo, bola(r), marron, 0, y, 0).scale.y = .62);
  const gotas = [];
  for (let i = 0; i < 14; i++) gotas.push(pieza(inodoro, bola(.13, 8), agua.material, 0, -5, 0));

  // ── Robots ──
  const chapa = mat(0x8fa4b8, .35, .75), oscuro = mat(0x2b323c, .5, .7), franja = mat(0xff9d52, .4, .5);
  const luz = mat(0x38f2e0, .3, 0, { emissive: color(0x22d8c8), emissiveIntensity: .9 });
  function armarBrazo(padre) {
    pieza(padre, bola(.17), oscuro);
    pieza(padre, cil(.1, .09, .42, 16), chapa, 0, -.27);
    pieza(padre, bola(.11), oscuro, 0, -.52);
    pieza(padre, caja(.2, .44, .22), chapa, 0, -.8);
    pieza(padre, caja(.22, .06, .24), franja, 0, -.95);
    [-.07, 0, .07].forEach(x => pieza(padre, caja(.05, .18, .07), oscuro, x, -1.13));
  }
  const robot = grupo(scene, 4, 0, -7);
  const torso = grupo(robot, 0, 1.15, 0);
  pieza(torso, caja(.8, .75, .5), chapa, 0, .1);
  pieza(torso, caja(.55, .36, .04), oscuro, 0, .16, .26);
  [-.14, 0, .14].forEach(x => pieza(torso, bola(.045, 12), luz, x, .16, .29));
  pieza(torso, caja(.82, .08, .52), franja, 0, -.16);
  pieza(torso, cil(.22, .28, .22), oscuro, 0, -.4);
  pieza(torso, cil(.09, .09, .14), oscuro, 0, .54);
  const cabeza = grupo(torso, 0, .82, 0);
  pieza(cabeza, caja(.55, .42, .45), chapa);
  pieza(cabeza, caja(.44, .15, .03), oscuro, 0, .03, .235);
  [-.11, .11].forEach(x => pieza(cabeza, bola(.05, 12), luz, x, .03, .25));
  [-.3, .3].forEach(x => pieza(cabeza, cil(.09, .09, .08, 16), franja, x, 0, 0).rotation.z = Math.PI / 2);
  pieza(cabeza, cil(.015, .015, .28, 8), oscuro, 0, .34);
  pieza(cabeza, bola(.055, 12), luz, 0, .5);
  [-1, 1].forEach(lado => {
    const b = grupo(torso, lado * .55, .35, 0);
    b.rotation.z = lado * .1;
    armarBrazo(b);
    const pierna = grupo(robot, lado * .22, .75, 0);
    pieza(pierna, bola(.13), oscuro);
    pieza(pierna, cil(.11, .1, .3, 16), chapa, 0, -.19);
    pieza(pierna, bola(.1), oscuro, 0, -.37);
    pieza(pierna, caja(.2, .3, .22), chapa, 0, -.54);
    pieza(pierna, caja(.28, .1, .42), oscuro, 0, -.69, .06);
  });
  // brazos propios: se ven cuando estás fusionado
  scene.add(camara);
  const brazos = grupo(camara);
  [-1, 1].forEach(lado => {
    const b = grupo(brazos, lado * .72, -.42, -.55);
    b.rotation.set(1.25, 0, -lado * .12);
    armarBrazo(b);
    b.scale.setScalar(.75);
  });
  brazos.visible = false;

  return {
    robot, brazos,
    inodoro: { x: 0, z: -24, r: 4.6 },
    animar(t) {
      const gesto = Math.sin(t * 6);
      brazo6.position.y = 2.3 + gesto * .45;
      brazo7.position.y = 2.3 - gesto * .45;
      numeros.position.y = 4.6 + Math.abs(Math.sin(t * 2.2)) * .18; // puja
      const ciclo = t % 2.2;
      regalo.visible = ciclo < .7;
      regalo.position.y = 4.6 - ciclo * ciclo * 3.2;
      gotas.forEach((g, i) => {
        const s = ciclo - .7, a = i / gotas.length * Math.PI * 2;
        g.visible = s > 0 && s < .7;
        g.position.set(Math.cos(a) * s * 2.4, 3.1 + s * 6 - s * s * 9, 1.2 + Math.sin(a) * s * 1.4);
      });
      torso.position.y = 1.15 + Math.sin(t * 2.5) * .03;
      cabeza.rotation.y = Math.sin(t * .8) * .25;
    }
  };
}
