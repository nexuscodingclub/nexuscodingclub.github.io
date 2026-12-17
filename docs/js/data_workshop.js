// Resolve the shared site files from docs/js/ for both a nested preview and the live site.
const siteRoot = new URL('../', import.meta.url);

async function loadComponent(name) {
  const placeholder = document.getElementById(`${name}-placeholder`);
  if (!placeholder) return;

  const response = await fetch(new URL(`components/${name}.html`, siteRoot));
  if (!response.ok) throw new Error(`${response.status} loading ${response.url}`);

  // Resolve the templates' root-relative links before inserting their images into the page.
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const component = template.content.querySelector(name === 'navbar' ? 'nav#mainNav' : 'footer');
  if (!component) throw new Error(`Missing ${name} in ${response.url}`);

  for (const element of component.querySelectorAll('a[href^="/"], img[src^="/"]')) {
    const attribute = element.hasAttribute('href') ? 'href' : 'src';
    const path = element.getAttribute(attribute);
    if (!path.startsWith('//')) element.setAttribute(attribute, new URL(path.slice(1), siteRoot).href);
  }

  placeholder.replaceWith(component);
  if (name === 'navbar') initMobileMenu(component);
  window.dispatchEvent(new CustomEvent(`${name}:loaded`, { detail: { [name]: component } }));
}

