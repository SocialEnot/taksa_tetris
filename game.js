const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
context.scale(20, 20);

// ==========================================
// 1. НАСТРОЙКИ МУЗЫКИ И ЗВУКОВ (положи файлы в папку с игрой)
// ==========================================
const DEFAULT_TRACKS = [
    { title: 'Васёк-трекс', src: 'track1.mp3?v=2' },
    { title: 'Таксячий оркестр попиздейло',     src: 'track2.mp3' },
    { title: 'Музыка крутастости 1',     src: 'track3.mp3' },
    { title: 'Музыка крутастости 2',     src: 'track4.mp3' },
    { title: 'Музыка крутастости 3',     src: 'track5.mp3' },
    { title: 'Музыка крутастости 4',     src: 'track6.mp3' },
    { title: 'Песня меню',     src: 'track7.mp3' }
];

const NEW_YEAR_SONG_NUMBER = 7;
const NEW_YEAR_TRACK_INDEX = NEW_YEAR_SONG_NUMBER - 1;

// ==========================================
// СЦЕНАРИЙ НОВОГОДНЕЙ НОВЕЛЛЫ И МАНУАЛА
// (Эмоции: 'happy', 'wink', 'excited', 'cozy')
// ==========================================
const VN_DIALOGS = [
    {
        emotion: 'happy',
        text: 'Гав-гав! С Новым годом! 🎄 Меня создал твой самый любящий, самый преданный фанат - твой парень, чтобы в новом году у тебя всегда было тёплое настроение!'
    },
    {
        emotion: 'excited',
        text: 'В этом тетрисе вместо скучных кубиков падают настоящие таксы! Каждая со своим окрасом и характером. Мне кажется этого тебе и не хватало, ты давно говорила что нет нормальный тетрисов.'
    },
    {
        emotion: 'wink',
        text: 'Управление супер простое: можешь нажимать кнопки внизу или просто свайпать пальцем по экрану! Тап по полю — повернуть таксу, резкий свайп вниз — мгновенно уложить её.'
    },
    {
        emotion: 'cozy',
        text: 'А ещё после нажатия «Играть» сверху появится наш уютный плеер! Там уже есть пара треков, а через синий «+» можно добавить любые песни из твоих файлов проводника. Я тебе могу показать как это сделать, но я знаю что ты у меня умничка и сама понимаешь как это делается:)'
    },
    {
        emotion: 'happy',
        text: 'Выбирай любой из трёх режимов — от спокойного «Изи бриджи» до хардкора. Все твои рекорды сохраняются отдельно!'
    },
    {
        emotion: 'cozy',
        text: 'Так-же специально для тебя таксы добавили систему бонусов 🎁 Всё просто: видишь летящий бонусный пузырь - клацай, всего есть 4 бонуса, но не буду расскрывать всех тайн. Я - загадочная такса 👁️‍🗨️'
    },
    {
        emotion: 'excited',
        text: 'Готова попробовать уложить всех такс? Клацай поехали и знай что твой парень всегда болеет за тебя! Ну и я) Таксы тоже тебя любят и верят в тебя! ❤️'
    }
];

const SFX_FILES = {
    move:   'move.mp3',
    rotate: 'rotate.mp3',
    down:   'down.mp3',
    drop:   'drop.mp3',
    clear:  'clear.mp3'
};

let sfxEnabled = true;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const sfxBuffers = {};

// Предзагружаем все звуки в оперативную память при старте
for (const key in SFX_FILES) {
    fetch(SFX_FILES[key])
        .then(res => res.arrayBuffer())
        .then(data => audioCtx.decodeAudioData(data))
        .then(buffer => { sfxBuffers[key] = buffer; })
        .catch(() => {});
}

function playSfx(type) {
    if (!sfxEnabled || !sfxBuffers[type]) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const source = audioCtx.createBufferSource();
    source.buffer = sfxBuffers[type];

    const gainNode = audioCtx.createGain();
    gainNode.gain.value = 0.6;

    source.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    source.start(0);
}


// ==========================================
// 2. ЛОГИКА IPOD CLASSIC 7 ПЛЕЕРА
// ==========================================
const ipodPlayer = document.getElementById('ipod-player');
const ipodTrackTitle = document.getElementById('ipod-track-title');
const ipodPlayPauseBtn = document.getElementById('ipod-play-pause');
const ipodDropdown = document.getElementById('ipod-dropdown');
const ipodPlaylistEl = document.getElementById('ipod-playlist');
const ipodArrow = document.getElementById('ipod-arrow');

let playlist = [...DEFAULT_TRACKS];
let currentTrackIndex = 0;
let isPlayingMusic = false;
let pauseMusicOnHide = localStorage.getItem('taksa_pause_on_hide') !== 'false';
const ipodBgToggleBtn = document.getElementById('ipod-bg-toggle');

function updateBgMusicToggleUI() {
    ipodBgToggleBtn.textContent = pauseMusicOnHide ? '📵' : '🎧';
    ipodBgToggleBtn.style.opacity = pauseMusicOnHide ? '1' : '0.85';
}
updateBgMusicToggleUI();

ipodBgToggleBtn.addEventListener('click', () => {
    pauseMusicOnHide = !pauseMusicOnHide;
    localStorage.setItem('taksa_pause_on_hide', pauseMusicOnHide);
    updateBgMusicToggleUI();
});
const bgMusic = new Audio();

function renderPlaylist() {
    ipodPlaylistEl.innerHTML = '';
    playlist.forEach((track, index) => {
        const li = document.createElement('li');
        li.textContent = track.title;
        if (index === currentTrackIndex) {
            li.classList.add('active');
        }
        li.addEventListener('click', () => {
            loadAndPlayTrack(index);
            ipodDropdown.classList.add('hidden');
            ipodArrow.textContent = '▼';
        });
        ipodPlaylistEl.appendChild(li);
    });
    if (playlist[currentTrackIndex]) {
        ipodTrackTitle.textContent = playlist[currentTrackIndex].title;
    }
}

