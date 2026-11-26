// Skyline Courier — HUD, attitude indicator and the menu / crash / complete screens.
// One clear job: everything the pilot reads and taps.
window.SK = window.SK || {};
(function () {
  let el = {};
  let attitudeCtx = null;
  let flashUntil = 0;

  function collectElements() {
    const ids = ['hud-speed', 'hud-alt', 'hud-hdg', 'hud-thr', 'hud-fuel', 'hud-score',
      'hud-rings', 'hud-time', 'hud-msg', 'attitude', 'screen-menu', 'screen-crash',
      'screen-done', 'done-score', 'done-time', 'crash-reason'];
    for (const id of ids) el[id] = document.getElementById(id);
    attitudeCtx = el['attitude'].getContext('2d');
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function drawAttitude(pitch, roll) {
    const ctx = attitudeCtx;
    if (!ctx) return;
    const W = 120, H = 120, cx = W / 2, cy = H / 2;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-roll);
    const horizon = pitch * 90; // pitch in radians -> pixels
    // Sky above the horizon, ground below it.
    ctx.fillStyle = '#7fb6e8';
    ctx.fillRect(-70, -70 + horizon, 140, 70 - horizon + 70);
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(-70, horizon, 140, 140);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-70, horizon); ctx.lineTo(70, horizon); ctx.stroke();
    ctx.restore();
    // Fixed wings marker and bezel.
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(cx - 22, cy - 2, 16, 4);
    ctx.fillRect(cx + 6, cy - 2, 16, 4);
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  }

  function flashMessage(text) {
    if (el['hud-msg']) {
      el['hud-msg'].textContent = text;
      el['hud-msg'].style.opacity = '1';
      flashUntil = performance.now() + 2200;
    }
  }

  function updateHUD() {
    const st = SK.state;
    if (el['hud-speed']) el['hud-speed'].textContent = Math.round(st.speed * 1.94) + ' kt';
    if (el['hud-alt']) el['hud-alt'].textContent = Math.round(SK.planePos.y * 3.28) + ' ft';
    const hdg = ((THREE.MathUtils.radToDeg(st.heading) % 360) + 360) % 360;
    if (el['hud-hdg']) el['hud-hdg'].textContent = String(Math.round(hdg)).padStart(3, '0') + '°';
    if (el['hud-thr']) el['hud-thr'].textContent = Math.round(st.throttle * 100) + '%';
    if (el['hud-fuel']) {
      el['hud-fuel'].textContent = Math.round(st.fuel) + '%';
      el['hud-fuel'].style.color = st.fuel < 25 ? '#ff6b5e' : '#ffffff';
    }
    if (el['hud-score']) el['hud-score'].textContent = st.score;
    if (el['hud-rings']) el['hud-rings'].textContent = st.ringsPassed + ' / ' + SK.CONFIG.ringCount;
    if (el['hud-time']) el['hud-time'].textContent = fmtTime(st.time);
    if (el['hud-msg'] && performance.now() > flashUntil) el['hud-msg'].style.opacity = '0';
    drawAttitude(st.pitch, st.roll);
  }

  function showScreen(name) {
    for (const key of ['screen-menu', 'screen-crash', 'screen-done']) {
      if (el[key]) el[key].style.display = (key === 'screen-' + name) ? 'flex' : 'none';
    }
  }

  function showCrash(reason) {
    if (el['crash-reason']) el['crash-reason'].textContent = reason;
    const cs = document.getElementById('crash-score');
    if (cs) cs.textContent = SK.state.score;
    showScreen('crash');
  }

  function showComplete() {
    if (el['done-score']) el['done-score'].textContent = SK.state.score;
    if (el['done-time']) el['done-time'].textContent = fmtTime(SK.state.time);
    showScreen('done');
  }

  SK.initHUD = collectElements;
  SK.updateHUD = updateHUD;
  SK.flashMessage = flashMessage;
  SK.showScreen = showScreen;
  SK.showCrash = showCrash;
  SK.showComplete = showComplete;
  SK.fmtTime = fmtTime;
})();
