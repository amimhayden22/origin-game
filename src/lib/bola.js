import { bantu } from './tempo.js';
// Dibuat otomatis oleh port_bola.py dari kode yang diunggah pengguna.
export function buatBola(canvas, ui = {}) {
  const ctx = canvas?.getContext('2d');
            const AudioFX = {
                ctx: null,
                enabled: true,

                init() {
                    if (!this.ctx) {
                        const AC = window.AudioContext || window.webkitAudioContext;
                        if (AC) this.ctx = new AC();
                    }
                    if (this.ctx && this.ctx.state === 'suspended') {
                        this.ctx.resume();
                    }
                },

                beep(freq, dur, type = 'square', offset = 0, vol = 0.08, endFreq = null) {
                    if (!this.enabled) return;
                    try {
                        this.init();
                        if (!this.ctx) return;
                        const now = this.ctx.currentTime + offset;
                        const osc = this.ctx.createOscillator();
                        const gain = this.ctx.createGain();
                        osc.type = type;
                        osc.frequency.setValueAtTime(freq, now);
                        if (endFreq !== null) {
                            osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
                        }
                        gain.gain.setValueAtTime(vol, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        osc.connect(gain);
                        gain.connect(this.ctx.destination);
                        osc.start(now);
                        osc.stop(now + dur + 0.01);
                    } catch (e) {}
                },

                playJump() { this.beep(260, 0.09, 'triangle', 0, 0.11, 520); },
                playRubber() { this.beep(220, 0.16, 'triangle', 0, 0.13, 760); },
                playRing() {
                    this.beep(880, 0.06, 'square', 0, 0.07);
                    this.beep(1320, 0.11, 'square', 0.06, 0.07);
                },
                playCheckpoint() {
                    this.beep(587, 0.07, 'square', 0, 0.07);
                    this.beep(880, 0.07, 'square', 0.07, 0.07);
                    this.beep(1175, 0.14, 'square', 0.14, 0.07);
                },
                playInflate() { this.beep(180, 0.18, 'sawtooth', 0, 0.06, 460); },
                playDeflate() { this.beep(460, 0.18, 'sawtooth', 0, 0.06, 170); },
                playPop() {
                    this.beep(240, 0.08, 'sawtooth', 0, 0.12, 60);
                    this.beep(120, 0.14, 'square', 0.05, 0.09, 40);
                },
                playLevelClear() {
                    const notes = [523, 659, 784, 1046];
                    notes.forEach((n, i) => this.beep(n, 0.12, 'square', i * 0.1, 0.08));
                },
                playGameOver() {
                    const notes = [440, 392, 349, 261];
                    notes.forEach((n, i) => this.beep(n, 0.15, 'square', i * 0.13, 0.08));
                },
                playCheat() {
                    const notes = [659, 784, 1046, 1318, 1568];
                    notes.forEach((n, i) => this.beep(n, 0.08, 'triangle', i * 0.06, 0.1));
                },
                playClick() { this.beep(900, 0.025, 'square', 0, 0.04); }
            };
            const W = 256;
            const H = 224;
            const HUD_H = 28;
            const VIEW_H = H - HUD_H; // 196 px
            const TILE = 24;

            
            const LEVELS = [
                {
                    name: 'Level 1: Pemula',
                    map: [
                        '##############################',
                        '#............................#',
                        '#............................#',
                        '#........R.........R.........#',
                        '#.......###.......###........#',
                        '#.............H..............#',
                        '#..S....^....###....C...R..E.#',
                        '#####..####.......#####..#####',
                        '##############################'
                    ]
                },
                {
                    name: 'Level 2: Kolam Air',
                    map: [
                        '##################################',
                        '#................................#',
                        '#...........R.....R..............#',
                        '#.....................#######....#',
                        '#..S..I...............#.....#....#',
                        '#######WWWWWWWWWWWW####..D..#..E.#',
                        '#.....#WWWWWWWWWWWW#........######',
                        '#.....#WW^WWWWWW^WW#..C..R.......#',
                        '##################################'
                    ]
                },
                {
                    name: 'Level 3: Tantangan',
                    map: [
                        '####################################',
                        '#..................................#',
                        '#........R..............R..........#',
                        '#.......###...........#####........#',
                        '#.........................#........#',
                        '#..S.........M......C.....#..I.....#',
                        '#####..B...#####...###..####WWWWWW##',
                        '#......#...#...#...#.......#WWWWWW##',
                        '#..R...#^^^#...#^^^#...R...#WWWWWW##',
                        '####################################'
                    ]
                }
            ];

            // Let's refine Level 2 & Level 3 maps so every ring, water pool, deflator, narrow gap, and exit is 100% reachable & fun!
            LEVELS[1].map = [
                '##################################',
                '#................................#',
                '#............R.....R.............#',
                '#................................#',
                '#..S...I..................D......#',
                '########WWWWWWWWWWWW#######..#####',
                '#......#WWWWWWWWWWWW#............#',
                '#......#WWW^WWWW^WWW#..C...R...E.#',
                '##################################'
            ];

            LEVELS[2].map = [
                '####################################',
                '#..................................#',
                '#.........R...............R........#',
                '#........###............#####......#',
                '#..................................#',
                '#..S..........M.....C.........D..E.#',
                '#####..B....#####..####WWWWWW#######',
                '#......#....#...#..#..#WWWWWW#.....#',
                '#......#^^^^#...#..I..#WW^^WW#.....#',
                '####################################'
            ];
  const state = { screen: 'MENU', levelIdx: 0, lives: 3, score: 0, skorAwal: 0, highScore: 0, invincible: false,
    grid: [], rows: 0, cols: 0, rings: [], checkpoints: [], enemies: [], exit: { x: 0, y: 0, open: false }, particles: [],
    ball: { x: 48, y: 48, vx: 0, vy: 0, big: false, onGround: false, inWater: false, alive: true, respawnTimer: 0 },
    spawn: { x: 48, y: 48, big: false }, camX: 0, camY: 0, tick: 0, toastText: '', toastTimer: 0, cheatBuffer: '' };
  const input = { left: false, right: false, jump: false };
  const KUNCI = 'rekorBola';
  try { state.highScore = +localStorage.getItem(KUNCI) || 0; } catch {}
  function updateHighScore() {
    if (state.score > state.highScore) { state.highScore = state.score; try { localStorage.setItem(KUNCI, String(state.score)); } catch {} }
  }
  function showToast(text, duration = 120) { state.toastText = text; state.toastTimer = duration; }
            function loadLevel(idx, resetScoreAndLives = false) {
                if (resetScoreAndLives) {
                    state.lives = 3;
                    state.score = 0;
                }
                state.levelIdx = idx;
                state.skorAwal = state.score;
                const raw = LEVELS[idx].map;
                state.rows = raw.length;
                state.cols = raw[0].length;
                state.grid = [];
                state.rings = [];
                state.checkpoints = [];
                state.enemies = [];
                state.particles = [];
                state.exit = { x: 0, y: 0, open: false };

                for (let r = 0; r < state.rows; r++) {
                    const rowArr = [];
                    for (let c = 0; c < state.cols; c++) {
                        const ch = raw[r][c] || '.';
                        if (ch === 'S') {
                            state.spawn = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, big: false };
                            rowArr.push('.');
                        } else if (ch === 'R' || ch === 'H') {
                            state.rings.push({
                                x: c * TILE + TILE / 2,
                                y: r * TILE + TILE / 2,
                                type: ch === 'R' ? 'V' : 'H',
                                collected: false
                            });
                            rowArr.push('.');
                        } else if (ch === 'C') {
                            state.checkpoints.push({
                                x: c * TILE + TILE / 2,
                                y: r * TILE + TILE / 2,
                                active: false
                            });
                            rowArr.push('.');
                        } else if (ch === 'E') {
                            state.exit = { x: c * TILE, y: r * TILE, open: false };
                            rowArr.push('.');
                        } else if (ch === 'M') {
                            state.enemies.push({
                                x: c * TILE + TILE / 2,
                                y: r * TILE + TILE / 2,
                                vx: 1.15,
                                minX: (c - 2) * TILE + TILE / 2,
                                maxX: (c + 2) * TILE + TILE / 2
                            });
                            rowArr.push('.');
                        } else {
                            rowArr.push(ch);
                        }
                    }
                    state.grid.push(rowArr);
                }

                respawnBall();
                state.screen = 'PLAYING';
                showToast(LEVELS[idx].name, 100);
            }

            function respawnBall() {
                state.ball.x = state.spawn.x;
                state.ball.y = state.spawn.y;
                state.ball.vx = 0;
                state.ball.vy = 0;
                state.ball.big = state.spawn.big;
                state.ball.onGround = false;
                state.ball.inWater = false;
                state.ball.alive = true;
                state.ball.respawnTimer = 0;
            }

            function getBallRadius() {
                return state.ball.big ? 13.5 : 9;
            }

            function getTile(c, r) {
                if (r < 0 || r >= state.rows || c < 0 || c >= state.cols) return '#';
                return state.grid[r][c];
            }

            function isSolidTile(ch) {
                return ch === '#' || ch === 'B';
            }
            function spawnPopParticles(x, y) {
                for (let i = 0; i < 16; i++) {
                    const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
                    const spd = 1.5 + Math.random() * 3.2;
                    state.particles.push({
                        x, y,
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd,
                        life: 24 + Math.floor(Math.random() * 14),
                        color: i % 3 === 0 ? '#ff9999' : '#e62222'
                    });
                }
            }

            function killBall() {
                if (!state.ball.alive || state.invincible) return;
                state.ball.alive = false;
                state.ball.respawnTimer = 45;
                AudioFX.playPop();
                spawnPopParticles(state.ball.x, state.ball.y);
                state.lives--;
            }

            function updatePhysics() {
                state.tick++;
                if (state.toastTimer > 0) state.toastTimer--;

                // Update particles
                for (let i = state.particles.length - 1; i >= 0; i--) {
                    const p = state.particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.12;
                    p.life--;
                    if (p.life <= 0) state.particles.splice(i, 1);
                }

                // Update patrolling spider spikes
                for (const en of state.enemies) {
                    en.x += en.vx;
                    if (en.x < en.minX || en.x > en.maxX) {
                        en.vx = -en.vx;
                    }
                }

                const b = state.ball;
                if (!b.alive) {
                    b.respawnTimer--;
                    if (b.respawnTimer <= 0) {
                        if (state.lives <= 0) {
                            updateHighScore();
                            AudioFX.playGameOver();
                            state.screen = 'GAME_OVER';
                        } else {
                            respawnBall();
                        }
                    }
                    return;
                }

                const r = getBallRadius();

                // Check if center is in water
                const centerTile = getTile(Math.floor(b.x / TILE), Math.floor(b.y / TILE));
                b.inWater = (centerTile === 'W');

                // Horizontal input
                const accel = b.inWater ? 0.26 : 0.42;
                const maxSpd = b.inWater ? 2.6 : 3.4;
                if (input.left) b.vx -= accel;
                if (input.right) b.vx += accel;

                // Friction
                b.vx *= b.onGround ? 0.84 : (b.inWater ? 0.90 : 0.93);
                if (Math.abs(b.vx) < 0.05) b.vx = 0;
                if (b.vx > maxSpd) b.vx = maxSpd;
                if (b.vx < -maxSpd) b.vx = -maxSpd;

                // Vertical forces (Gravity vs Buoyancy)
                if (b.inWater) {
                    if (b.big) {
                        // Big ball floats upward in water!
                        b.vy -= 0.24;
                        if (b.vy < -3.0) b.vy = -3.0;
                    } else {
                        // Small ball sinks gently in water
                        b.vy += 0.16;
                        if (b.vy > 2.4) b.vy = 2.4;
                    }
                } else {
                    b.vy += 0.38;
                    if (b.vy > 9.5) b.vy = 9.5;
                }

                // Jump
                if (input.jump) {
                    if (b.onGround) {
                        b.vy = b.big ? -7.2 : -7.6;
                        b.onGround = false;
                        AudioFX.playJump();
                    } else if (b.inWater && b.big && b.vy <= 0.6) {
                        // Allow big ball to hop out of water surface
                        const aboveTile = getTile(Math.floor(b.x / TILE), Math.floor((b.y - r - 4) / TILE));
                        if (aboveTile !== 'W') {
                            b.vy = -6.8;
                            AudioFX.playJump();
                        }
                    }
                }

                // Move X & Resolve X Collisions
                b.x += b.vx;
                resolveAxisCollision('x');

                // Move Y & Resolve Y Collisions
                b.onGround = false;
                b.y += b.vy;
                resolveAxisCollision('y');

                // Check Tile Triggers (Spikes, Inflator, Deflator)
                const minC = Math.floor((b.x - r + 2) / TILE);
                const maxC = Math.floor((b.x + r - 2) / TILE);
                const minR = Math.floor((b.y - r + 2) / TILE);
                const maxR = Math.floor((b.y + r - 2) / TILE);

                for (let rr = minR; rr <= maxR; rr++) {
                    for (let cc = minC; cc <= maxC; cc++) {
                        const t = getTile(cc, rr);
                        if (t === '^' || t === 'v') {
                            killBall();
                            return;
                        } else if (t === 'I' && !b.big) {
                            b.big = true;
                            b.y -= 5; // Prevent clipping into floor
                            AudioFX.playInflate();
                            showToast('Bola Besar! Mengapung di air', 90);
                        } else if (t === 'D' && b.big) {
                            b.big = false;
                            AudioFX.playDeflate();
                            showToast('Bola Kecil! Bisa lewat celah', 90);
                        }
                    }
                }

                // Check Spider Spike Enemies
                for (const en of state.enemies) {
                    const dx = b.x - en.x;
                    const dy = b.y - en.y;
                    if (Math.hypot(dx, dy) < r + 8) {
                        killBall();
                        return;
                    }
                }

                // Check Rings
                let remaining = 0;
                for (const ring of state.rings) {
                    if (!ring.collected) {
                        const dx = b.x - ring.x;
                        const dy = b.y - ring.y;
                        if (Math.hypot(dx, dy) < r + 10) {
                            ring.collected = true;
                            state.score += 500;
                            AudioFX.playRing();
                        } else {
                            remaining++;
                        }
                    }
                }
                if (remaining === 0 && !state.exit.open) {
                    state.exit.open = true;
                    showToast('Semua cincin didapat! Pintu terbuka!', 100);
                }

                // Check Checkpoints
                for (const cp of state.checkpoints) {
                    if (!cp.active && Math.hypot(b.x - cp.x, b.y - cp.y) < r + 10) {
                        cp.active = true;
                        state.spawn = { x: cp.x, y: cp.y, big: b.big };
                        state.score += 250;
                        AudioFX.playCheckpoint();
                        showToast('Checkpoint Tersimpan!', 85);
                    }
                }

                // Check Exit Gate
                if (state.exit.open) {
                    const ex = state.exit.x + TILE / 2;
                    const ey = state.exit.y + TILE / 2;
                    if (Math.hypot(b.x - ex, b.y - ey) < r + 10) {
                        state.score += 1000;
                        updateHighScore();
                        AudioFX.playLevelClear();
                        if (state.levelIdx + 1 >= LEVELS.length) {
                            state.screen = 'VICTORY';
                        } else {
                            state.screen = 'LEVEL_CLEAR';
                        }
                        return;
                    }
                }

                // Smooth Camera Follow
                const maxCamX = Math.max(0, state.cols * TILE - W);
                const maxCamY = Math.max(0, state.rows * TILE - VIEW_H);
                const targetCamX = Math.max(0, Math.min(maxCamX, b.x - W / 2));
                const targetCamY = Math.max(0, Math.min(maxCamY, b.y - VIEW_H / 2));
                state.camX += (targetCamX - state.camX) * 0.16;
                state.camY += (targetCamY - state.camY) * 0.16;
            }

            function resolveAxisCollision(axis) {
                const b = state.ball;
                const r = getBallRadius();

                const minC = Math.floor((b.x - r) / TILE);
                const maxC = Math.floor((b.x + r) / TILE);
                const minR = Math.floor((b.y - r) / TILE);
                const maxR = Math.floor((b.y + r) / TILE);

                for (let rr = minR; rr <= maxR; rr++) {
                    for (let cc = minC; cc <= maxC; cc++) {
                        const t = getTile(cc, rr);
                        if (!isSolidTile(t)) continue;

                        const tx = cc * TILE;
                        const ty = rr * TILE;

                        if (axis === 'x') {
                            if (b.vx > 0) {
                                b.x = tx - r - 0.01;
                                b.vx = -b.vx * 0.25;
                            } else if (b.vx < 0) {
                                b.x = tx + TILE + r + 0.01;
                                b.vx = -b.vx * 0.25;
                            }
                        } else {
                            if (b.vy > 0) {
                                b.y = ty - r - 0.01;
                                if (t === 'B') {
                                    // Rubber bounce block!
                                    b.vy = -11.4;
                                    b.onGround = false;
                                    AudioFX.playRubber();
                                } else {
                                    b.vy = 0;
                                    b.onGround = true;
                                }
                            } else if (b.vy < 0) {
                                b.y = ty + TILE + r + 0.01;
                                b.vy = 0;
                            }
                        }
                    }
                }
            }
            function drawBrickTile(x, y) {
                ctx.fillStyle = '#B83B2A';
                ctx.fillRect(x, y, TILE, TILE);
                // Mortar lines
                ctx.fillStyle = '#E0C8B0';
                ctx.fillRect(x, y + 11, TILE, 2);
                ctx.fillRect(x, y + 23, TILE, 1);
                ctx.fillRect(x + 11, y, 2, 11);
                ctx.fillRect(x + 23, y + 13, 1, 10);
                ctx.fillRect(x + 5, y + 13, 2, 10);
                // Top highlight
                ctx.fillStyle = 'rgba(255,255,255,0.18)';
                ctx.fillRect(x, y, TILE, 2);
            }

            function drawRubberTile(x, y) {
                ctx.fillStyle = '#2667C9';
                ctx.fillRect(x, y, TILE, TILE);
                ctx.fillStyle = '#5CA0FF';
                ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
                ctx.fillRect(x + 2, y + 10, TILE - 4, 4);
                ctx.fillRect(x + 2, y + 18, TILE - 4, 4);
                ctx.strokeStyle = '#143975';
                ctx.lineWidth = 1;
                ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
            }

            function drawSpike(x, y, dir) {
                ctx.fillStyle = '#D8E0E8';
                ctx.strokeStyle = '#3A4654';
                ctx.lineWidth = 1.5;
                for (let i = 0; i < 2; i++) {
                    const sx = x + i * 12;
                    ctx.beginPath();
                    if (dir === 'up') {
                        ctx.moveTo(sx + 1, y + TILE);
                        ctx.lineTo(sx + 6, y + 5);
                        ctx.lineTo(sx + 11, y + TILE);
                    } else {
                        ctx.moveTo(sx + 1, y);
                        ctx.lineTo(sx + 6, y + TILE - 5);
                        ctx.lineTo(sx + 11, y);
                    }
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
            }

            function drawPump(x, y, isInflator) {
                ctx.fillStyle = isInflator ? '#E0532C' : '#2C8CE0';
                ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 6);
                ctx.fillStyle = '#FFD166';
                ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 11px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(isInflator ? '+' : '-', x + TILE / 2, y + 15);
            }

            function drawGameWorld() {
                // Classic Sky Blue Background
                ctx.fillStyle = '#A8D8F0';
                ctx.fillRect(0, 0, W, VIEW_H);

                ctx.save();
                ctx.translate(-Math.round(state.camX), -Math.round(state.camY));

                // Draw Tiles
                for (let r = 0; r < state.rows; r++) {
                    for (let c = 0; c < state.cols; c++) {
                        const ch = state.grid[r][c];
                        const x = c * TILE;
                        const y = r * TILE;
                        if (ch === '#') drawBrickTile(x, y);
                        else if (ch === 'B') drawRubberTile(x, y);
                        else if (ch === 'W') {
                            ctx.fillStyle = 'rgba(38, 128, 224, 0.58)';
                            ctx.fillRect(x, y, TILE, TILE);
                            // Animated surface wave if air above
                            if (getTile(c, r - 1) !== 'W') {
                                ctx.fillStyle = 'rgba(210, 240, 255, 0.75)';
                                const wave = Math.sin(state.tick * 0.1 + c) * 1.5;
                                ctx.fillRect(x, y + wave, TILE, 3);
                            }
                        } else if (ch === '^') drawSpike(x, y, 'up');
                        else if (ch === 'v') drawSpike(x, y, 'down');
                        else if (ch === 'I') drawPump(x, y, true);
                        else if (ch === 'D') drawPump(x, y, false);
                    }
                }

                // Draw Exit Gate
                const ex = state.exit.x;
                const ey = state.exit.y;
                ctx.fillStyle = state.exit.open ? '#1A2636' : '#C98A2C';
                ctx.fillRect(ex + 2, ey - 8, TILE - 4, TILE + 8);
                ctx.strokeStyle = '#52340B';
                ctx.lineWidth = 2;
                ctx.strokeRect(ex + 2, ey - 8, TILE - 4, TILE + 8);
                if (!state.exit.open) {
                    // Closed bars
                    ctx.fillStyle = '#52340B';
                    ctx.fillRect(ex + 7, ey - 8, 2, TILE + 8);
                    ctx.fillRect(ex + 14, ey - 8, 2, TILE + 8);
                } else {
                    // Open glowing doorway
                    ctx.fillStyle = '#5CE1E6';
                    ctx.fillRect(ex + 6, ey - 3, TILE - 12, TILE + 1);
                }

                // Draw Checkpoints (Diamond Crystal)
                for (const cp of state.checkpoints) {
                    ctx.save();
                    ctx.translate(cp.x, cp.y);
                    ctx.fillStyle = cp.active ? '#FFDF40' : '#42A5F5';
                    ctx.strokeStyle = '#183459';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(0, -10);
                    ctx.lineTo(8, 0);
                    ctx.lineTo(0, 10);
                    ctx.lineTo(-8, 0);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }

                // Draw Golden Rings
                for (const ring of state.rings) {
                    ctx.save();
                    ctx.translate(ring.x, ring.y);
                    ctx.strokeStyle = ring.collected ? '#8E9AA8' : '#F4B400';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    if (ring.type === 'V') {
                        ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2);
                    } else {
                        ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
                    }
                    ctx.stroke();
                    // Inner shine
                    ctx.strokeStyle = ring.collected ? '#B5C0CC' : '#FFF176';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.restore();
                }

                // Draw Patrolling Spider Spikes
                for (const en of state.enemies) {
                    ctx.save();
                    ctx.translate(en.x, en.y);
                    ctx.rotate(state.tick * 0.08);
                    ctx.fillStyle = '#2B303A';
                    ctx.beginPath();
                    ctx.arc(0, 0, 7, 0, Math.PI * 2);
                    ctx.fill();
                    // 8 spikes around
                    ctx.strokeStyle = '#D62828';
                    ctx.lineWidth = 2;
                    for (let i = 0; i < 8; i++) {
                        const a = (Math.PI * 2 * i) / 8;
                        ctx.beginPath();
                        ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
                        ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
                        ctx.stroke();
                    }
                    ctx.restore();
                }

                // Draw Red Ball
                const b = state.ball;
                if (b.alive) {
                    const r = getBallRadius();

                    // Invincible Cheat Shimmer Aura
                    if (state.invincible) {
                        ctx.save();
                        ctx.strokeStyle = state.tick % 10 < 5 ? '#FFF176' : '#FFFFFF';
                        ctx.lineWidth = 2.5;
                        ctx.beginPath();
                        ctx.arc(b.x, b.y, r + 3, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }

                    // Bola merah polos
                    const grad = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.35, 1, b.x, b.y, r);
                    grad.addColorStop(0, '#FF7B7B'); grad.addColorStop(0.35, '#E61E1E'); grad.addColorStop(1, '#8C0B0B');
                    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#5C0606'; ctx.lineWidth = 1.2; ctx.stroke();
                    ctx.fillStyle = 'rgba(255,255,255,0.75)';
                    ctx.beginPath(); ctx.arc(b.x - r * 0.32, b.y - r * 0.32, r * 0.24, 0, Math.PI * 2); ctx.fill();
                }

                // Draw Pop Particles
                for (const p of state.particles) {
                    ctx.fillStyle = p.color;
                    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
                }

                ctx.restore();

                // Toast Banner inside LCD
                if (state.toastTimer > 0) {
                    ctx.fillStyle = 'rgba(14, 24, 42, 0.86)';
                    ctx.fillRect(14, 8, W - 28, 22);
                    ctx.strokeStyle = '#FFD166';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(14, 8, W - 28, 22);
                    ctx.fillStyle = '#FFF3B0';
                    ctx.font = 'bold 10px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(state.toastText, W / 2, 19);
                }

                drawHUD();
            }

            function drawHUD() {
                const y = VIEW_H;
                ctx.fillStyle = '#112240';
                ctx.fillRect(0, y, W, HUD_H);
                ctx.fillStyle = '#4B74B5';
                ctx.fillRect(0, y, W, 2);

                ctx.textBaseline = 'middle';
                const cy = y + HUD_H / 2 + 1;

                // Lives (Red ball icon)
                ctx.fillStyle = '#E62222';
                ctx.beginPath();
                ctx.arc(14, cy, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 11px monospace';
                ctx.textAlign = 'left';
                ctx.fillText(`x${state.lives}`, 24, cy);

                // Remaining Rings
                const remRings = state.rings.filter(r => !r.collected).length;
                ctx.strokeStyle = '#F4B400';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.ellipse(66, cy, 4, 7, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = '#FFE082';
                ctx.fillText(`x${remRings}`, 75, cy);

                // Score
                ctx.fillStyle = '#FFFFFF';
                ctx.textAlign = 'center';
                ctx.fillText(String(state.score).padStart(5, '0'), 148, cy);

                // Level & Cheat Badge
                ctx.textAlign = 'right';
                ctx.fillStyle = state.invincible ? '#FFD166' : '#8ECAE6';
                ctx.fillText(state.invincible ? `L${state.levelIdx + 1}★` : `L${state.levelIdx + 1}`, W - 8, cy);
            }

  let raf = 0, lalu = 0, sisa = 0, terakhir = '';
  function kabari() {
    if (state.screen === terakhir) return;
    terakhir = state.screen;
    input.left = input.right = input.jump = false;
    ui.layar?.({ layar: state.screen, skor: state.score, rekor: state.highScore, level: state.levelIdx + 1 });
  }
  function putar(t) {
    // langkah tetap 60 per detik, supaya layar 120 Hz tidak main dua kali lebih cepat
    sisa += Math.min(100, t - (lalu || t)) * bantu.tempo; lalu = t;
    for (; sisa >= 1000 / 60; sisa -= 1000 / 60) if (state.screen === 'PLAYING') updatePhysics();
    drawGameWorld(); kabari();
    raf = requestAnimationFrame(putar);
  }
  const api = {
    state, input, langkah: updatePhysics, namaLevel: LEVELS.map((l) => l.name),
    mulai(i = 0) { AudioFX.playClick(); loadLevel(i, true); kabari(); },
    lanjut() { loadLevel(state.levelIdx + 1, false); kabari(); },
    ulang() { state.score = state.skorAwal; loadLevel(state.levelIdx, false); kabari(); },
    jeda() { if (state.screen === 'PLAYING') state.screen = 'PAUSED'; else if (state.screen === 'PAUSED') state.screen = 'PLAYING'; kabari(); },
    menu() { state.screen = 'MENU'; kabari(); },
    suara(v) { AudioFX.enabled = v; },
    angka(d) {
      AudioFX.playClick();
      state.cheatBuffer = (state.cheatBuffer + d).slice(-6);
      if (state.cheatBuffer === '787898') {
        state.invincible = !state.invincible; state.cheatBuffer = ''; AudioFX.playCheat();
        showToast(state.invincible ? 'CHEAT AKTIF: KEBAL DURI!' : 'CHEAT DIMATIKAN', 140);
      }
    },
    hancur() { cancelAnimationFrame(raf); AudioFX.ctx?.close(); },
  };
  if (canvas) { loadLevel(0, true); state.screen = 'MENU'; state.toastTimer = 0; drawGameWorld(); raf = requestAnimationFrame(putar); }
  else AudioFX.enabled = false;
  api.muat = (i) => loadLevel(i, true);
  return api;
}