function loadAndPlayTrack(index) {
    if (playlist.length === 0) return;
    currentTrackIndex = (index + playlist.length) % playlist.length;
    bgMusic.src = playlist[currentTrackIndex].src;
    bgMusic.play().then(() => {
        isPlayingMusic = true;
        ipodPlayPauseBtn.textContent = '⏸';
    }).catch(() => {
        isPlayingMusic = false;
        ipodPlayPauseBtn.textContent = '▶';
    });
    renderPlaylist();
}

bgMusic.addEventListener('ended', () => {
    loadAndPlayTrack(currentTrackIndex + 1);
});

ipodPlayPauseBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    if (!bgMusic.src) {
        loadAndPlayTrack(currentTrackIndex);
        return;
    }
    if (isPlayingMusic) {
        bgMusic.pause();
        isPlayingMusic = false;
        ipodPlayPauseBtn.textContent = '▶';
    } else {
        bgMusic.play();
        isPlayingMusic = true;
        ipodPlayPauseBtn.textContent = '⏸';
    }
});

document.getElementById('ipod-prev').addEventListener('click', () => {
    loadAndPlayTrack(currentTrackIndex - 1);
});

document.getElementById('ipod-next').addEventListener('click', () => {
    loadAndPlayTrack(currentTrackIndex + 1);
});

document.getElementById('ipod-list-toggle').addEventListener('click', () => {
    const isHidden = ipodDropdown.classList.toggle('hidden');
    ipodArrow.textContent = isHidden ? '▼' : '▲';
});

document.getElementById('ipod-file-input').addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const firstNewIndex = playlist.length;
    files.forEach(file => {
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        const fileUrl = URL.createObjectURL(file);
        playlist.push({ title: cleanName, src: fileUrl });
    });

    loadAndPlayTrack(firstNewIndex);
});

renderPlaylist();

// ==========================================
// 3. МЕНЮ И УРОВНИ СЛОЖНОСТИ
// ==========================================
const mainMenu = document.getElementById('main-menu');
const menuStartStep = document.getElementById('menu-start-step');
const menuLevelsStep = document.getElementById('menu-levels-step');
const gameScreen = document.getElementById('game-screen');

const scoreElement = document.getElementById('score');
const bestScoreElement = document.getElementById('best-score');
const currentLevelNameElement = document.getElementById('current-level-name');

const LEVELS = {
    easy: { name: 'Изи бриджи', speed: 800, storageKey: 'taksa_best_easy' },
    calm: { name: 'Спокойность', speed: 500, storageKey: 'taksa_best_calm' },
    hard: { name: 'Сложность',   speed: 280, storageKey: 'taksa_best_hard' }
};

let currentLevelKey = 'easy';
let isGameRunning = false;
let dropCounter = 0;
let dropInterval = 800;
let lastTime = 0;

function refreshMenuBestScores() {
    document.getElementById('best-easy').innerText = localStorage.getItem(LEVELS.easy.storageKey) || 0;
    document.getElementById('best-calm').innerText = localStorage.getItem(LEVELS.calm.storageKey) || 0;
    document.getElementById('best-hard').innerText = localStorage.getItem(LEVELS.hard.storageKey) || 0;
}
refreshMenuBestScores();

document.getElementById('btn-play').addEventListener('click', () => {
    menuStartStep.classList.add('hidden');
    menuLevelsStep.classList.remove('hidden');
    ipodPlayer.classList.remove('hidden');
    refreshMenuBestScores();
});

document.getElementById('btn-back-menu').addEventListener('click', () => {
    menuLevelsStep.classList.add('hidden');
    menuStartStep.classList.remove('hidden');
    ipodPlayer.classList.add('hidden');
    ipodDropdown.classList.add('hidden');
});

const pauseOverlay = document.getElementById('pause-overlay');
let wasMusicPlayingBeforePause = false;

function pauseGame() {
    if (!isGameRunning) return;
    isGameRunning = false;
    ipodDropdown.classList.add('hidden');
    pauseOverlay.classList.remove('hidden');

    // Ставим музыку на паузу, если она сейчас играла
    if (isPlayingMusic) {
        wasMusicPlayingBeforePause = true;
        bgMusic.pause();
        isPlayingMusic = false;
        ipodPlayPauseBtn.textContent = '▶';
    } else {
        wasMusicPlayingBeforePause = false;
    }
}

// Нажатие «☰ Меню» во время игры -> ставим на паузу
document.getElementById('btn-to-menu').addEventListener('click', pauseGame);

// Кнопка «Продолжить» -> закрываем паузу и возвращаем музыку, если она играла
document.getElementById('btn-resume').addEventListener('click', () => {
    pauseOverlay.classList.add('hidden');
    lastTime = performance.now();
    isGameRunning = true;

    if (wasMusicPlayingBeforePause && bgMusic.src) {
        bgMusic.play().then(() => {
            isPlayingMusic = true;
            ipodPlayPauseBtn.textContent = '⏸';
        }).catch(() => {});
    }
});

// Кнопка «Выйти в меню» -> сбрасываем бонус и выходим в меню
document.getElementById('btn-confirm-menu').addEventListener('click', () => {
    pauseOverlay.classList.add('hidden');
    isGameRunning = false;
    wasMusicPlayingBeforePause = false;
    resetBonusState();
    gameScreen.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    menuLevelsStep.classList.remove('hidden');
    menuStartStep.classList.add('hidden');
    refreshMenuBestScores();
});

// Автопауза при сворачивании веб-приложения, блокировке экрана или переключении вкладки на iPhone
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (isGameRunning) {
            pauseGame();
        } else if (pauseMusicOnHide && isPlayingMusic) {
            bgMusic.pause();
            isPlayingMusic = false;
            ipodPlayPauseBtn.textContent = '▶';
        }
    }
});


