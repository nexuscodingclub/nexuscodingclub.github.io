import * as THREE from 'three';

(() => {
  const canvas = document.getElementById('constellation-field');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%&*()';
  const mouse = { x: -1000, y: -1000 };
  let width = 0;
  let height = 0;
  let nodes = [];
  let beams = [];
  let animationFrame;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    nodes = Array.from({ length: 90 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: Math.random() * 0.4 + 0.1,
      char: chars[Math.floor(Math.random() * chars.length)]
    }));

    beams = Array.from({ length: 25 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      length: Math.random() * 100 + 50,
      speed: Math.random() * 6 + 3,
      opacity: Math.random() * 0.5 + 0.3
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    beams.forEach((beam) => {
      beam.y -= beam.speed;
      if (beam.y + beam.length < 0) {
        beam.y = height + 100;
        beam.x = Math.random() * width;
      }

      const gradient = ctx.createLinearGradient(beam.x, beam.y, beam.x, beam.y + beam.length);
      const beamColor = beam.x < width / 2 ? '231, 101, 255' : '75, 226, 255';
      gradient.addColorStop(0, `rgba(${beamColor}, ${beam.opacity})`);
      gradient.addColorStop(1, 'transparent');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(beam.x, beam.y);
      ctx.lineTo(beam.x, beam.y + beam.length);
      ctx.stroke();
    });

    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 0.5;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const first = nodes[i];
        const second = nodes[j];
        const distance = Math.hypot(first.x - second.x, first.y - second.y);
        if (distance < 120) {
          ctx.strokeStyle = `rgba(117, 145, 208, ${0.16 * (1 - distance / 120)})`;
          ctx.beginPath();
          ctx.moveTo(first.x, first.y);
          ctx.lineTo(second.x, second.y);
          ctx.stroke();
        }
      }
    }

    nodes.forEach((node) => {
      node.y += node.vy;
      if (node.y > height + 20) {
        node.y = -20;
        node.x = Math.random() * width;
      }

      const distance = Math.hypot(mouse.x - node.x, mouse.y - node.y);
      if (distance < 180 || Math.random() > 0.98) {
        node.char = chars[Math.floor(Math.random() * chars.length)];
      }
      if (distance < 180) {
        const glowColor = node.x < width / 2 ? '231, 101, 255' : '75, 226, 255';
        ctx.strokeStyle = `rgba(${glowColor}, ${0.58 * (1 - distance / 180)})`;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }

      ctx.fillStyle = distance < 180
        ? (node.x < width / 2 ? '#ed78ff' : '#70eaff')
        : 'rgba(143, 160, 202, 0.42)';
      ctx.fillText(node.char, node.x, node.y);
    });

    animationFrame = window.requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.cancelAnimationFrame(animationFrame);
    else draw();
  });

  resize();
  draw();
})();

