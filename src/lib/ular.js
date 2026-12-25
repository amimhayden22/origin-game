import { bantu } from './tempo.js';
// Dibuat otomatis oleh port_ular.py dari kode yang diunggah pengguna.
export function buatUlar(canvas, ui = {}) {
  const ctx = canvas.getContext('2d');
            const PiezoAudio = {
                ctx: null,
                enabled: true,

                init() {
                    if (!this.ctx) {
                        const AudioCtx = window.AudioContext || window.webkitAudioContext;
                        if (AudioCtx) this.ctx = new AudioCtx();
                    }
                    if (this.ctx && this.ctx.state === 'suspended') {
                        this.ctx.resume();
                    }
                },

                tone(freq, duration, startOffset = 0, vol = 0.08) {
                    if (!this.enabled) return;
                    try {
                        this.init();
                        if (!this.ctx) return;
                        const now = this.ctx.currentTime + startOffset;
                        const osc = this.ctx.createOscillator();
                        const gain = this.ctx.createGain();
                        osc.type = 'square';
                        osc.frequency.setValueAtTime(freq, now);
                        gain.gain.setValueAtTime(vol, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
                        osc.connect(gain);
                        gain.connect(this.ctx.destination);
                        osc.start(now);
                        osc.stop(now + duration + 0.01);
                    } catch (e) {}
                },

                beepButton() {
                    this.tone(1100, 0.028, 0, 0.045);
                },

                beepEat() {
                    this.tone(880, 0.045, 0, 0.08);
                    this.tone(1320, 0.055, 0.045, 0.08);
                },

                beepBonus() {
                    this.tone(988, 0.05, 0, 0.09);
                    this.tone(1318, 0.05, 0.055, 0.09);
                    this.tone(1760, 0.11, 0.11, 0.09);
                },

                beepGameOver() {
                    this.tone(523, 0.11, 0, 0.09);
                    this.tone(440, 0.11, 0.12, 0.09);
                    this.tone(349, 0.11, 0.24, 0.09);
                    this.tone(262, 0.28, 0.36, 0.09);
                }
            };
  const LCD_FG = '#1b2a14', LCD_FG_SOFT = 'rgba(27, 42, 20, 0.18)', LCD_BG = '#9bb866';
  const CELL = 8, COLS = 28, ROWS = 16, FIELD_X = 4, FIELD_Y = 24, FIELD_W = COLS * CELL, FIELD_H = ROWS * CELL;
  const KUNCI = 'rekorUlar';
  const state = { screen: 'MENU', mode: 'TEMBUS', speedLevel: 5, highScore: 0, snake: [], dir: { x: 1, y: 0 }, dirQueue: [],
    food: { x: 10, y: 8 }, foodsEaten: 0, bonusFood: null, score: 0, isNewRecord: false, lastTickTime: 0, blinkFrame: 0 };
  try { state.highScore = +localStorage.getItem(KUNCI) || 0; } catch {}
  function saveHighScore(v) { state.highScore = v; try { localStorage.setItem(KUNCI, String(v)); } catch {} }
            function getTickInterval() {
                // Level 1 = 230ms, Level 9 = 62ms
                return Math.round(230 - (state.speedLevel - 1) * 21);
            }

            /* =========================================================
               3. GAMEPLAY LOGIC
               ========================================================= */
            function startNewGame() {
                state.snake = [
                    { x: 9, y: 8 },
                    { x: 8, y: 8 },
                    { x: 7, y: 8 },
                    { x: 6, y: 8 },
                    { x: 5, y: 8 }
                ];
                state.dir = { x: 1, y: 0 };
                state.dirQueue = [];
                state.foodsEaten = 0;
                state.bonusFood = null;
                state.score = 0;
                state.isNewRecord = false;
                spawnFood();
                state.screen = 'PLAYING';
                state.lastTickTime = performance.now();
            }

            function isCellOccupied(x, y) {
                for (let i = 0; i < state.snake.length; i++) {
                    if (state.snake[i].x === x && state.snake[i].y === y) return true;
                }
                if (state.bonusFood && state.bonusFood.x === x && state.bonusFood.y === y) return true;
                return false;
            }

            function spawnFood() {
                const free = [];
                for (let y = 0; y < ROWS; y++) {
                    for (let x = 0; x < COLS; x++) {
                        if (!isCellOccupied(x, y)) free.push({ x, y });
                    }
                }
                if (free.length === 0) return;
                state.food = free[Math.floor(Math.random() * free.length)];
            }

            function spawnBonusFood() {
                const free = [];
                for (let y = 0; y < ROWS; y++) {
                    for (let x = 0; x < COLS; x++) {
                        if (!isCellOccupied(x, y) && !(state.food.x === x && state.food.y === y)) {
                            free.push({ x, y });
                        }
                    }
                }
                if (free.length === 0) return;
                const spot = free[Math.floor(Math.random() * free.length)];
                state.bonusFood = {
                    x: spot.x,
                    y: spot.y,
                    timer: 26 // countdown ticks
                };
            }

            function queueDirection(dx, dy) {
                if (state.screen !== 'PLAYING') return;
                const lastDir = state.dirQueue.length > 0
                    ? state.dirQueue[state.dirQueue.length - 1]
                    : state.dir;

                // Prevent 180-degree reversal or duplicate direction
                if ((lastDir.x === -dx && lastDir.y === -dy) || (lastDir.x === dx && lastDir.y === dy)) {
                    return;
                }
                if (state.dirQueue.length < 2) {
                    state.dirQueue.push({ x: dx, y: dy });
                }
            }

            function stepGame() {
                if (state.dirQueue.length > 0) {
                    state.dir = state.dirQueue.shift();
                }

                const head = state.snake[0];
                let nx = head.x + state.dir.x;
                let ny = head.y + state.dir.y;

                // Wall handling
                if (state.mode === 'TEMBUS') {
                    if (nx < 0) nx = COLS - 1;
                    else if (nx >= COLS) nx = 0;
                    if (ny < 0) ny = ROWS - 1;
                    else if (ny >= ROWS) ny = 0;
                } else {
                    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
                        triggerGameOver();
                        return;
                    }
                }

                // Check food collision before self-collision (tail moves away unless growing)
                const ateRegular = (nx === state.food.x && ny === state.food.y);
                const ateBonus = (state.bonusFood && nx === state.bonusFood.x && ny === state.bonusFood.y);

                // Self-collision check (exclude tail if not growing)
                const checkLen = ateRegular ? state.snake.length : state.snake.length - 1;
                for (let i = 0; i < checkLen; i++) {
                    if (state.snake[i].x === nx && state.snake[i].y === ny) {
                        triggerGameOver();
                        return;
                    }
                }

                // Advance snake
                state.snake.unshift({ x: nx, y: ny });

                if (ateRegular) {
                    state.score += state.speedLevel;
                    state.foodsEaten++;
                    PiezoAudio.beepEat();
                    spawnFood();
                    if (state.foodsEaten % 5 === 0 && !state.bonusFood) {
                        spawnBonusFood();
                    }
                } else {
                    state.snake.pop();
                }

                if (ateBonus) {
                    const bonusPts = 15 + state.speedLevel * 5;
                    state.score += bonusPts;
                    state.bonusFood = null;
                    PiezoAudio.beepBonus();
                } else if (state.bonusFood) {
                    state.bonusFood.timer--;
                    if (state.bonusFood.timer <= 0) {
                        state.bonusFood = null;
                    }
                }
            }

            function triggerGameOver() {
                PiezoAudio.beepGameOver();
                if (state.score > state.highScore) {
                    saveHighScore(state.score);
                    state.isNewRecord = true;
                }
                state.gameOverIdx = 0;
                state.screen = 'GAMEOVER';
            }
            function drawHUD() {
                ctx.fillStyle = LCD_FG;
                ctx.font = 'bold 13px "Courier New", monospace';
                ctx.textBaseline = 'top';
                ctx.textAlign = 'left';

                // 4-digit score
                const scoreStr = String(state.score).padStart(4, '0');
                ctx.fillText(scoreStr, 5, 4);

                // Mode indicator in center-left
                ctx.font = 'bold 9px "Courier New", monospace';
                ctx.fillText(state.mode === 'TEMBUS' ? 'TMB' : 'TBK', 52, 6);

                // Bonus food countdown icon & timer on right
                if (state.bonusFood) {
                    drawMiniBug(176, 5);
                    ctx.font = 'bold 12px "Courier New", monospace';
                    ctx.textAlign = 'right';
                    ctx.fillText(String(state.bonusFood.timer).padStart(2, '0'), 226, 4);
                } else {
                    ctx.font = 'bold 10px "Courier New", monospace';
                    ctx.textAlign = 'right';
                    ctx.fillText('L' + state.speedLevel, 226, 6);
                }

                // Classic thin pixel divider line
                ctx.fillRect(2, 20, canvas.width - 4, 2);
            }

            function drawMiniBug(x, y) {
                ctx.fillStyle = LCD_FG;
                // Tiny 10x8 critter icon in HUD
                ctx.fillRect(x + 2, y + 1, 6, 6);
                ctx.fillRect(x, y + 2, 2, 2);
                ctx.fillRect(x + 8, y + 2, 2, 2);
                ctx.fillRect(x + 1, y + 6, 2, 2);
                ctx.fillRect(x + 7, y + 6, 2, 2);
                // Eye dots
                ctx.clearRect(x + 3, y + 2, 1, 1);
                ctx.clearRect(x + 6, y + 2, 1, 1);
            }

            function drawPlayfield() {
                // Solid border for Tembok mode, subtle dashed/corner frame for Tembus mode
                ctx.fillStyle = LCD_FG;
                if (state.mode === 'TEMBOK') {
                    ctx.strokeStyle = LCD_FG;
                    ctx.lineWidth = 2;
                    ctx.strokeRect(FIELD_X - 1, FIELD_Y - 1, FIELD_W + 2, FIELD_H + 2);
                } else {
                    ctx.strokeStyle = LCD_FG_SOFT;
                    ctx.lineWidth = 1;
                    ctx.strokeRect(FIELD_X - 0.5, FIELD_Y - 0.5, FIELD_W + 1, FIELD_H + 1);
                }

                // Draw Regular Food (Nokia 4-dot diamond sprite)
                const fx = FIELD_X + state.food.x * CELL;
                const fy = FIELD_Y + state.food.y * CELL;
                ctx.fillStyle = LCD_FG;
                ctx.fillRect(fx + 3, fy + 1, 2, 2);
                ctx.fillRect(fx + 1, fy + 3, 2, 2);
                ctx.fillRect(fx + 5, fy + 3, 2, 2);
                ctx.fillRect(fx + 3, fy + 5, 2, 2);

                // Draw Bonus Food (Retro pulsing bug sprite)
                if (state.bonusFood) {
                    const bx = FIELD_X + state.bonusFood.x * CELL;
                    const by = FIELD_Y + state.bonusFood.y * CELL;
                    const pulse = Math.floor(state.blinkFrame / 10) % 2 === 0;
                    ctx.fillStyle = LCD_FG;
                    ctx.fillRect(bx + 1, by + 2, 6, 4);
                    ctx.fillRect(bx + 2, by + 1, 4, 6);
                    if (pulse) {
                        ctx.fillRect(bx, by + 1, 1, 2);
                        ctx.fillRect(bx + 7, by + 1, 1, 2);
                        ctx.fillRect(bx, by + 5, 1, 2);
                        ctx.fillRect(bx + 7, by + 5, 1, 2);
                    }
                    ctx.clearRect(bx + 3, by + 3, 2, 2);
                }

                // Check if head is near food (mouth opens!)
                const head = state.snake[0];
                const distFood = Math.abs(head.x - state.food.x) + Math.abs(head.y - state.food.y);
                const distBonus = state.bonusFood
                    ? Math.abs(head.x - state.bonusFood.x) + Math.abs(head.y - state.bonusFood.y)
                    : 99;
                const mouthOpen = (distFood <= 2 || distBonus <= 2);

                // Draw Snake
                for (let i = state.snake.length - 1; i >= 0; i--) {
                    const seg = state.snake[i];
                    const sx = FIELD_X + seg.x * CELL;
                    const sy = FIELD_Y + seg.y * CELL;
                    ctx.fillStyle = LCD_FG;

                    if (i === 0) {
                        // Head
                        ctx.fillRect(sx + 1, sy + 1, 6, 6);
                        // Directional nose & open mouth
                        if (state.dir.x === 1) {
                            ctx.fillRect(sx + 6, sy + 2, 2, 4);
                            ctx.clearRect(sx + 3, sy + 2, 1, 1); // eye
                            if (mouthOpen) ctx.clearRect(sx + 6, sy + 3, 2, 2);
                        } else if (state.dir.x === -1) {
                            ctx.fillRect(sx, sy + 2, 2, 4);
                            ctx.clearRect(sx + 4, sy + 2, 1, 1);
                            if (mouthOpen) ctx.clearRect(sx, sy + 3, 2, 2);
                        } else if (state.dir.y === -1) {
                            ctx.fillRect(sx + 2, sy, 4, 2);
                            ctx.clearRect(sx + 2, sy + 4, 1, 1);
                            if (mouthOpen) ctx.clearRect(sx + 3, sy, 2, 2);
                        } else {
                            ctx.fillRect(sx + 2, sy + 6, 4, 2);
                            ctx.clearRect(sx + 2, sy + 3, 1, 1);
                            if (mouthOpen) ctx.clearRect(sx + 3, sy + 6, 2, 2);
                        }
                    } else if (i === state.snake.length - 1) {
                        // Tapered Tail
                        ctx.fillRect(sx + 2, sy + 2, 4, 4);
                    } else {
                        // Textured Nokia Body Segment
                        ctx.fillRect(sx + 1, sy + 1, 6, 6);
                        // Alternating pixel texture dot inside body
                        if (i % 2 === 0) {
                            ctx.clearRect(sx + 3, sy + 3, 2, 2);
                        } else {
                            ctx.clearRect(sx + 2, sy + 2, 1, 1);
                            ctx.clearRect(sx + 5, sy + 5, 1, 1);
                        }
                    }
                }
            }
  function siapkan() {
    state.snake = [9, 8, 7, 6, 5].map((x) => ({ x, y: 8 }));
    state.dir = { x: 1, y: 0 }; state.dirQueue = []; state.bonusFood = null; state.score = 0; state.foodsEaten = 0;
    spawnFood();
  }
  function lukis() {
    ctx.fillStyle = LCD_BG; ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawHUD(); drawPlayfield();
  }
  let raf = 0, terakhir = '';
  function kabari() {
    if (state.screen === terakhir) return;
    terakhir = state.screen;
    ui.layar?.({ layar: state.screen, skor: state.score, rekor: state.highScore, baru: state.isNewRecord });
  }
  function putar(now) {
    state.blinkFrame++;
    if (state.screen === 'PLAYING' && now - state.lastTickTime >= getTickInterval() / bantu.tempo) { state.lastTickTime = now; stepGame(); }
    lukis(); kabari();
    raf = requestAnimationFrame(putar);
  }
  siapkan(); lukis();
  raf = requestAnimationFrame(putar);
  return {
    state,
    atur(o) { if (o.mode) state.mode = o.mode; if (o.kecepatan) state.speedLevel = o.kecepatan; },
    mulai() { PiezoAudio.beepButton(); startNewGame(); kabari(); },
    jeda() {
      if (state.screen === 'PLAYING') state.screen = 'PAUSED';
      else if (state.screen === 'PAUSED') { state.screen = 'PLAYING'; state.lastTickTime = performance.now(); }
      kabari();
    },
    menu() { state.screen = 'MENU'; siapkan(); kabari(); },
    arah: queueDirection,
    suara(v) { PiezoAudio.enabled = v; },
    hancur() { cancelAnimationFrame(raf); PiezoAudio.ctx?.close(); },
  };
}