// Кнопка «Продолжить» -> закрываем паузу и продолжаем с того же места
document.getElementById('btn-resume').addEventListener('click', () => {
    pauseOverlay.classList.add('hidden');
    lastTime = performance.now(); // Сбрасываем таймер кадра, чтобы фигура не прыгнула вниз
    isGameRunning = true;
});

// Кнопка «Выйти в меню» -> сбрасываем бонус и выходим к выбору сложности
document.getElementById('btn-confirm-menu').addEventListener('click', () => {
    pauseOverlay.classList.add('hidden');
    isGameRunning = false;
    resetBonusState();
    gameScreen.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    menuLevelsStep.classList.remove('hidden');
    menuStartStep.classList.add('hidden');
    refreshMenuBestScores();
});


document.getElementById('btn-sfx-toggle').addEventListener('click', (e) => {
    sfxEnabled = !sfxEnabled;
    e.target.innerText = sfxEnabled ? '🔊 Звук' : '🔇 Без зв.';
});

document.querySelectorAll('.level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        startGame(btn.getAttribute('data-level'));
    });
});

function startGame(levelKey) {
    document.getElementById('gameover-overlay').classList.add('hidden');
    currentLevelKey = levelKey;
    const lvl = LEVELS[levelKey];

    dropInterval = lvl.speed;
    currentLevelNameElement.innerText = lvl.name;
    bestScoreElement.innerText = localStorage.getItem(lvl.storageKey) || 0;

    arena.forEach(row => row.fill(0));
    pieceBag = new Array();
    player.score = 0;
    scoreElement.innerText = 0;
    recordCelebratedInRun = false; // <--- ВОТ ЭТУ СТРОЧКУ ДОБАВЬ СЮДА

    mainMenu.classList.add('hidden');
    ipodDropdown.classList.add('hidden');
    gameScreen.classList.remove('hidden');

    playerReset();
    dropCounter = 0;
    lastTime = performance.now();
    resetBonusState();
    isGameRunning = true;
}

// ==========================================
// 4. ОТРИСОВКА ТАКС И ЛОГИКА ТЕТРИСА
// ==========================================
const colors = [
    null,
    '#b84d22', '#e8c99b', '#2e2927', '#5e3824', '#7c7f85', '#d98e32', '#a33f1b'
];

const spriteRegions = {
    'I': { x: 0.04, y: 0.02, w: 0.18, h: 0.48 },
    'O': { x: 0.23, y: 0.10, w: 0.25, h: 0.34 },
    'T': { x: 0.49, y: 0.06, w: 0.24, h: 0.39 },
    'L': { x: 0.73, y: 0.06, w: 0.25, h: 0.39 },
    'J': { x: 0.04, y: 0.53, w: 0.26, h: 0.37 },
    'Z': { x: 0.35, y: 0.54, w: 0.27, h: 0.37 },
    'S': { x: 0.65, y: 0.54, w: 0.32, h: 0.36 }
};

const cutSprites = {};
let spritesLoaded = false;

function cleanAndTrimSprite(sourceCanvas) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const ctx = sourceCanvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    function isOuterBackground(idx) {
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        return r > 195 && g > 195 && b > 195;
    }

    const visited = new Uint8Array(w * h);
    const stack = new Array();

    for (let x = 0; x < w; x++) {
        stack.push(x, 0);
        stack.push(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
        stack.push(0, y);
        stack.push(w - 1, y);
    }

    while (stack.length > 0) {
        const y = stack.pop();
        const x = stack.pop();
        if (x < 0 || x >= w || y < 0 || y >= h) continue;

        const pos = y * w + x;
        if (visited[pos]) continue;
        visited[pos] = 1;

        const idx = pos * 4;
        if (isOuterBackground(idx)) {
            data[idx + 3] = 0;
            stack.push(x + 1, y);
            stack.push(x - 1, y);
            stack.push(x, y + 1);
            stack.push(x, y - 1);
        }
    }

    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 0) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            if (r > 220 && g > 220 && b > 215 && Math.abs(r - b) < 20) {
                data[i + 3] = 0;
            }
        }
    }

    ctx.putImageData(imgData, 0, 0);

    let minX = w, minY = h, maxX = 0, maxY = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 0) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    const trimW = Math.max(1, maxX - minX + 1);
    const trimH = Math.max(1, maxY - minY + 1);
    const trimmedCanvas = document.createElement('canvas');
    trimmedCanvas.width = trimW;
    trimmedCanvas.height = trimH;
    trimmedCanvas.getContext('2d').drawImage(
        sourceCanvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH
    );

    return trimmedCanvas;
}

const spriteSheet = new Image();
spriteSheet.src = 'taksy.png';
spriteSheet.onload = function() {
    const sw = spriteSheet.width;
    const sh = spriteSheet.height;

    for (const type in spriteRegions) {
        const reg = spriteRegions[type];
        const tempCanvas = document.createElement('canvas');
        const cw = Math.floor(reg.w * sw);
        const ch = Math.floor(reg.h * sh);
        tempCanvas.width = cw;
        tempCanvas.height = ch;

        tempCanvas.getContext('2d').drawImage(
            spriteSheet,
            Math.floor(reg.x * sw), Math.floor(reg.y * sh), cw, ch,
            0, 0, cw, ch
        );

        cutSprites[type] = cleanAndTrimSprite(tempCanvas);
    }

    const zOrig = cutSprites['Z'];
    const zFixed = document.createElement('canvas');
    const shift = Math.floor(zOrig.width * 0.25);
    zFixed.width = zOrig.width + shift;
    zFixed.height = zOrig.height;
    const zCtx = zFixed.getContext('2d');

    const zTemp = document.createElement('canvas');
    zTemp.width = zOrig.width;
    zTemp.height = zOrig.height;
    const tCtx = zTemp.getContext('2d');
    tCtx.translate(zOrig.width, 0);
    tCtx.scale(-1, 1);
    tCtx.drawImage(zOrig, 0, 0);

    for (let y = 0; y < zOrig.height; y++) {
        const progress = y / zOrig.height;
        const bend = progress > 0.45 ? ((progress - 0.45) / 0.55) : 0;
        const offsetX = Math.round(shift * (1 - bend));
        zCtx.drawImage(zTemp, 0, y, zOrig.width, 1, offsetX, y, zOrig.width, 1);
    }

    cutSprites['Z'] = zFixed;
    spritesLoaded = true;
};

