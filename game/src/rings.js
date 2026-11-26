// Skyline Courier — the ring course: glowing gates, scoring and the timer.
// One clear job: the mission the pilot flies.
window.SK = window.SK || {};
(function () {
  const THREE = window.THREE;
  let rings = [];
  let nextIndex = 0;
  let parClock = 0;

  function buildRings(scene) {
    rings = SK.RING_COURSE.map((spot, i) => {
      const geo = new THREE.TorusGeometry(SK.CONFIG.ringRadius, 1.3, 12, 40);
      const mat = new THREE.MeshBasicMaterial({ color: 0x35c8ff, transparent: true, opacity: 0.85 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(spot.x, spot.y, spot.z);
      // Face the ring toward the previous ring so the pilot sees a gate, not an edge.
      const prev = SK.RING_COURSE[(i + SK.RING_COURSE.length - 1) % SK.RING_COURSE.length];
      mesh.lookAt(prev.x, prev.y, prev.z);
      scene.add(mesh);
      // A small floating number plate under each ring.
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(7, 7, 0.6),
        new THREE.MeshBasicMaterial({ color: 0x1c2f45 }));
      plate.position.set(spot.x, spot.y - SK.CONFIG.ringRadius - 6, spot.z);
      plate.lookAt(prev.x, prev.y, prev.z);
      scene.add(plate);
      return { mesh, plate, passed: false, index: i };
    });
    highlightNext();
    return rings;
  }

  function highlightNext() {
    rings.forEach((r, i) => {
      if (r.passed) {
        r.mesh.material.color.setHex(0x37d67a); // passed: green
        r.mesh.material.opacity = 0.45;
      } else if (i === nextIndex) {
        r.mesh.material.color.setHex(0xffb020); // next: amber, bright
        r.mesh.material.opacity = 1.0;
      } else {
        r.mesh.material.color.setHex(0x35c8ff); // later: cyan
        r.mesh.material.opacity = 0.6;
      }
    });
  }

  // Call every frame while flying. Returns the ring just passed, or null.
  function updateRings(dt, time) {
    if (nextIndex >= rings.length) return null;
    const ring = rings[nextIndex];
    const p = SK.planePos;
    const d = Math.sqrt(
      (p.x - ring.mesh.position.x) ** 2 +
      (p.y - ring.mesh.position.y) ** 2 +
      (p.z - ring.mesh.position.z) ** 2);
    // Pulse the next ring so it reads from far away.
    const s = 1 + 0.06 * Math.sin(time * 4);
    ring.mesh.scale.set(s, s, s);
    if (d < SK.CONFIG.ringRadius - 1) {
      ring.passed = true;
      nextIndex++;
      const st = SK.state;
      st.ringsPassed++;
      let gained = SK.CONFIG.ringScore;
      if (time - parClock < 25) gained += 50; // quick gate: time bonus
      st.score += gained;
      parClock = time;
      highlightNext();
      return { ring, gained };
    }
    return null;
  }

  function resetRings() {
    nextIndex = 0;
    parClock = 0;
    rings.forEach((r) => { r.passed = false; });
    highlightNext();
  }

  function setRingsPassed(n) {
    nextIndex = Math.min(n, rings.length);
    rings.forEach((r, i) => { r.passed = i < nextIndex; });
    if (nextIndex > 0) parClock = 0;
    highlightNext();
  }

  function ringsLeft() { return rings.length - nextIndex; }

  SK.buildRings = buildRings;
  SK.updateRings = updateRings;
  SK.resetRings = resetRings;
  SK.setRingsPassed = setRingsPassed;
  SK.ringsLeft = ringsLeft;
})();
