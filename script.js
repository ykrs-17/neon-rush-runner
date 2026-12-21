const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const modeBadge = document.getElementById('mode-badge');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');

const GROUND_Y = 410;
let highScore = localStorage.getItem('neonRushHighScore') || 0;
highScoreEl.textContent = highScore;

// Modes: 'RUN', 'SKATE', 'FLY', 'BIKE', 'CAR'
const MODES = {
  RUN:   { name: '🏃 RUNNING',     color: '#00f3ff', speedMult: 1.0,  w: 36, h: 56 },
  SKATE: { name: '🛹 SKATING',     color: '#00ff88', speedMult: 1.25, w: 44, h: 56 },
  FLY:   { name: '🚀 JETPACK FLY', color: '#ffea00', speedMult: 1.35, w: 48, h: 42 },
  BIKE:  { name: '🏍️ CYBER BIKE',  color: '#ff5500', speedMult: 1.5,  w: 68, h: 44 },
  CAR:   { name: '🏎️ NEON CAR',    color: '#ff007f', speedMult: 1.65, w: 86, h: 40 }
};

let state = {
  running: false,
  score: 0,
  baseSpeed: 6,
  frame: 0,
  mode: 'RUN',
  modeTimer: 0,
  gridOffset: 0
};

let player = {
  x: 110,
  y: GROUND_Y - 56,
  vy: 0,
  gravity: 0.75,
  jumpForce: -14,
  jumpsLeft: 1,
  sliding: false,
  slideTimer: 0
};

let obstacles = [];
let powerups = [];
let particles = [];
let keys = { up: false, down: false };

function setMode(newMode) {
  state.mode = newMode;
  state.modeTimer = newMode === 'RUN' ? 0 : 600;
  modeBadge.textContent = `MODE: ${MODES[newMode].name}`;
  modeBadge.style.color = MODES[newMode].color;
  modeBadge.style.borderColor = MODES[newMode].color;
  player.sliding = false;
  spawnParticles(player.x + 20, player.y + 20, MODES[newMode].color, 25);
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      life: 25 + Math.random() * 15,
      color
    });
  }
}

function resetGame() {
  state.running = true;
  state.score = 0;
  state.baseSpeed = 6;
  state.frame = 0;
  obstacles = [];
  powerups = [];
  particles = [];
  setMode('RUN');
  player.y = GROUND_Y - MODES.RUN.h;
  player.vy = 0;
  overlay.style.display = 'none';
  requestAnimationFrame(loop);
}

function jump() {
  if (!state.running) return;
  if (state.mode === 'FLY') return;

  if (player.jumpsLeft > 0) {
    player.vy = state.mode === 'SKATE' ? -13.5 : player.jumpForce;
    player.jumpsLeft--;
    player.sliding = false;
    spawnParticles(player.x + 15, player.y + MODES[state.mode].h, MODES[state.mode].color, 10);
  }
}

function slide() {
  if (!state.running) return;
  if (state.mode === 'RUN' || state.mode === 'SKATE') {
    if (player.y + MODES[state.mode].h >= GROUND_Y - 2) {
      player.sliding = true;
      player.slideTimer = 32;
    } else {
      player.vy += 8;
    }
  }
}

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) {
    if (!keys.up) jump();
    keys.up = true;
  }
  if (['ArrowDown', 'KeyS'].includes(e.code)) {
    if (!keys.down) slide();
    keys.down = true;
  }
});

window.addEventListener('keyup', (e) => {
  if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) keys.up = false;
  if (['ArrowDown', 'KeyS'].includes(e.code)) keys.down = false;
});

// Touch Controls for Mobile
let touchStartY = 0;
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  touchStartY = e.touches[0].clientY;
  keys.up = true;
  jump();
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const deltaY = e.touches[0].clientY - touchStartY;
  if (deltaY > 35) {
    keys.up = false;
    slide();
  }
}, { passive: false });

canvas.addEventListener('touchend', () => {
  keys.up = false;
});

startBtn.addEventListener('click', resetGame);

function spawnObstacle() {
  const isAirDrone = Math.random() < 0.35;
  if (isAirDrone) {
    obstacles.push({
      x: canvas.width + 40,
      y: GROUND_Y - 92,
      w: 44,
      h: 32,
      type: 'DRONE'
    });
  } else {
    const h = 38 + Math.random() * 24;
    obstacles.push({
      x: canvas.width + 40,
      y: GROUND_Y - h,
      w: 34,
      h: h,
      type: 'BARRIER'
    });
  }
}

function spawnPowerup() {
  const types = ['SKATE', 'FLY', 'BIKE', 'CAR'];
  const chosen = types[Math.floor(Math.random() * types.length)];
  powerups.push({
    x: canvas.width + 40,
    y: GROUND_Y - 75 - Math.random() * 80,
    r: 18,
    mode: chosen
  });
}