function createMatrix(w, h) {
    const matrix = new Array();
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function createPiece(type) {
    if (type === 'I') {
        return new Array(
            new Array(0, 1, 0, 0),
            new Array(0, 1, 0, 0),
            new Array(0, 1, 0, 0),
            new Array(0, 1, 0, 0)
        );
    } else if (type === 'O') {
        return new Array(
            new Array(2, 2),
            new Array(2, 2)
        );
    } else if (type === 'T') {
        return new Array(
            new Array(3, 3, 3),
            new Array(0, 3, 0),
            new Array(0, 0, 0)
        );
    } else if (type === 'L') {
        return new Array(
            new Array(0, 4, 0),
            new Array(0, 4, 0),
            new Array(0, 4, 4)
        );
    } else if (type === 'J') {
        return new Array(
            new Array(0, 5, 0),
            new Array(0, 5, 0),
            new Array(5, 5, 0)
        );
    } else if (type === 'Z') {
        return new Array(
            new Array(0, 6, 6),
            new Array(6, 6, 0),
            new Array(0, 0, 0)
        );
    } else if (type === 'S') {
        return new Array(
            new Array(7, 7, 0),
            new Array(0, 7, 7),
            new Array(0, 0, 0)
        );
    }
}

function drawArenaBlocks(matrix) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                context.fillStyle = colors[value];
                context.fillRect(x, y, 1, 1);

                context.strokeStyle = '#1c1510';
                context.lineWidth = 0.08;
                context.strokeRect(x, y, 1, 1);

                context.fillStyle = 'rgba(255, 255, 255, 0.22)';
                context.fillRect(x + 0.35, y + 0.45, 0.3, 0.25);
                context.fillRect(x + 0.25, y + 0.28, 0.12, 0.12);
                context.fillRect(x + 0.44, y + 0.22, 0.12, 0.12);
                context.fillRect(x + 0.63, y + 0.28, 0.12, 0.12);
            }
        });
    });
}

function getGhostY() {
    let ghostY = player.pos.y;
    while (!collide(arena, { matrix: player.matrix, pos: { x: player.pos.x, y: ghostY + 1 } })) {
        ghostY++;
    }
    return ghostY;
}

function drawGhostPiece() {
    const ghostY = getGhostY();
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                context.fillStyle = 'rgba(255, 255, 255, 0.08)';
                context.fillRect(x + player.pos.x, y + ghostY, 1, 1);

                context.strokeStyle = 'rgba(230, 154, 83, 0.45)';
                context.lineWidth = 0.06;
                context.strokeRect(x + player.pos.x + 0.03, y + ghostY + 0.03, 0.94, 0.94);
            }
        });
    });
}

function drawActiveDachshund() {
    if (!spritesLoaded || !cutSprites[player.type]) {
        drawArenaBlocks(player.matrix);
        return;
    }

    const sprite = cutSprites[player.type];

    let minX = 99, maxX = -1, minY = 99, maxY = -1;
    player.matrix.forEach((row, y) => {
        row.forEach((val, x) => {
            if (val !== 0) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        });
    });

    const boxW = (maxX - minX + 1);
    const boxH = (maxY - minY + 1);
    const centerX = player.pos.x + minX + boxW / 2;
    const centerY = player.pos.y + minY + boxH / 2;

    const isRotatedSideways = (player.rotation % 2 !== 0);
    const drawW = isRotatedSideways ? boxH : boxW;
    const drawH = isRotatedSideways ? boxW : boxH;

    context.save();
    context.translate(centerX, centerY);
    context.rotate((player.rotation * Math.PI) / 2);
    context.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
    context.restore();
}

function draw() {
    context.fillStyle = '#1c1510';
    context.fillRect(0, 0, canvas.width, canvas.height);

    drawArenaBlocks(arena);
    drawGhostPiece();
    drawActiveDachshund();
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
               (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function arenaSweep() {
    let rowCount = 1;
    let clearedAny = false;
    outer: for (let y = arena.length - 1; y > 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) {
            if (arena[y][x] === 0) {
                continue outer;
            }
        }
        const splicedRows = arena.splice(y, 1);
        const row = splicedRows[0].fill(0);
        arena.unshift(row);
        ++y;

        player.score += rowCount * 10;
        rowCount *= 2;
        clearedAny = true;
    }
    if (clearedAny) {
           playSfx('clear');
           if (rowCount >= 4) {
               showGameToast('wink', 'Вау! Сразу несколько линий! Красота! 🐾');
           }
       }
    updateScore();
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function playerDrop(isManual = false) {
    if (!isGameRunning || isBonusAnimating) return;
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        playSfx('drop');
        playerReset();
        arenaSweep();
    } else if (isManual) {
        playSfx('down');
    }
    dropCounter = 0;
}

function playerMove(dir) {
    if (!isGameRunning || isBonusAnimating) return;
    player.pos.x += dir;
    if (collide(arena, player)) {
        player.pos.x -= dir;
    } else {
        playSfx('move');
    }
}

function playerRotate(dir) {
    if (!isGameRunning || isBonusAnimating) return;
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
    player.rotation = (player.rotation + dir + 4) % 4;
    playSfx('rotate');
}

let pieceBag = new Array();

function getNextPieceType() {
    if (pieceBag.length === 0) {
        pieceBag = new Array('I', 'L', 'J', 'O', 'Z', 'S', 'T');
        for (let i = pieceBag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = pieceBag[i];
            pieceBag[i] = pieceBag[j];
            pieceBag[j] = temp;
        }
    }
    return pieceBag.pop();
}

function playerReset() {
    const type = getNextPieceType();
    player.type = type;
    player.rotation = 0;
    player.matrix = createPiece(type);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);

    if (collide(arena, player)) {
        isGameRunning = false;
        resetBonusState();
        playSfx('drop');

        document.getElementById('gameover-score-text').textContent = formatPointsCount(player.score);
        document.getElementById('gameover-overlay').classList.remove('hidden');
    }
}