function initMobileMenu(nav) {
  const toggle = nav.querySelector('#mobile-menu-button');
  const menu = nav.querySelector('#mobile-menu');
  const close = nav.querySelector('#close-menu-button');
  const page = document.querySelector('.dm-page-shell');
  const desktop = window.matchMedia('(min-width: 1024px)');

  toggle.setAttribute('aria-controls', menu.id);
  toggle.setAttribute('aria-expanded', 'false');
  close.setAttribute('aria-label', 'Close main menu');
  menu.querySelector('#menu-overlay').classList.remove('opacity-0');
  menu.querySelector('#menu-content').classList.remove('translate-x-full');
  menu.querySelectorAll('a').forEach(link => link.classList.remove('-translate-x-8', 'opacity-0'));

  function setOpen(open) {
    menu.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('dm-menu-open', open);
    page.inert = open;
    if (open) close.focus();
    else if (!desktop.matches) toggle.focus();
  }

  toggle.addEventListener('click', () => setOpen(true));
  menu.addEventListener('click', event => {
    if (event.target.closest('#close-menu-button, #menu-overlay, a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.classList.contains('hidden')) setOpen(false);
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches) setOpen(false);
  });
}

for (const name of ['navbar', 'footer']) {
  loadComponent(name).catch(error => console.error(`Unable to load workshop ${name}.`, error));
}

(() => {
  const canvas = document.getElementById('constellation-field');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const theme = getComputedStyle(document.documentElement);
  const mustard = theme.getPropertyValue('--mustard').trim();
  const teal = theme.getPropertyValue('--teal').trim();
  const warmWhite = theme.getPropertyValue('--text-white').trim();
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
      gradient.addColorStop(0, beam.x < width / 2 ? mustard : teal);
      gradient.addColorStop(1, 'transparent');
      ctx.globalAlpha = beam.opacity;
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
    ctx.strokeStyle = teal;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const first = nodes[i];
        const second = nodes[j];
        const distance = Math.hypot(first.x - second.x, first.y - second.y);
        if (distance < 120) {
          ctx.globalAlpha = 0.16 * (1 - distance / 120);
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
      const accent = node.x < width / 2 ? mustard : teal;
      if (distance < 180 || Math.random() > 0.98) {
        node.char = chars[Math.floor(Math.random() * chars.length)];
      }
      if (distance < 180) {
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.58 * (1 - distance / 180);
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }

      ctx.fillStyle = distance < 180 ? accent : warmWhite;
      ctx.globalAlpha = distance < 180 ? 1 : 0.21;
      ctx.fillText(node.char, node.x, node.y);
    });
    ctx.globalAlpha = 1;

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

async function initBrainScene() {
  const canvas = document.getElementById('brain-3d');
  const artwork = document.getElementById('brain-artwork');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!canvas || !artwork || motion.matches || !window.WebGL2RenderingContext) return;

  // Keep the original image visible underneath the model, even if WebGL fails.
  const [THREE] = await Promise.all([import('three'), artwork.decode()]);
  const texture = new THREE.Texture(artwork);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-256, 256, 256, -256, 1, 1200);
  camera.position.z = 600;

  const brain = new THREE.Group();
  const centreX = artwork.naturalWidth / 2;
  const centreY = 611;
  brain.position.y = artwork.naturalHeight / 2 - centreY;
  scene.add(brain);

  // Trace one silhouette in JPEG pixels, measuring x from the centre seam.
  const outline = new THREE.Shape();
  outline.moveTo(5, 429);
  outline.bezierCurveTo(5, 384, 64, 376, 79, 415);
  outline.bezierCurveTo(106, 414, 121, 436, 119, 463);
  outline.bezierCurveTo(136, 468, 145, 481, 146, 498);
  outline.bezierCurveTo(171, 505, 182, 531, 170, 556);
  outline.bezierCurveTo(188, 571, 199, 607, 184, 627);
  outline.bezierCurveTo(204, 663, 197, 725, 161, 734);
  outline.bezierCurveTo(161, 764, 139, 785, 106, 786);
  outline.bezierCurveTo(91, 846, 5, 848, 5, 790);
  outline.closePath();
  const rim = outline.getSpacedPoints(192);
  rim.pop(); // The last point repeats the first.

  // Each ring follows the outline, from the back through a bevel to the domed face.
  // Values are radius as a fraction of the outline, depth in pixels, and brightness.
  const rings = [
    [0, -66, .25], [.92, -51, .3], [1, -34, .5], [1, 32, .72],
    [.99, 42, 1], [.96, 50, 1], [.91, 57, 1], [.84, 64, 1],
    [.74, 71, 1], [.62, 76, 1], [.48, 80, 1], [.32, 83, 1],
    [.16, 85, 1], [0, 86, 1]
  ];

  const surface = new THREE.MeshPhongMaterial({
    map: texture, vertexColors: true, specular: 0x202020, shininess: 45
  });

  function addHemisphere(side) {
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const count = rim.length;
    for (const [radius, depth, shade] of rings) {
      const start = positions.length / 3;
      rim.forEach((point, i) => {
        // Project the JPEG straight onto the curved surface so the circuitry lines
        // up with the stationary artwork when viewed head on.
        const x = 75 + (point.x - 75) * radius;
        const y = (centreY - point.y) * radius;
        positions.push(x, y, depth);
        uvs.push((centreX + side * x) / artwork.naturalWidth, 1 - (centreY - y) / artwork.naturalHeight);
        colors.push(shade, shade, shade);

        if (!start) return;
        const a = start + i;
        const b = start + (i + 1) % count;
        indices.push(a, b, a - count, b, b - count, a - count);
      });
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const half = new THREE.Mesh(geometry, surface);
    half.scale.x = side;
    brain.add(half);
  }

  addHemisphere(-1);
  addHemisphere(1);
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * .82));
  const light = new THREE.DirectionalLight(0xffffff, .7);
  light.position.set(-.6, .9, 1.5);
  scene.add(light);

  function resize() {
    const size = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (size && size !== canvas.width) renderer.setSize(size, size, false);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  let targetX = 0;
  let targetY = 0;
  const hero = canvas.closest('.dm-hero');
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || motion.matches) return;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    targetX = THREE.MathUtils.clamp(y, -.5, .5) * .16;
    targetY = THREE.MathUtils.clamp(x, -.5, .5) * .32;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => {
    targetX = targetY = 0;
  });

  let visible = false;
  let frame;
  function render(now) {
    const time = now / 1000;
    brain.rotation.y += (Math.sin(time * .62) * .14 + targetY - brain.rotation.y) * .055;
    brain.rotation.x += (Math.sin(time * .47) * .05 + targetX - brain.rotation.x) * .055;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    canvas.style.visibility = motion.matches ? 'hidden' : 'visible';
    if (visible && !motion.matches && !document.hidden) frame = requestAnimationFrame(render);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  }).observe(canvas);
  motion.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
}

initBrainScene().catch((error) => {
  console.warn('Showing the original workshop artwork without 3D motion.', error);
});
