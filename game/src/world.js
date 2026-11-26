// Skyline Courier — world building: island terrain, sea, runway, village,
// trees, clouds and lighting. One clear job: everything the plane flies over.
window.SK = window.SK || {};
(function () {
  const THREE = window.THREE;

  // Deterministic terrain height. Island radius ~680; sea outside it.
  function terrainHeight(x, z) {
    const r = Math.sqrt(x * x + z * z);
    const mask = Math.max(0, 1 - Math.pow(Math.max(0, r - 420) / 300, 2));
    let h = 26 * Math.sin(x * 0.008 + 1.7) * Math.cos(z * 0.007)
          + 16 * Math.sin(x * 0.02) * Math.sin(z * 0.017 + 0.6)
          + 10 * Math.sin((x + z) * 0.013 + 2.0);
    // Big mountain in the north-east.
    const dx = x - 380, dz = z + 300;
    h += 95 * Math.exp(-(dx * dx + dz * dz) / (2 * 150 * 150));
    // A second hill in the south-west.
    const ex = x + 300, ez = z - 320;
    h += 45 * Math.exp(-(ex * ex + ez * ez) / (2 * 130 * 130));
    h = Math.max(0, h) * mask;
    // Flatten a corridor around the runway so takeoffs are fair.
    const runDist = Math.abs(x); // runway runs along z at x = 0
    const nearRun = Math.abs(z) < 300;
    if (nearRun && runDist < 60) {
      const t = Math.min(1, runDist / 60);
      const blend = t * t * (3 - 2 * t); // smoothstep
      h = 3 + (h - 3) * blend;
    }
    return h;
  }
  SK.terrainHeight = terrainHeight;

  function buildTerrain(scene) {
    const geo = new THREE.PlaneGeometry(1600, 1600, 96, 96);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const sand = new THREE.Color(0xd9c28a);
    const grass = new THREE.Color(0x5d8f4a);
    const rock = new THREE.Color(0x8a7f72);
    const snow = new THREE.Color(0xeef2f5);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);
      if (h < 4) c.copy(sand);
      else if (h < 42) c.copy(grass);
      else if (h < 95) c.copy(rock);
      else c.copy(snow);
      // Gentle variation so the island reads at a glance.
      const v = 0.92 + 0.16 * Math.abs(Math.sin(x * 0.11 + z * 0.07));
      colors[i * 3] = c.r * v; colors[i * 3 + 1] = c.g * v; colors[i * 3 + 2] = c.b * v;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = false;
    scene.add(mesh);
  }

  function buildSea(scene) {
    const geo = new THREE.PlaneGeometry(5200, 5200);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0x2e6f9e, transparent: true, opacity: 0.94 });
    const sea = new THREE.Mesh(geo, mat);
    sea.position.y = SK.CONFIG.seaLevel;
    scene.add(sea);
  }

  function buildRunway(scene) {
    const g = new THREE.Group();
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(26, 1, 520),
      new THREE.MeshLambertMaterial({ color: 0x3a3d42 }));
    strip.position.set(0, 3.0, 0);
    g.add(strip);
    // Centreline dashes.
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 });
    for (let z = -240; z <= 240; z += 30) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 14), dashMat);
      dash.position.set(0, 3.6, z);
      g.add(dash);
    }
    // Threshold bars at both ends.
    for (const zEnd of [-248, 248]) {
      for (let k = -2; k <= 2; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 10), dashMat);
        bar.position.set(k * 4.4, 3.6, zEnd);
        g.add(bar);
      }
    }
    // Edge lights: small amber posts along both sides.
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    for (let z = -250; z <= 250; z += 50) {
      for (const xSide of [-13.5, 13.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 0.8), lightMat);
        post.position.set(xSide, 4.2, z);
        g.add(post);
      }
    }
    scene.add(g);
  }

  function buildVillage(scene) {
    const palette = [0xe8dcc8, 0xd98a6a, 0x9db8c8, 0xe0b45c, 0xc8c8c8];
    const spots = [
      [55, 60], [78, 30], [60, -40], [90, -90], [52, -140],
      [-58, 80], [-80, 20], [-62, -60], [-95, -120], [70, 150],
    ];
    for (let i = 0; i < spots.length; i++) {
      const [x, z] = spots[i];
      const w = 12 + (i % 3) * 5, d = 10 + (i % 2) * 6, h = 8 + (i % 4) * 4;
      const y = terrainHeight(x, z);
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshLambertMaterial({ color: palette[i % palette.length] }));
      house.position.set(x, y + h / 2, z);
      scene.add(house);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.72, 5, 4),
        new THREE.MeshLambertMaterial({ color: 0xa44a2e }));
      roof.position.set(x, y + h + 2.5, z);
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);
    }
    // Control tower beside the runway.
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 5, 34, 8),
      new THREE.MeshLambertMaterial({ color: 0xd8d8d8 }));
    tower.position.set(34, terrainHeight(34, 40) + 17, 40);
    scene.add(tower);
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(12, 7, 12),
      new THREE.MeshLambertMaterial({ color: 0x2e5f8a }));
    cab.position.set(34, terrainHeight(34, 40) + 37, 40);
    scene.add(cab);
  }

  function buildTrees(scene) {
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2a });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x3f7a34 });
    let placed = 0, tries = 0;
    while (placed < 90 && tries < 600) {
      tries++;
      const x = (Math.random() * 2 - 1) * 620;
      const z = (Math.random() * 2 - 1) * 620;
      if (Math.abs(x) < 70 && Math.abs(z) < 320) continue; // keep the runway clear
      const h = terrainHeight(x, z);
      if (h < 4 || h > 60) continue;
      const s = 0.8 + Math.random() * 0.9;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.8 * s, 1.1 * s, 6 * s, 6), trunkMat);
      trunk.position.set(x, h + 3 * s, z);
      scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(5 * s, 12 * s, 7), leafMat);
      crown.position.set(x, h + (6 + 6) * s, z);
      scene.add(crown);
      placed++;
    }
  }

  function buildClouds(scene) {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 16; i++) {
      const puff = new THREE.Group();
      const n = 3 + (i % 3);
      for (let k = 0; k < n; k++) {
        const r = 12 + Math.random() * 14;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
        ball.position.set(k * 14 - n * 7, Math.random() * 4, Math.random() * 8 - 4);
        ball.scale.y = 0.45;
        puff.add(ball);
      }
      puff.position.set((Math.random() * 2 - 1) * 900, 130 + Math.random() * 70, (Math.random() * 2 - 1) * 900);
      scene.add(puff);
    }
  }

  SK.buildWorld = function (scene) {
    scene.background = new THREE.Color(0x8fc0e8);
    scene.fog = new THREE.Fog(0x9fc6e8, 500, 2400);
    const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a6b4a, 0.85);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.0);
    sun.position.set(300, 500, 200);
    scene.add(sun);
    buildTerrain(scene);
    buildSea(scene);
    buildRunway(scene);
    buildVillage(scene);
    buildTrees(scene);
    buildClouds(scene);
  };
})();