function updateScore() {
    scoreElement.innerText = player.score;
    const storageKey = LEVELS[currentLevelKey].storageKey;
    const savedBest = Number(localStorage.getItem(storageKey) || 0);

  if (player.score > savedBest) {
    if (!recordCelebratedInRun && savedBest > 0) {
                recordCelebratedInRun = true;
                showGameToast('excited', 'Ура! Новый рекорд побит! Ты лучшая! ✨');
            }
        localStorage.setItem(storageKey, player.score);
        bestScoreElement.innerText = player.score;
    }
}

function update(time = 0) {
    const deltaTime = Math.min(time - lastTime, 100);
    lastTime = time;

    if (isGameRunning) {
        if (!isBonusAnimating) {
            dropCounter += deltaTime;
            if (dropCounter > dropInterval) {
                playerDrop(false);
            }
            updateBonusSystem(deltaTime);
        }
        draw();
    }
    requestAnimationFrame(update);
}


const arena = createMatrix(12, 20);
const player = {
    pos: {x: 0, y: 0},
    matrix: null,
    type: 'I',
    rotation: 0,
    score: 0,
};

document.addEventListener('keydown', event => {
    if (!isGameRunning) return;
    if (event.keyCode === 37) playerMove(-1);
    else if (event.keyCode === 39) playerMove(1);
    else if (event.keyCode === 40) playerDrop(true);
    else if (event.keyCode === 38) playerRotate(1);
});

document.getElementById('btn-left').addEventListener('click', () => playerMove(-1));
document.getElementById('btn-right').addEventListener('click', () => playerMove(1));
document.getElementById('btn-down').addEventListener('click', () => playerDrop(true));
document.getElementById('btn-rotate').addEventListener('click', () => playerRotate(1));

// ==========================================
// 5. СВАЙПЫ И ТАПЫ ПО ЭКРАНУ ДЛЯ IPHONE
// ==========================================
let touchStartX = 0;
let touchStartY = 0;
let touchLastX = 0;
let touchLastY = 0;
let touchStartTime = 0;
let hasMovedHorizontally = false;

canvas.addEventListener('touchstart', event => {
    if (!isGameRunning) return;
    event.preventDefault();

    const touch = event.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchLastX = touch.clientX;
    touchLastY = touch.clientY;
    touchStartTime = Date.now();
    hasMovedHorizontally = false;
}, { passive: false });

canvas.addEventListener('touchmove', event => {
    if (!isGameRunning) return;
    event.preventDefault();

    const touch = event.touches[0];
    const diffX = touch.clientX - touchLastX;
    const diffY = touch.clientY - touchLastY;

    if (Math.abs(diffX) > 22) {
        playerMove(diffX > 0 ? 1 : -1);
        touchLastX = touch.clientX;
        hasMovedHorizontally = true;
    }

    if (diffY > 26) {
        playerDrop(true);
        touchLastY = touch.clientY;
    }
}, { passive: false });

canvas.addEventListener('touchend', event => {
    if (!isGameRunning) return;
    event.preventDefault();

    const touch = event.changedTouches[0];
    const totalDiffX = touch.clientX - touchStartX;
    const totalDiffY = touch.clientY - touchStartY;
    const duration = Date.now() - touchStartTime;

    if (Math.abs(totalDiffX) < 12 && Math.abs(totalDiffY) < 12 && duration < 250) {
        playerRotate(1);
        return;
    }

    if (!hasMovedHorizontally && totalDiffY > 75 && duration < 220) {
        while (!collide(arena, player)) {
            player.pos.y++;
        }
        player.pos.y--;
        merge(arena, player);
        playSfx('drop');
        playerReset();
        arenaSweep();
        dropCounter = 0;
    }
}, { passive: false });

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ==========================================
// 6. ЗАГРУЗКА 4 ЭМОЦИЙ ТАКСЫ И ЛОГИКА НОВЕЛЛЫ
// ==========================================
const narratorSprites = {};
let narratorLoaded = false;

const narratorSheet = new Image();
narratorSheet.src = 'narrator.png';
narratorSheet.onload = function() {
    const hw = Math.floor(narratorSheet.width / 2);
    const hh = Math.floor(narratorSheet.height / 2);

    const quadrants = {
        happy:   { x: 0,  y: 0 },
        wink:    { x: hw, y: 0 },
        excited: { x: 0,  y: hh },
        cozy:    { x: hw, y: hh }
    };

    for (const emo in quadrants) {
        const q = quadrants[emo];
        const temp = document.createElement('canvas');
        temp.width = hw;
        temp.height = hh;
        temp.getContext('2d').drawImage(narratorSheet, q.x, q.y, hw, hh, 0, 0, hw, hh);
        narratorSprites[emo] = cleanAndTrimSprite(temp);
    }
    narratorLoaded = true;

    // Если новелла сейчас открыта — перерисуем портрет как только загрузился
    if (!vnOverlay.classList.contains('hidden')) {
        renderVnStep();
    }
};

const vnOverlay = document.getElementById('vn-overlay');
const vnPortraitCanvas = document.getElementById('vn-portrait');
const vnPortraitCtx = vnPortraitCanvas.getContext('2d');
const vnTextEl = document.getElementById('vn-text');
const vnStepEl = document.getElementById('vn-step-indicator');
const vnNextBtn = document.getElementById('vn-next-btn');

let vnIndex = 0;
let typingTimer = null;
let isTyping = false;

