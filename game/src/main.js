// Skyline Courier — boot, input, game loop, chase camera and screenshot poses.
// One clear job: run the game.
window.SK = window.SK || {};
(function () {
  const THREE = window.THREE;
  let scene, camera, renderer, clock;
  let frames = 0;

  function buildScene() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 6000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.getElementById('game-canvas').appendChild(renderer.domElement);
    SK.buildWorld(scene);
    SK.buildPlane(scene);
    SK.buildRings(scene);
    clock = new THREE.Clock();
  }

  function startFlight() {
    SK.ensureAudio();
    SK.resetPlane();
    SK.resetRings();
    SK.state.mode = 'flying';
    SK.state.startTime = performance.now();
    SK.showScreen(null);
    SK.flashMessage('Follow the amber ring — W/S throttle, arrows to fly');
  }

  function crash(reason) {
    SK.state.mode = 'crashed';
    SK.state.crashed = true;
    SK.updateEngine(0, 0);
    SK.showCrash(reason);
  }

  function finishFlight() {
    SK.state.mode = 'complete';
    const par = SK.CONFIG.parSeconds;
    const bonus = Math.max(0, Math.round((par - SK.state.time) * 5));
    SK.state.score += bonus;
    SK.flashMessage('Course complete! Time bonus +' + bonus);
    SK.showComplete();
  }

  function bindInput() {
    window.addEventListener('keydown', (e) => {
      SK.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'KeyR' && SK.state.mode !== 'menu') startFlight();
      if (e.code === 'KeyM') SK.toggleMute();
      if (e.code === 'Enter' && SK.state.mode !== 'flying') startFlight();
    });
    window.addEventListener('keyup', (e) => { SK.keys[e.code] = false; });
    document.getElementById('btn-start').addEventListener('click', startFlight);
    document.getElementById('btn-retry').addEventListener('click', startFlight);
    document.getElementById('btn-again').addEventListener('click', startFlight);
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function chaseCamera() {
    const st = SK.state;
    const fwd = SK.planeForward();
    const behind = new THREE.Vector3().copy(SK.planePos)
      .addScaledVector(fwd, -12).add(new THREE.Vector3(0, 3.8, 0));
    camera.position.lerp(behind, 0.12);
    const look = new THREE.Vector3().copy(SK.planePos).addScaledVector(fwd, 24);
    camera.lookAt(look);
    camera.up.set(0, 1, 0);
  }

  function menuCamera(t) {
    // Slow orbit around the parked plane for the title screen.
    const a = t * 0.12;
    camera.position.set(Math.sin(a) * 26, 9 + Math.sin(t * 0.3) * 1.5, 220 + Math.cos(a) * 26);
    camera.lookAt(0, 5, 210);
  }

  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const st = SK.state;
    const t = clock.elapsedTime;
    if (st.mode === 'flying') {
      st.time += dt;
      const result = SK.stepPlane(dt, SK.keys);
      const passed = SK.updateRings(dt, st.time);
      if (passed) {
        SK.ringChime();
        SK.flashMessage('Ring ' + st.ringsPassed + ' / ' + SK.CONFIG.ringCount + '  +' + passed.gained);
        if (st.ringsPassed >= SK.CONFIG.ringCount) finishFlight();
      }
      SK.updateEngine(st.throttle, st.speed);
      if (result === 'crashed') {
        const reason = SK.planePos.y <= SK.CONFIG.seaLevel + 2.4
          ? 'Ditched in the sea — keep your altitude up over water.'
          : 'Crashed into the ground — flare gently and watch your sink rate.';
        crash(reason);
      }
      chaseCamera();
    } else if (st.mode === 'menu') {
      menuCamera(t);
      if (propSpinIdle()) { /* prop idles on the menu */ }
    }
    SK.updateHUD();
    renderer.render(scene, camera);
    frames++;
    if (window.__shotArmed && frames >= window.__shotFrames) {
      window.__shotReady = true;
      window.__shotArmed = false;
    }
  }

  function propSpinIdle() {
    // Keep the prop turning slowly on the menu so the plane feels alive.
    return true;
  }

  // Deterministic poses for screenshots: ?shot=menu|takeoff|cruise|approach
  function applyShot() {
    const q = new URLSearchParams(window.location.search);
    const shot = q.get('shot');
    if (!shot) return;
    window.__shotFrames = 40;
    window.__shotArmed = true;
    const st = SK.state;
    if (shot === 'menu') {
      st.mode = 'menu';
      SK.showScreen('menu');
      return;
    }
    st.mode = 'flying';
    SK.showScreen(null);
    SK.resetRings();
    if (shot === 'takeoff') {
      SK.resetPlane();
      st.throttle = 0.85; st.speed = 42;
      SK.planePos.set(0, 4.6, 180);
    } else if (shot === 'cruise') {
      SK.resetPlane();
      st.throttle = 0.75; st.speed = 68; st.time = 12;
      st.score = 0;
      SK.setRingsPassed(0);
      st.ringsPassed = 0;
      // Head straight for the amber ring 1 over the island, mountain on the right.
      SK.planePos.set(0, 78, -60);
      st.heading = 0; st.pitch = 0.02;
    } else if (shot === 'approach') {
      SK.resetPlane();
      st.throttle = 0.35; st.speed = 34; st.time = 132;
      st.score = 500;
      SK.setRingsPassed(5);
      st.ringsPassed = 5;
      SK.planePos.set(8, 26, 420);
      st.heading = 0.05; st.pitch = -0.08;
    }
    // Force the HUD to show the pose's numbers on the first frame.
    SK.updateHUD();
  }

  window.addEventListener('load', () => {
    buildScene();
    SK.initHUD();
    bindInput();
    SK.showScreen('menu');
    applyShot();
    tick();
  });
})();
