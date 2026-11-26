// Skyline Courier — the mail plane: its low-poly model and the flight model.
// One clear job: build the aircraft and make it fly, stall, land and crash.
window.SK = window.SK || {};
(function () {
  const THREE = window.THREE;
  const CFG = SK.CONFIG;

  let plane, prop, group;
  const pos = new THREE.Vector3(0, 4.5, 220); // parked on the runway, facing -Z
  let verticalSpeed = 0;

  function buildPlane(scene) {
    group = new THREE.Group();
    const cream = new THREE.MeshLambertMaterial({ color: 0xf2e6c8 });
    const red = new THREE.MeshLambertMaterial({ color: 0xc23b2a });
    const dark = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const glass = new THREE.MeshLambertMaterial({ color: 0x3a7ca8 });

    // Fuselage: a stretched cylinder pointing forward (-Z).
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.1, 7.5, 10), cream);
    body.rotation.x = Math.PI / 2;
    group.add(body);
    // Nose cone and spinner.
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.2, 10), red);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -4.8;
    group.add(nose);
    // Canopy.
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    canopy.position.set(0, 0.9, -0.6);
    canopy.scale.set(1, 0.85, 1.6);
    group.add(canopy);
    // Main wings.
    const wing = new THREE.Mesh(new THREE.BoxGeometry(13, 0.35, 2.4), red);
    wing.position.set(0, -0.15, 0.4);
    group.add(wing);
    // Tailplane and fin.
    const tail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, 1.5), red);
    tail.position.set(0, 0.35, 3.6);
    group.add(tail);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 1.8), red);
    fin.position.set(0, 1.1, 3.6);
    group.add(fin);
    // Propeller: two blades on a hub, spins with throttle.
    prop = new THREE.Group();
    const bladeMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    for (const a of [0, Math.PI]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.18), bladeMat);
      blade.rotation.z = a;
      prop.add(blade);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), dark);
    prop.add(hub);
    prop.position.z = -6.1;
    group.add(prop);
    // Fixed landing gear.
    for (const xSide of [-1.6, 1.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.6, 0.25), dark);
      leg.position.set(xSide, -1.6, -0.4);
      group.add(leg);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xSide, -2.4, -0.4);
      group.add(wheel);
    }
    // Tail wheel.
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 8), dark);
    tw.rotation.z = Math.PI / 2;
    tw.position.set(0, -1.5, 3.4);
    group.add(tw);

    plane = group;
    scene.add(group);
    return group;
  }

  function forwardVector() {
    const h = SK.state.heading, p = SK.state.pitch;
    return new THREE.Vector3(
      -Math.sin(h) * Math.cos(p),
      Math.sin(p),
      -Math.cos(h) * Math.cos(p));
  }

  function onRunway() {
    return Math.abs(pos.x) < 12 && Math.abs(pos.z) < 260;
  }

  // One physics step. Returns 'ok' | 'crashed'.
  function stepPlane(dt, keys) {
    const st = SK.state;
    // Throttle: W / S (or ArrowUp / ArrowDown when not pitching — W/S are throttle).
    if (keys['KeyW']) st.throttle = Math.min(1, st.throttle + dt * 0.6);
    if (keys['KeyS']) st.throttle = Math.max(0, st.throttle - dt * 0.8);
    // Pitch and roll from the arrow keys.
    const pitchIn = (keys['ArrowUp'] ? 1 : 0) - (keys['ArrowDown'] ? 1 : 0);
    const rollIn = (keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0);
    const yawIn = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    st.pitch = THREE.MathUtils.clamp(st.pitch + pitchIn * CFG.pitchRate * dt, -CFG.maxPitch, CFG.maxPitch);
    st.roll = THREE.MathUtils.clamp(st.roll + rollIn * CFG.rollRate * dt, -CFG.maxRoll, CFG.maxRoll);
    if (!rollIn) st.roll *= Math.max(0, 1 - dt * 1.4); // gentle auto-level
    if (!pitchIn) st.pitch *= Math.max(0, 1 - dt * 0.8);
    // Banked turn plus a little rudder.
    st.heading += (-st.roll * CFG.turnFromBank + yawIn * CFG.yawRate) * dt;

    // Speed chases the throttle setting; drag keeps it honest.
    const target = st.throttle * CFG.maxSpeed;
    st.speed += THREE.MathUtils.clamp(target - st.speed, -CFG.accel * dt * 1.6, CFG.accel * dt);

    const ground = SK.terrainHeight(pos.x, pos.z);
    const airborne = pos.y > ground + 2.2;
    // Lift: below minFlySpeed the wing gives up and the nose drops.
    let sink = 0;
    if (airborne) {
      if (st.speed < CFG.minFlySpeed) {
        sink = (CFG.minFlySpeed - st.speed) * 0.55;
        st.pitch = Math.max(st.pitch - dt * 0.35, -0.3);
      }
      verticalSpeed = st.speed * Math.sin(st.pitch) - sink;
    } else {
      verticalSpeed = 0;
    }
    const fwd = forwardVector();
    pos.x += fwd.x * st.speed * dt;
    pos.z += fwd.z * st.speed * dt;
    if (airborne) pos.y += verticalSpeed * dt;
    else pos.y = ground + 2.2;

    // Fuel: throttle burns it; a runway stop refuels.
    if (st.throttle > 0 && st.fuel > 0) st.fuel = Math.max(0, st.fuel - CFG.fuelDrain * st.throttle * dt);
    if (st.fuel <= 0) st.throttle = 0;
    if (!airborne && onRunway() && st.speed < 8) st.fuel = Math.min(CFG.fuelMax, st.fuel + dt * 25);

    // Spin the prop with throttle.
    if (prop) prop.rotation.z += (2 + st.throttle * 38) * dt;

    // Pose the model.
    plane.position.copy(pos);
    plane.rotation.order = 'YXZ';
    plane.rotation.y = st.heading;
    plane.rotation.x = st.pitch;   // nose up when pitch is positive
    plane.rotation.z = -st.roll;   // right bank drops the right wing

    // Ground / sea contact.
    const g2 = SK.terrainHeight(pos.x, pos.z);
    if (pos.y <= g2 + 2.2) {
      const hard = verticalSpeed < -9 || (airborne && st.speed > 45);
      const inSea = g2 <= SK.CONFIG.seaLevel + 0.6;
      if (inSea) return 'crashed';
      if (hard) return 'crashed';
      pos.y = g2 + 2.2; // a soft touchdown
    }
    // Island bounds: turn back gently if the pilot leaves the map.
    if (Math.abs(pos.x) > 780 || Math.abs(pos.z) > 780) {
      st.heading += Math.PI * dt * 0.25;
    }
    return 'ok';
  }

  function resetPlane() {
    pos.set(0, 4.5, 220);
    verticalSpeed = 0;
    const st = SK.state;
    st.speed = 0; st.throttle = 0; st.heading = 0;
    st.pitch = 0; st.roll = 0; st.fuel = CFG.fuelMax;
    st.time = 0; st.score = 0; st.ringsPassed = 0; st.crashed = false;
  }

  SK.buildPlane = buildPlane;
  SK.stepPlane = stepPlane;
  SK.resetPlane = resetPlane;
  SK.planePos = pos;
  SK.planeForward = forwardVector;
  SK.planeOnRunway = onRunway;
})();