function drawEmotionOnCanvas(targetCanvas, targetCtx, emotion) {
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    if (!narratorLoaded || !narratorSprites[emotion]) return;

    const img = narratorSprites[emotion];
    const scale = Math.min(targetCanvas.width / img.width, targetCanvas.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (targetCanvas.width - dw) / 2;
    const dy = (targetCanvas.height - dh) / 2;

    targetCtx.drawImage(img, dx, dy, dw, dh);
}

function renderVnStep() {
    const step = VN_DIALOGS[vnIndex];
    drawEmotionOnCanvas(vnPortraitCanvas, vnPortraitCtx, step.emotion);

    vnStepEl.textContent = (vnIndex + 1) + ' / ' + VN_DIALOGS.length;
    vnNextBtn.textContent = (vnIndex === VN_DIALOGS.length - 1) ? 'Поехали! 🐾' : 'Дальше ▶';

    // Эффект печатной машинки
    clearInterval(typingTimer);
    vnTextEl.textContent = '';
    let charIdx = 0;
    isTyping = true;

    typingTimer = setInterval(() => {
        vnTextEl.textContent += step.text.charAt(charIdx);
        charIdx++;
        if (charIdx >= step.text.length) {
            clearInterval(typingTimer);
            isTyping = false;
        }
    }, 22);
}

function openVisualNovel() {
    vnIndex = 0;
    vnOverlay.classList.remove('hidden');
    renderVnStep();
}

vnNextBtn.addEventListener('click', () => {
    // Если текст ещё печатается — по клику сразу показываем фразу целиком
    if (isTyping) {
        clearInterval(typingTimer);
        vnTextEl.textContent = VN_DIALOGS[vnIndex].text;
        isTyping = false;
        return;
    }

    vnIndex++;
    if (vnIndex >= VN_DIALOGS.length) {
        vnOverlay.classList.add('hidden');
        localStorage.setItem('taksa_vn_seen', 'true');

        // После поздравления включаем новогоднюю песню по её номеру
        if (playlist[NEW_YEAR_TRACK_INDEX]) {
            loadAndPlayTrack(NEW_YEAR_TRACK_INDEX);
        }
    } else {
        renderVnStep();
    }


});

document.getElementById('btn-open-vn').addEventListener('click', openVisualNovel);

// ==========================================
// 7. ВСПЛЫВАЮЩИЕ РЕАКЦИИ ТАКСЫ В ИГРЕ
// ==========================================
const gameToast = document.getElementById('game-toast');
const toastCanvas = document.getElementById('toast-portrait');
const toastCtx = toastCanvas.getContext('2d');
const toastTextEl = document.getElementById('toast-text');
let toastTimeout = null;
let recordCelebratedInRun = false;

function showGameToast(emotion, message) {
    drawEmotionOnCanvas(toastCanvas, toastCtx, emotion);
    toastTextEl.textContent = message;
    gameToast.classList.remove('hidden');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        gameToast.classList.add('hidden');
    }, 3200);
}

// ==========================================
// 9. СИСТЕМА ЛЕТАЮЩИХ БОНУСОВ (РАЗ В 3 МИНУТЫ)
// ==========================================
const BONUS_SPAWN_INTERVAL = 180000; // 3 минуты в миллисекундах (для теста можешь временно поставить 10000)
const BONUS_ACTIVE_TIME = 5000;      // 5 секунд на нажатие

let bonusesEnabled = localStorage.getItem('taksa_bonuses_enabled') !== 'false';
const btnToggleBonuses = document.getElementById('btn-toggle-bonuses');
const floatingBonusEl = document.getElementById('floating-bonus');
const bonusTimerWrap = document.getElementById('bonus-timer-wrap');
const bonusTimerBar = document.getElementById('bonus-timer-bar');

function updateBonusToggleUI() {
    btnToggleBonuses.textContent = bonusesEnabled ? '🎁 Бонусы: ВКЛ' : '🎁 Бонусы: ВЫКЛ';
}
updateBonusToggleUI();

btnToggleBonuses.addEventListener('click', () => {
    bonusesEnabled = !bonusesEnabled;
    localStorage.setItem('taksa_bonuses_enabled', bonusesEnabled);
    updateBonusToggleUI();
});

let bonusSpawnCounter = 0;
let isBonusAnimating = false;
let isBonusActive = false;
let bonusTimeLeft = 0;
let currentBonusType = null;

// Координаты и скорость полёта бонуса по экрану
let bonusPos = { x: 80, y: 150, vx: 130, vy: 110 };

const BONUS_TYPES = [
    { id: 'fill_bottom', icon: '🦴' },
    { id: 'shuffle',     icon: '🐾' },
    { id: 'clear_top',   icon: '🎄' },
    { id: 'points',      icon: '✨' }
];

function resetBonusState() {
    bonusSpawnCounter = 0;
    isBonusActive = false;
    bonusTimeLeft = 0;
    floatingBonusEl.classList.add('hidden');
    bonusTimerWrap.classList.add('hidden');
}

function spawnFloatingBonus() {
    if (!bonusesEnabled || !isGameRunning) return;

    const chosen = BONUS_TYPES[Math.floor(Math.random() * BONUS_TYPES.length)];
    currentBonusType = chosen.id;
    floatingBonusEl.textContent = chosen.icon;

    // Стартуем из случайной точки в верхней половине экрана
    bonusPos.x = 30 + Math.random() * (window.innerWidth - 110);
    bonusPos.y = 80 + Math.random() * 140;
    bonusPos.vx = (Math.random() > 0.5 ? 1 : -1) * (110 + Math.random() * 50);
    bonusPos.vy = (Math.random() > 0.5 ? 1 : -1) * (100 + Math.random() * 50);

    floatingBonusEl.style.left = bonusPos.x + 'px';
    floatingBonusEl.style.top = bonusPos.y + 'px';
    floatingBonusEl.classList.remove('hidden');

    bonusTimerBar.style.width = '100%';
    bonusTimerWrap.classList.remove('hidden');

    isBonusActive = true;
    bonusTimeLeft = BONUS_ACTIVE_TIME;
}

