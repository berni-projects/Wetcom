// FoX-MomEr: primera persona sobre un piso llano.
(function () {
  const LIMITE = 45;          // hasta dónde se puede caminar (desde el centro)
  const OJOS = 1.7;           // altura de la vista
  const CAMINAR = 4.5, CORRER = 8.5, SALTO = 7.5, GRAVEDAD = 20;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbcd6ea, 40, 140);
  const camara = new THREE.PerspectiveCamera(72, 1, .1, 400);
  camara.rotation.order = "YXZ";

  // azar repetible: el escenario es siempre el mismo
  let semilla = 7;
  const azar = (a = 0, b = 1) => a + (b - a) * ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const color = hex => new THREE.Color(hex).convertSRGBToLinear();
  const mate = (hex, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: color(hex), roughness: .95 }, extra));

  // ── Cielo y luz ──
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 p; void main(){ float h = clamp(normalize(p).y, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(0.74,0.84,0.92), vec3(0.22,0.47,0.82), pow(h,0.6)), 1.0); }"
  })));
  scene.add(new THREE.HemisphereLight(color(0xcfe6ff), color(0x4a5a32), .9));
  const sol = new THREE.DirectionalLight(color(0xfff0d0), 1.4);
  sol.position.set(30, 45, 20);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 140 });
  sol.shadow.bias = -.0005;
  scene.add(sol);

  // ── Piso llano con textura de pasto y tierra ──
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 512;
  const g = lienzo.getContext("2d");
  g.fillStyle = "#55743a";
  g.fillRect(0, 0, 512, 512);
  const tonos = ["#4a6832", "#628444", "#6d8c48", "#44602e", "#7a7446"];
  for (let i = 0; i < 14000; i++) {
    g.fillStyle = tonos[Math.floor(azar(0, tonos.length))];
    g.fillRect(azar(0, 512), azar(0, 512), azar(1, 3), azar(2, 6));
  }
  const textura = new THREE.CanvasTexture(lienzo);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(60, 60);
  textura.encoding = THREE.sRGBEncoding;
  textura.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: textura, roughness: 1 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  scene.add(piso);

  // ── Detalles: muchas copias de una misma pieza ──
  const molde = new THREE.Object3D();
  function sembrar(geometria, material, cantidad, colocar, sombra) {
    const malla = new THREE.InstancedMesh(geometria, material, cantidad);
    for (let i = 0; i < cantidad; i++) {
      molde.position.set(0, 0, 0); molde.rotation.set(0, 0, 0); molde.scale.set(1, 1, 1);
      colocar(molde);
      molde.updateMatrix();
      malla.setMatrixAt(i, molde.matrix);
    }
    malla.castShadow = !!sombra;
    malla.receiveShadow = true;
    scene.add(malla);
  }
  const enCirculo = (o, desde, hasta) => {
    const a = azar(0, Math.PI * 2), r = Math.sqrt(azar(desde * desde, hasta * hasta));
    o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    o.rotation.y = azar(0, Math.PI * 2);
  };

  const hoja = new THREE.ConeGeometry(.025, .32, 3);
  hoja.translate(0, .16, 0);
  sembrar(hoja, mate(0x6f9a3e), 16000, o => {
    enCirculo(o, 0, LIMITE + 8);
    o.rotation.x = azar(-.3, .3);
    o.scale.setScalar(azar(.5, 1.3));
  });
  sembrar(new THREE.DodecahedronGeometry(.12, 0), mate(0x8d8a82, { flatShading: true }), 500, o => {
    enCirculo(o, 0, LIMITE);
    o.scale.set(azar(.3, 1.2), azar(.2, .6), azar(.3, 1.2));
  }, true);
  const tallo = [];
  for (let i = 0; i < 350; i++) { const o = new THREE.Object3D(); enCirculo(o, 2, LIMITE); tallo.push(o.position.clone()); }
  let n = 0;
  sembrar(new THREE.CylinderGeometry(.008, .008, .3, 4), mate(0x5c7f34), tallo.length, o => o.position.copy(tallo[n++]).setY(.15));
  n = 0;
  sembrar(new THREE.IcosahedronGeometry(.05, 1), mate(0xffd94a), tallo.length, o => { o.position.copy(tallo[n++]).setY(.31); o.scale.y = .5; });

  // bosque alrededor, fuera de la zona caminable
  const arboles = [];
  for (let i = 0; i < 220; i++) {
    const o = new THREE.Object3D(); enCirculo(o, LIMITE + 4, LIMITE + 45);
    arboles.push({ p: o.position.clone(), s: azar(.8, 1.7) });
  }
  const tronco = new THREE.CylinderGeometry(.22, .38, 3, 9);
  n = 0;
  sembrar(tronco, mate(0x5b3d26, { flatShading: true }), arboles.length, o => {
    const a = arboles[n++]; o.position.copy(a.p).setY(1.5 * a.s); o.scale.setScalar(a.s);
  }, true);
  [[2.1, 2.4, 2.9, 0x2f5a2c], [1.65, 2.2, 4.1, 0x3a6b33], [1.15, 2, 5.3, 0x467c3a]].forEach(([radio, alto, y, hex]) => {
    n = 0;
    sembrar(new THREE.ConeGeometry(radio, alto, 11, 3), mate(hex, { flatShading: true }), arboles.length, o => {
      const a = arboles[n++]; o.position.copy(a.p).setY(y * a.s); o.scale.setScalar(a.s); o.rotation.y = y * n;
    }, true);
  });

  // ── Las ideas de la gente ──
  const cosas = crearCosas(scene, camara);
  let fusionado = false, ojos = OJOS;
  const aviso = document.getElementById("aviso");
  const cercaDelRobot = () => Math.hypot(cosas.robot.position.x - jugador.x, cosas.robot.position.z - jugador.z) < 3.5;
  function fusionar() {
    if (!fusionado && !cercaDelRobot()) return;
    fusionado = !fusionado;
    if (!fusionado) { // el compañero vuelve a salir adelante tuyo
      let x = jugador.x - Math.sin(mirarY) * 2.2, z = jugador.z - Math.cos(mirarY) * 2.2;
      cosas.robot.position.set(x, 0, z);
    }
    cosas.robot.visible = !fusionado;
    cosas.brazos.visible = fusionado;
    const destello = document.getElementById("destello");
    destello.classList.remove("ya"); void destello.offsetWidth; destello.classList.add("ya");
  }
  // nadie atraviesa el inodoro ni al robot
  function chocar(o, radio) {
    const dx = jugador.x - o.x, dz = jugador.z - o.z, d = Math.hypot(dx, dz);
    if (d < radio && d > 0) { jugador.x = o.x + dx / d * radio; jugador.z = o.z + dz / d * radio; }
  }

  // ── Jugador ──
  const jugador = new THREE.Vector3(0, 0, 0);
  let caida = 0, mirarX = 0, mirarY = 0, jugando = false;
  const teclas = new Set();
  const inicio = document.getElementById("inicio");

  inicio.addEventListener("click", () => renderer.domElement.requestPointerLock());
  document.addEventListener("pointerlockchange", () => {
    jugando = document.pointerLockElement === renderer.domElement;
    inicio.hidden = jugando;
    teclas.clear();
  });
  addEventListener("mousemove", e => {
    if (!jugando) return;
    mirarY -= e.movementX * .0023;
    mirarX = Math.max(-1.5, Math.min(1.5, mirarX - e.movementY * .0023));
  });
  addEventListener("keydown", e => {
    teclas.add(e.code);
    if (jugando && e.code === "KeyE" && !e.repeat) fusionar();
    if (jugando) e.preventDefault();
  });
  addEventListener("keyup", e => teclas.delete(e.code));
  addEventListener("blur", () => teclas.clear());

  function mover(dt) {
    const adelante = (teclas.has("KeyW") ? 1 : 0) - (teclas.has("KeyS") ? 1 : 0);
    const costado = (teclas.has("KeyD") ? 1 : 0) - (teclas.has("KeyA") ? 1 : 0);
    if (adelante || costado) {
      const vel = teclas.has("ShiftLeft") || teclas.has("ShiftRight") ? CORRER : CAMINAR;
      const paso = vel * dt / Math.hypot(adelante, costado); // en diagonal no va más rápido
      const sen = Math.sin(mirarY), cos = Math.cos(mirarY);
      jugador.x += (-sen * adelante + cos * costado) * paso;
      jugador.z += (-cos * adelante - sen * costado) * paso;
      const lejos = Math.hypot(jugador.x, jugador.z);
      if (lejos > LIMITE) { jugador.x *= LIMITE / lejos; jugador.z *= LIMITE / lejos; }
    }
    chocar(cosas.inodoro, cosas.inodoro.r);
    if (!fusionado) chocar(cosas.robot.position, .9);
    if (teclas.has("Space") && jugador.y === 0) caida = SALTO;
    caida -= GRAVEDAD * dt;
    jugador.y = Math.max(0, jugador.y + caida * dt);
    if (jugador.y === 0) caida = 0;
  }

  let antes = 0;
  function cuadro(ms) {
    const dt = Math.min((ms - antes) / 1000, .05);
    antes = ms;
    const ancho = innerWidth, alto = innerHeight;
    if (renderer.domElement.style.width !== ancho + "px" || renderer.domElement.style.height !== alto + "px") {
      renderer.setSize(ancho, alto);
      camara.aspect = ancho / alto;
      camara.updateProjectionMatrix();
    }
    if (jugando) mover(dt);
    cosas.animar(ms / 1000);
    if (!fusionado) cosas.robot.rotation.y = Math.atan2(jugador.x - cosas.robot.position.x, jugador.z - cosas.robot.position.z);
    ojos += ((fusionado ? 3.4 : OJOS) - ojos) * Math.min(1, dt * 6);
    aviso.textContent = !jugando ? "" : fusionado ? "E para separarte" : cercaDelRobot() ? "E para fusionarte" : "";
    camara.position.set(jugador.x, jugador.y + ojos, jugador.z);
    camara.rotation.set(mirarX, mirarY, 0);
    renderer.render(scene, camara);
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