function initBrainScene() {
  const canvas = document.getElementById('brain-3d');
  if (!canvas || !window.WebGLRenderingContext) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    console.warn('The 3D workshop brain could not start.', error);
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 50);
  camera.position.set(0, 0, 12);
  const brain = new THREE.Group();
  scene.add(brain);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  scene.add(new THREE.AmbientLight(0xa8c8ff, 1.05));
  const pinkLight = new THREE.PointLight(0xe44dff, 46, 9);
  pinkLight.position.set(-3.2, 1.6, 4.5);
  scene.add(pinkLight);
  const cyanLight = new THREE.PointLight(0x39dfff, 48, 9);
  cyanLight.position.set(3.2, 1.2, 4.5);
  scene.add(cyanLight);
  const rimLight = new THREE.DirectionalLight(0xc5d9ff, 1.4);
  rimLight.position.set(0, 4, -3);
  scene.add(rimLight);

  const routes = [
    [[.12,1.88],[.42,1.88],[.42,1.55],[.72,1.55],[.72,1.18],[1.02,1.18],[1.02,.84],[1.37,.84]],
    [[.12,1.55],[.25,1.55],[.25,1.24],[.52,1.24],[.52,.93],[.88,.93],[.88,.57],[1.42,.57]],
    [[.14,1.1],[.38,1.1],[.38,.78],[.64,.78],[.64,.48],[1.1,.48],[1.1,.18],[1.45,.18]],
    [[.12,.68],[.32,.68],[.32,.4],[.72,.4],[.72,.08],[1.27,.08],[1.27,-.18],[1.48,-.18]],
    [[.12,.22],[.4,.22],[.4,-.05],[.86,-.05],[.86,-.34],[1.4,-.34]],
    [[.12,-.22],[.3,-.22],[.3,-.5],[.65,-.5],[.65,-.82],[1.12,-.82],[1.12,-1.1],[1.39,-1.1]],
    [[.12,-.62],[.43,-.62],[.43,-.9],[.78,-.9],[.78,-1.22],[1.22,-1.22],[1.22,-1.48]],
    [[.16,-1.05],[.35,-1.05],[.35,-1.32],[.68,-1.32],[.68,-1.6],[1.02,-1.6]],
    [[.18,-1.48],[.43,-1.48],[.43,-1.73],[.75,-1.73]],
    [[.49,2.06],[.49,1.82],[.82,1.82],[.82,1.53],[1.15,1.53]],
    [[.97,1.23],[1.18,1.23],[1.18,1.02],[1.42,1.02]],
    [[.72,-.35],[.72,-.65],[.94,-.65],[.94,-.93]],
    [[.56,.57],[.56,.32],[.39,.32],[.39,.06]],
    [[1.03,-1.3],[.88,-1.3],[.88,-1.48],[.72,-1.48]]
  ];
  const nodePositions = [
    [.42,1.55],[.72,1.18],[1.02,.84],[.52,.93],[.88,.57],[.64,.48],[1.1,.18],
    [.72,.08],[1.27,-.18],[.86,-.34],[.65,-.82],[1.12,-1.1],[.78,-1.22],[.68,-1.6],[.49,1.82],[1.18,1.02],
    [.39,.06],[.94,-.93],[.43,-1.73]
  ];

  function makeHalf(color, side) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 2.05);
    shape.bezierCurveTo(.28, 2.34, .62, 2.34, .79, 2.08);
    shape.bezierCurveTo(1.02, 2.05, 1.13, 1.82, 1.03, 1.61);
    shape.bezierCurveTo(1.43, 1.66, 1.64, 1.38, 1.46, 1.11);
    shape.bezierCurveTo(1.82, 1.02, 1.92, .7, 1.65, .43);
    shape.bezierCurveTo(1.95, .22, 1.82, -.14, 1.53, -.32);
    shape.bezierCurveTo(1.84, -.64, 1.64, -.99, 1.32, -1.08);
    shape.bezierCurveTo(1.54, -1.43, 1.36, -1.8, .98, -1.76);
    shape.bezierCurveTo(.83, -2.1, .48, -2.33, .2, -2.12);
    shape.bezierCurveTo(.1, -2.04, .04, -2.06, 0, -2.1);
    shape.lineTo(0, 2.05);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: .48,
      steps: 1,
      bevelEnabled: true,
      bevelSegments: 6,
      bevelThickness: .14,
      bevelSize: .11,
      curveSegments: 12
    });
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhysicalMaterial({
      color,
      metalness: .42,
      roughness: .3,
      clearcoat: .9,
      clearcoatRoughness: .2,
      emissive: color,
      emissiveIntensity: .16
    });
    const half = new THREE.Group();
    half.position.x = side * .085;
    half.scale.x = side;
    half.add(new THREE.Mesh(geometry, material));

    const traceMaterial = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const glowMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false });
    const zOnSurface = (x, y) => .66 - .07 * (x / 1.8) ** 2 - .045 * (y / 2.3) ** 2;
    const routeGroup = new THREE.Group();
    routeGroup.position.z = .02;
    routes.forEach((route, index) => {
      const points = route.map(([x, y]) => new THREE.Vector3(x, y, zOnSurface(x, y)));
      const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(18, points.length * 7), .012, 5, false), traceMaterial);
      routeGroup.add(tube);
      if (index % 2 === 0) {
        const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(18, points.length * 7), .032, 5, false), glowMaterial);
        routeGroup.add(glow);
      }
    });
    half.add(routeGroup);

    const nodeGeometry = new THREE.SphereGeometry(.035, 12, 10);
    const nodeGlowGeometry = new THREE.SphereGeometry(.078, 12, 10);
    nodePositions.forEach(([x, y], index) => {
      const z = zOnSurface(x, y) + .045;
      const node = new THREE.Mesh(nodeGeometry, new THREE.MeshBasicMaterial({ color: index % 3 === 0 ? 0xffffff : color, toneMapped: false }));
      node.position.set(x, y, z);
      half.add(node);
      if (index % 2 === 0) {
        const aura = new THREE.Mesh(nodeGlowGeometry, glowMaterial);
        aura.position.copy(node.position);
        half.add(aura);
      }
    });

    [[.58,1.43,.2,.16],[1.15,.05,.22,.16],[.56,-1.02,.2,.15],[.94,-1.54,.17,.13]].forEach(([x,y,w,h], index) => {
      const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, .035)),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: .9, toneMapped: false })
      );
      outline.position.set(x, y, zOnSurface(x,y) + .055);
      half.add(outline);
      const pins = new THREE.Mesh(new THREE.BoxGeometry(.025, h * .58, .018), traceMaterial);
      pins.position.set(x + (index % 2 ? -.045 : .045), y, zOnSurface(x,y) + .078);
      half.add(pins);
    });

    brain.add(half);
  }

  makeHalf(0xd94df5, -1);
  makeHalf(0x43dff7, 1);

  const seam = new THREE.Mesh(
    new THREE.CylinderGeometry(.018, .018, 4.12, 12),
    new THREE.MeshBasicMaterial({ color: 0xd5faff, toneMapped: false })
  );
  seam.position.set(0, -.02, .72);
  brain.add(seam);

  const waveMaterialPink = new THREE.LineBasicMaterial({ color: 0xb84ce2, transparent: true, opacity: .34, toneMapped: false });
  const waveMaterialCyan = new THREE.LineBasicMaterial({ color: 0x39a9e8, transparent: true, opacity: .3, toneMapped: false });
  for (let row = 0; row < 5; row++) {
    const points = [];
    for (let step = 0; step <= 100; step++) {
      const x = -4.4 + step * .088;
      const y = -2.35 + row * .18 + Math.sin(x * 1.3 + row * .55) * .16;
      points.push(new THREE.Vector3(x, y, -1.05 - row * .025));
    }
    const wave = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), row % 2 ? waveMaterialCyan : waveMaterialPink);
    scene.add(wave);
  }

  const sparkleCount = 150;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  const sparkleColors = new Float32Array(sparkleCount * 3);
  for (let index = 0; index < sparkleCount; index++) {
    const x = (Math.random() - .5) * 8.5;
    const y = (Math.random() - .5) * 5.2;
    sparklePositions[index * 3] = x;
    sparklePositions[index * 3 + 1] = y;
    sparklePositions[index * 3 + 2] = -1 + Math.random() * .5;
    const color = new THREE.Color(x < 0 ? 0xe45cff : 0x55dfff);
    sparkleColors[index * 3] = color.r;
    sparkleColors[index * 3 + 1] = color.g;
    sparkleColors[index * 3 + 2] = color.b;
  }
  const sparkleGeometry = new THREE.BufferGeometry();
  sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
  sparkleGeometry.setAttribute('color', new THREE.BufferAttribute(sparkleColors, 3));
  const sparkles = new THREE.Points(sparkleGeometry, new THREE.PointsMaterial({ size: .025, vertexColors: true, transparent: true, opacity: .68, sizeAttenuation: true, toneMapped: false }));
  scene.add(sparkles);

  let targetY = 0;
  let targetX = 0;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const aspect = bounds.width / bounds.height;
    const viewHeight = Math.max(5.25, 3.9 / aspect);
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(bounds.width, bounds.height, false);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (event) => {
    if (reduceMotion) return;
    const bounds = canvas.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) return;
    targetY = ((event.clientX - bounds.left) / bounds.width - .5) * .3;
    targetX = ((event.clientY - bounds.top) / bounds.height - .5) * .12;
  }, { passive: true });

  const clock = new THREE.Clock();
  let frameId;
  function render() {
    if (document.hidden) return;
    const time = clock.getElapsedTime();
    brain.rotation.y += ((reduceMotion ? 0 : Math.sin(time * .42) * .16) + targetY - brain.rotation.y) * .035;
    brain.rotation.x += ((reduceMotion ? 0 : Math.sin(time * .31) * .035) + targetX - brain.rotation.x) * .035;
    brain.position.y = reduceMotion ? 0 : Math.sin(time * .7) * .07;
    sparkles.rotation.z = reduceMotion ? 0 : Math.sin(time * .12) * .025;
    renderer.render(scene, camera);
    frameId = window.requestAnimationFrame(render);
  }
  resize();
  render();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.cancelAnimationFrame(frameId);
    else render();
  });
}

initBrainScene();