function applyBonusEffect() {
    if (!isBonusActive) return;
    resetBonusState();
    playSfx('clear');

    if (currentBonusType === 'fill_bottom') {
            const bottomRowIndex = arena.length - 1;
            const emptyCols = new Array();

            // Собираем координаты всех пустых клеток в самой нижней линии
            for (let x = 0; x < arena[bottomRowIndex].length; x++) {
                if (arena[bottomRowIndex][x] === 0) {
                    emptyCols.push(x);
                }
            }

            if (emptyCols.length === 0) {
                arenaSweep();
                showGameToast('excited', 'Бонус: нижняя линия закрыта! 🦴');
                return;
            }

            // Ставим падение фигур на паузу на время анимации
            isBonusAnimating = true;
            showGameToast('excited', 'Достраиваем нижний ряд! 🦴');

            let step = 0;
            const fillTimer = setInterval(() => {
                const colX = emptyCols[step];
                arena[bottomRowIndex][colX] = 1 + Math.floor(Math.random() * 7);
                playSfx('move'); // Лёгкий звук при появлении каждого кубика
                step++;

                // Когда все пустые клетки заполнены
                if (step >= emptyCols.length) {
                    clearInterval(fillTimer);

                    // Даём 250 мс полюбоваться на собранный ряд, затем сжигаем его и возвращаем игру
                    setTimeout(() => {
                        arenaSweep();
                        dropCounter = 0;
                        isBonusAnimating = false;
                    }, 250);
                }
            }, 90); // Скорость появления каждого кубика (90 мс)

        if (topOccupiedRow < arena.length) {
            for (let y = topOccupiedRow; y < arena.length; y++) {
                for (let x = 0; x < arena[y].length; x++) {
                    allBlocks.push(arena[y][x]);
                }
            }
            // Перемешиваем массив кубиков
            for (let i = allBlocks.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = allBlocks[i];
                allBlocks[i] = allBlocks[j];
                allBlocks[j] = tmp;
            }
            // Записываем обратно
            let idx = 0;
            for (let y = topOccupiedRow; y < arena.length; y++) {
                for (let x = 0; x < arena[y].length; x++) {
                    arena[y][x] = allBlocks[idx++];
                }
            }
            arenaSweep();
        }
        showGameToast('wink', 'Тыгыдык! Такса перемешала все фигуры! 🐾');

    } else if (currentBonusType === 'clear_top') {
        // 3. Сгрызаем 2 самых верхних занятых ряда
        let clearedRows = 0;
        for (let y = 0; y < arena.length && clearedRows < 2; y++) {
            if (arena[y].some(val => val !== 0)) {
                arena.splice(y, 1);
                arena.unshift(new Array(12).fill(0));
                clearedRows++;
            }
        }
        showGameToast('happy', 'Новогодний кусь! Верхние ряды очищены! 🎄');

    } else if (currentBonusType === 'points') {
        // 4. Дарим +50 бонусных очков
        player.score += 50;
        updateScore();
        showGameToast('excited', 'Золотые звёздочки! +50 очков! ✨');
    }
}

// Срабатывает мгновенно и по клику мышкой, и по касанию пальцем на iPhone
floatingBonusEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    applyBonusEffect();
});

function updateBonusSystem(deltaTime) {
    if (!bonusesEnabled) return;

    if (!isBonusActive) {
        bonusSpawnCounter += deltaTime;
        if (bonusSpawnCounter >= BONUS_SPAWN_INTERVAL) {
            bonusSpawnCounter = 0;
            spawnFloatingBonus();
        }
    } else {
        bonusTimeLeft -= deltaTime;
        if (bonusTimeLeft <= 0) {
            resetBonusState();
            return;
        }

        // Обновляем ширину полоски таймера внизу экрана
        const pct = Math.max(0, (bonusTimeLeft / BONUS_ACTIVE_TIME) * 100);
        bonusTimerBar.style.width = pct + '%';

        // Двигаем летающий бонус по экрану с отскоком от краёв
        const dtSec = deltaTime / 1000;
        bonusPos.x += bonusPos.vx * dtSec;
        bonusPos.y += bonusPos.vy * dtSec;

        const maxX = window.innerWidth - 68;
        const maxY = window.innerHeight - 80;

        if (bonusPos.x <= 8) { bonusPos.x = 8; bonusPos.vx = Math.abs(bonusPos.vx); }
        if (bonusPos.x >= maxX) { bonusPos.x = maxX; bonusPos.vx = -Math.abs(bonusPos.vx); }
        if (bonusPos.y <= 60) { bonusPos.y = 60; bonusPos.vy = Math.abs(bonusPos.vy); }
        if (bonusPos.y >= maxY) { bonusPos.y = maxY; bonusPos.vy = -Math.abs(bonusPos.vy); }

        floatingBonusEl.style.left = bonusPos.x + 'px';
        floatingBonusEl.style.top = bonusPos.y + 'px';
    }
}

// ==========================================
// 10. ПРЕЛОАДЕР (НОГИ + ПАРЯЩАЯ ТАКСА И ОЖИДАНИЕ РЕСУРСОВ)
// ==========================================
const loadingScreen = document.getElementById('loading-screen');
const loaderLegsCanvas = document.getElementById('loader-legs');
const loaderTaksaCanvas = document.getElementById('loader-taksa');
const loaderStatusEl = document.getElementById('loader-status');
const loaderBarFill = document.getElementById('loader-bar-fill');