function update() {
  state.frame++;
  const currentSpec = MODES[state.mode];
  const speed = (state.baseSpeed + Math.min(state.score / 500, 7)) * currentSpec.speedMult;

  state.score += Math.round(speed * 0.15);
  scoreEl.textContent = state.score;

  if (state.mode !== 'RUN') {
    state.modeTimer--;
    if (state.modeTimer <= 0) {
      setMode('RUN');
    }
  }

  if (player.sliding) {
    player.slideTimer--;
    if (player.slideTimer <= 0) player.sliding = false;
  }

  const activeH = player.sliding ? currentSpec.h * 0.5 : currentSpec.h;

  if (state.mode === 'FLY') {
    if (keys.up) {
      player.vy -= 0.85;
    } else {
      player.vy += 0.45;
    }
    player.vy = Math.max(-7, Math.min(7, player.vy));
    player.y += player.vy;
    if (player.y < 30) { player.y = 30; player.vy = 0; }
    if (player.y + activeH > GROUND_Y) { player.y = GROUND_Y - activeH; player.vy = 0; }
    if (state.frame % 2 === 0) spawnParticles(player.x, player.y + activeH / 2, '#ffea00', 1);
  } else {
    player.vy += player.gravity;
    player.y += player.vy;

    if (player.y + activeH >= GROUND_Y) {
      player.y = GROUND_Y - activeH;
      player.vy = 0;
      player.jumpsLeft = state.mode === 'SKATE' ? 2 : 1;
    }
  }

  if (state.frame % Math.max(48, Math.floor(105 - speed * 3)) === 0) {
    spawnObstacle();
  }
  if (state.frame % 320 === 0) {
    spawnPowerup();
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.x -= speed;

    const pBox = { x: player.x + 4, y: player.y + 4, w: currentSpec.w - 8, h: activeH - 6 };
    if (
      pBox.x < obs.x + obs.w &&
      pBox.x + pBox.w > obs.x &&
      pBox.y < obs.y + obs.h &&
      pBox.y + pBox.h > obs.y
    ) {
      if (state.mode === 'BIKE' || state.mode === 'CAR') {
        spawnParticles(obs.x + obs.w / 2, obs.y + obs.h / 2, currentSpec.color, 20);
        state.score += 100;
        obstacles.splice(i, 1);
        continue;
      } else {
        endGame();
        return;
      }
    }

    if (obs.x + obs.w < 0) obstacles.splice(i, 1);
  }

  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.x -= speed;

    const distX = Math.abs(p.x - (player.x + currentSpec.w / 2));
    const distY = Math.abs(p.y - (player.y + activeH / 2));

    if (distX < p.r + currentSpec.w / 2 && distY < p.r + activeH / 2) {
      setMode(p.mode);
      state.score += 50;
      powerups.splice(i, 1);
      continue;
    }

    if (p.x + p.r < 0) powerups.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life--;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  state.gridOffset = (state.gridOffset + speed) % 50;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Synthwave Background Grid
  ctx.strokeStyle = 'rgba(0, 243, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let x = -state.gridOffset; x < canvas.width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }

  // Neon Ground Floor
  ctx.fillStyle = '#11112b';
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
  ctx.strokeStyle = MODES[state.mode].color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(canvas.width, GROUND_Y);
  ctx.stroke();

  // Draw Powerup Orbs
  powerups.forEach(p => {
    const m = MODES[p.mode];
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = m.color;
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#070712';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.mode, p.x, p.y);
    ctx.restore();
  });

  // Draw Obstacles
  obstacles.forEach(obs => {
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = obs.type === 'DRONE' ? '#ffea00' : '#ff2a55';
    ctx.fillStyle = obs.type === 'DRONE' ? '#ffea00' : '#ff2a55';
    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    ctx.restore();
  });

  // Draw Player based on active Mode
  const spec = MODES[state.mode];
  const activeH = player.sliding ? spec.h * 0.5 : spec.h;
  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = spec.color;
  ctx.fillStyle = spec.color;

  if (state.mode === 'CAR') {
    ctx.fillRect(player.x, player.y + 14, spec.w, activeH - 20);
    ctx.fillRect(player.x + 16, player.y, spec.w - 36, 16);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(player.x + 18, player.y + activeH - 4, 9, 0, Math.PI * 2);
    ctx.arc(player.x + spec.w - 18, player.y + activeH - 4, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.mode === 'BIKE') {
    ctx.fillRect(player.x + 10, player.y + 10, spec.w - 20, activeH - 18);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(player.x + 14, player.y + activeH - 6, 10, 0, Math.PI * 2);
    ctx.arc(player.x + spec.w - 14, player.y + activeH - 6, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.mode === 'SKATE') {
    ctx.fillRect(player.x + 6, player.y, spec.w - 12, activeH - 8);
    ctx.fillStyle = '#fff';
    ctx.fillRect(player.x, player.y + activeH - 6, spec.w, 6);
  } else {
    ctx.fillRect(player.x, player.y, spec.w, activeH);
    if (state.mode === 'FLY') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(player.x - 8, player.y + 8, 8, 22);
    }
  }
  ctx.restore();

  // Draw Particles
  particles.forEach(pt => {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = pt.life / 40;
    ctx.fillRect(pt.x, pt.y, 4, 4);
  });
  ctx.globalAlpha = 1;
}

function endGame() {
  state.running = false;
  if (state.score > highScore) {
    highScore = state.score;
    localStorage.setItem('neonRushHighScore', highScore);
    highScoreEl.textContent = highScore;
  }
  overlay.querySelector('h1').textContent = 'SYSTEM CRASHED';
  overlay.querySelector('p').innerHTML = `Final Score: <b>${state.score}</b> &bull; High Score: <b>${highScore}</b>`;
  startBtn.textContent = 'PLAY AGAIN';
  overlay.style.display = 'flex';
}

function loop() {
  if (!state.running) return;
  update();
  draw();
  requestAnimationFrame(loop);
}
