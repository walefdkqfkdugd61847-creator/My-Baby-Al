
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function Avatar3D({ mood = 'Happy' }) {
  const host = useRef(null);
  const moodRef = useRef(mood);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 1.35, 6.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffdfff, 0x251038, 2.0));

    const key = new THREE.DirectionalLight(0xffe5ff, 3.0);
    key.position.set(3, 5, 5);
    key.castShadow = true;
    scene.add(key);

    const rim = new THREE.PointLight(0xc044ff, 22, 12);
    rim.position.set(-3, 2, -2);
    scene.add(rim);

    const pink = new THREE.PointLight(0xff55ca, 10, 8);
    pink.position.set(3, 1, 2);
    scene.add(pink);

    const group = new THREE.Group();
    scene.add(group);

    const mat = (color, roughness = 0.72, metalness = 0) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness
      });

    const skin = mat(0xffd0c9);
    const hair = mat(0x17101f, 0.42);
    const hairGlow = mat(0x392044, 0.48);
    const hoodie = mat(0x21172d, 0.8);
    const trim = mat(0xd99cff, 0.35, 0.35);
    const white = mat(0xf8eaff, 0.45);
    const dark = mat(0x100b18, 0.65);

    function sphere(parent, material, position, scale, segments = 32) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, segments, 24),
        material
      );

      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);

      return mesh;
    }

    function roundedBox(parent, material, position, size) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(...size),
        material
      );

      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);

      return mesh;
    }

    // Legs and sneakers
    for (const x of [-0.29, 0.29]) {
      const leg = roundedBox(
        group,
        dark,
        [x, -0.82, 0],
        [0.28, 0.82, 0.3]
      );

      leg.rotation.z = x < 0 ? -0.035 : 0.035;

      roundedBox(
        group,
        white,
        [x, -1.28, 0.12],
        [0.42, 0.19, 0.56]
      );

      roundedBox(
        group,
        trim,
        [x, -1.18, 0.13],
        [0.36, 0.035, 0.43]
      );
    }

    // Hoodie body, sleeves and hands
    const torso = sphere(
      group,
      hoodie,
      [0, -0.08, 0],
      [0.67, 0.78, 0.42]
    );

    torso.rotation.z = -0.02;

    for (const x of [-0.67, 0.67]) {
      const sleeve = sphere(
        group,
        hoodie,
        [x, -0.12, 0],
        [0.23, 0.58, 0.24]
      );

      sleeve.rotation.z = x < 0 ? -0.24 : 0.24;

      sphere(
        group,
        skin,
        [x * 1.13, -0.53, 0.02],
        [0.16, 0.16, 0.16]
      );
    }

    sphere(
      group,
      trim,
      [0, -0.1, 0.405],
      [0.18, 0.16, 0.035]
    );

    // Hood
    sphere(
      group,
      hairGlow,
      [0, 0.77, -0.11],
      [0.73, 0.78, 0.55]
    );

    // Head
    const head = new THREE.Group();
    head.position.set(0, 0.82, 0.12);
    group.add(head);

    sphere(
      head,
      skin,
      [0, 0, 0.08],
      [0.62, 0.67, 0.53],
      40
    );

    sphere(
      head,
      hair,
      [0, 0.36, -0.05],
      [0.68, 0.48, 0.59],
      40
    );

    sphere(
      head,
      hair,
      [-0.53, -0.05, -0.02],
      [0.19, 0.63, 0.27]
    );

    sphere(
      head,
      hair,
      [0.53, -0.05, -0.02],
      [0.19, 0.63, 0.27]
    );

    // Hair bangs
    const bangs = [
      [-0.34, 0.25, 0.42, 0.27, 0.34, 0.18, -0.35],
      [-0.08, 0.3, 0.48, 0.25, 0.34, 0.18, -0.08],
      [0.18, 0.27, 0.45, 0.27, 0.34, 0.18, 0.25],
      [0.4, 0.16, 0.36, 0.22, 0.32, 0.17, 0.55]
    ];

    for (const [x, y, z, sx, sy, sz, rz] of bangs) {
      const bang = sphere(
        head,
        hairGlow,
        [x, y, z],
        [sx, sy, sz]
      );

      bang.rotation.z = rz;
    }

    // Face
    const eyeMat = mat(0x32152f, 0.3);
    const blushMat = mat(0xff91b8);

    const eyes = [];
    const brows = [];

    for (const x of [-0.22, 0.22]) {
      const eye = sphere(
        head,
        eyeMat,
        [x, -0.04, 0.565],
        [0.055, 0.085, 0.035],
        20
      );

      eyes.push(eye);

      sphere(
        head,
        white,
        [x - 0.012, -0.005, 0.596],
        [0.018, 0.025, 0.012],
        12
      );

      sphere(
        head,
        blushMat,
        [x * 1.55, -0.2, 0.51],
        [0.09, 0.045, 0.025],
        16
      );

      const brow = sphere(
        head,
        hair,
        [x, 0.105, 0.55],
        [0.075, 0.018, 0.018],
        16
      );

      brows.push(brow);
    }

    const mouth = sphere(
      head,
      mat(0x9c456e),
      [0, -0.22, 0.585],
      [0.07, 0.018, 0.025],
      20
    );

    // Floating crown
    const crown = new THREE.Group();
    crown.position.set(0, 1.57, 0.08);
    group.add(crown);

    const crownMat = mat(0xf0baff, 0.28, 0.45);

    const crownBase = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.025, 8, 32),
      crownMat
    );

    crownBase.rotation.x = Math.PI / 2;
    crown.add(crownBase);

    for (const [x, y] of [
      [-0.13, 0.08],
      [0, 0.19],
      [0.13, 0.08]
    ]) {
      const point = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 12),
        crownMat
      );

      point.position.set(x, y, 0);
      crown.add(point);
    }

    // Display platform
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.28, 0.13, 64),
      mat(0x21132e, 0.28, 0.65)
    );

    platform.position.y = -1.48;
    platform.receiveShadow = true;
    group.add(platform);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.14, 0.025, 12, 80),
      new THREE.MeshBasicMaterial({
        color: 0xd45cff
      })
    );

    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.39;
    group.add(ring);

    // Responsive renderer
    const resize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);

      renderer.setSize(w, h, false);

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    // Pointer interaction
    let frame = 0;
    let pointerX = 0;

    const onPointer = (event) => {
      const rect = container.getBoundingClientRect();

      if (!rect.width) return;

      pointerX =
        ((event.clientX - rect.left) / rect.width - 0.5) * 0.5;
    };

    container.addEventListener('pointermove', onPointer);

    // Animation loop
    const animate = () => {
      frame = requestAnimationFrame(animate);

      const t = performance.now() * 0.001;

      group.position.y = Math.sin(t * 1.5) * 0.045;

      group.rotation.y +=
        (pointerX - group.rotation.y) * 0.025;

      head.rotation.z = Math.sin(t * 0.8) * 0.025;
      crown.rotation.y = Math.sin(t) * 0.18;

      // Mood expressions
      const currentMood = moodRef.current;

      const angry = currentMood === 'Angry';
      const sad = currentMood === 'Sad';
      const excited = currentMood === 'Excited';
      const shy = currentMood === 'Shy';

      eyes.forEach((eye, index) => {
        eye.scale.y = sad
          ? 0.11
          : excited
            ? 0.105
            : angry
              ? 0.045
              : shy
                ? 0.06
                : 0.085;

        eye.position.y = sad ? -0.075 : -0.04;

        brows[index].rotation.z = angry
          ? index === 0 ? -0.35 : 0.35
          : sad
            ? index === 0 ? 0.25 : -0.25
            : 0;

        brows[index].position.y = angry ? 0.13 : 0.105;
      });

      mouth.scale.set(
        angry ? 0.055 : excited ? 0.09 : 0.07,
        sad ? 0.012 : excited ? 0.065 : shy ? 0.012 : 0.025,
        0.025
      );

      mouth.position.y = sad ? -0.25 : -0.22;

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();

      container.removeEventListener('pointermove', onPointer);

      scene.traverse((obj) => {
        if (!obj.isMesh) return;

        obj.geometry?.dispose();

        if (Array.isArray(obj.material)) {
          obj.material.forEach((material) => material.dispose());
        } else {
          obj.material?.dispose();
        }
      });

      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      className="avatar3d"
      ref={host}
      role="img"
      aria-label={`Animated 3D companion, mood: ${mood}`}
    />
  );
}