const loaderSheet = new Image();
loaderSheet.src = 'loader.png';
loaderSheet.onload = function() {
    const sw = loaderSheet.width;
    const sh = loaderSheet.height;
    const splitX = Math.floor(sw * 0.62);

    // 1. Ноги
    const legsTemp = document.createElement('canvas');
    legsTemp.width = splitX;
    legsTemp.height = sh;
    legsTemp.getContext('2d').drawImage(loaderSheet, 0, 0, splitX, sh, 0, 0, splitX, sh);
    const legsClean = cleanAndTrimSprite(legsTemp);

    loaderLegsCanvas.width = legsClean.width;
    loaderLegsCanvas.height = legsClean.height;
    loaderLegsCanvas.getContext('2d').drawImage(legsClean, 0, 0);

    // 2. Спящая такса
    const taksaTemp = document.createElement('canvas');
    taksaTemp.width = sw - splitX;
    taksaTemp.height = sh;
    taksaTemp.getContext('2d').drawImage(loaderSheet, splitX, 0, sw - splitX, sh, 0, 0, sw - splitX, sh);
    const taksaClean = cleanAndTrimSprite(taksaTemp);

    loaderTaksaCanvas.width = taksaClean.width;
    loaderTaksaCanvas.height = taksaClean.height;
    loaderTaksaCanvas.getContext('2d').drawImage(taksaClean, 0, 0);
};

function runPreloader() {
    const startTime = Date.now();
    const minDisplayTime = 4500;

    const filesToPreload = new Array(
        'loader.png',
        'taksy.png',
        'narrator.png',
        'icon.png',
        'move.mp3',
        'rotate.mp3',
        'down.mp3',
        'drop.mp3',
        'clear.mp3'
    );

    let filesDone = 0;
    const totalCount = filesToPreload.length;

    filesToPreload.forEach(url => {
        fetch(url)
            .then(() => { filesDone++; })
            .catch(() => { filesDone++; });
    });

    const progressTimer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const timePct = Math.min(100, Math.round((elapsed / minDisplayTime) * 100));
        const filesPct = Math.round((filesDone / totalCount) * 100);

        const displayPct = Math.min(timePct, filesPct);

        loaderBarFill.style.width = displayPct + '%';
        loaderStatusEl.textContent = 'Готовим такс к Новому году... ' + displayPct + '%';

        if (displayPct >= 100) {
            clearInterval(progressTimer);
            setTimeout(() => {
                loadingScreen.classList.add('fade-out');
                if (!localStorage.getItem('taksa_vn_seen')) {
                    openVisualNovel();
                }
            }, 300);
        }
    }, 50);
}

const tapStartScreen = document.getElementById('tap-start-screen');
let hasTappedToStart = false;

tapStartScreen.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (hasTappedToStart) return;
    hasTappedToStart = true;

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    if (playlist.length > 0) {
        if (!localStorage.getItem('taksa_vn_seen')) {
            // Карточки ещё не просмотрены -> играет поздравление (песня №1)
            loadAndPlayTrack(0);
        } else {
            // Карточки просмотрены -> играет новогодняя песня по заданному номеру
            loadAndPlayTrack(playlist[NEW_YEAR_TRACK_INDEX] ? NEW_YEAR_TRACK_INDEX : 0);
        }
    }

    tapStartScreen.classList.add('fade-out');
    runPreloader();
});



// ==========================================
// 11. ЭКРАН GAME OVER (ОЧИСТКА ФОНА И СКЛОНЕНИЕ ОЧКОВ)
// ==========================================
const gameoverCanvas = document.getElementById('gameover-canvas');
const gameoverSheet = new Image();
gameoverSheet.src = 'gameover.png';
gameoverSheet.onload = function() {
    const temp = document.createElement('canvas');
    temp.width = gameoverSheet.width;
    temp.height = gameoverSheet.height;
    temp.getContext('2d').drawImage(gameoverSheet, 0, 0);

    const cleanBanner = cleanAndTrimSprite(temp);
    gameoverCanvas.width = cleanBanner.width;
    gameoverCanvas.height = cleanBanner.height;
    gameoverCanvas.getContext('2d').drawImage(cleanBanner, 0, 0);
};

// Правильное склонение: 1 очко, 2 очка, 5 очков
function formatPointsCount(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + ' очко';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return n + ' очка';
    return n + ' очков';
}

document.getElementById('btn-gameover-menu').addEventListener('click', () => {
    document.getElementById('gameover-overlay').classList.add('hidden');
    gameScreen.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    menuLevelsStep.classList.remove('hidden');
    menuStartStep.classList.add('hidden');
    refreshMenuBestScores();
});

// ==========================================
// 12. ПИКСЕЛЬНЫЙ СНЕГОПАД В МЕНЮ
// ==========================================
const snowCanvas = document.getElementById('snow-canvas');
const snowCtx = snowCanvas.getContext('2d');

const snowflakes = new Array();
const SNOW_COUNT = 35;

function initSnow() {
    snowCanvas.width = window.innerWidth;
    snowCanvas.height = window.innerHeight;
    snowflakes.length = 0;

    for (let i = 0; i < SNOW_COUNT; i++) {
        snowflakes.push({
            x: Math.random() * snowCanvas.width,
            y: Math.random() * snowCanvas.height,
            size: Math.random() > 0.5 ? 3 : 2,
            speedY: 0.5 + Math.random() * 0.8,
            driftX: (Math.random() - 0.5) * 0.4,
            phase: Math.random() * Math.PI * 2
        });
    }
}

window.addEventListener('resize', initSnow);

function animateSnow() {
    snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);

    // Снег идёт в главном меню и при выборе уровня (отключается только во время самой игры)
    if (!mainMenu.classList.contains('hidden')) {
        snowCtx.fillStyle = 'rgba(255, 248, 235, 0.65)';

        snowflakes.forEach(flake => {
            flake.y += flake.speedY;
            flake.phase += 0.02;
            flake.x += flake.driftX + Math.sin(flake.phase) * 0.3;

            if (flake.y > snowCanvas.height) {
                flake.y = -4;
                flake.x = Math.random() * snowCanvas.width;
            }
            if (flake.x > snowCanvas.width) flake.x = 0;
            if (flake.x < 0) flake.x = snowCanvas.width;

            snowCtx.fillRect(Math.round(flake.x), Math.round(flake.y), flake.size, flake.size);
        });
    }
    requestAnimationFrame(animateSnow);
}

initSnow();
animateSnow();


update();
