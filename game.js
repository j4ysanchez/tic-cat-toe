// Screens, turns, scoreboard and animations.
(function () {
  const { other, result, chooseMove } = window.Logic;
  const NAMES = { cat: 'Cat', dog: 'Puppy' };
  const $ = (selector) => document.querySelector(selector);

  // Storage can be unavailable (some private modes), so never let it break the game.
  const store = {
    load(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    save(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not saved */ }
    },
  };

  const noScores = () => ({ cat: 0, dog: 0, draw: 0 });
  let scores = { ...noScores(), ...store.load('tct-scores', {}) };
  let muted = store.load('tct-muted', false);

  const settings = { mode: 'friend', side: 'cat', difficulty: 'medium' };
  let board, turn, over, timer;
  let starter = 'cat';

  const boardEl = $('#board');
  const cells = Array.from({ length: 9 }, (_, i) => {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.addEventListener('click', () => {
      if (!over && !board[i] && !computerTurn()) place(i);
    });
    boardEl.insertBefore(cell, $('#win-line'));
    return cell;
  });

  const computerTurn = () => settings.mode === 'computer' && turn !== settings.side;

  function label(i) {
    const where = `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`;
    cells[i].setAttribute('aria-label', `${where}: ${board[i] ? NAMES[board[i]] : 'empty'}`);
  }

  function newRound() {
    clearTimeout(timer);
    board = Array(9).fill(null);
    turn = starter;
    over = false;
    cells.forEach((cell, i) => {
      cell.innerHTML = '';
      cell.classList.remove('winner');
      label(i);
    });
    $('#win-line').classList.remove('show');
    $('#again').textContent = 'Restart round';
    update();
  }

  function update() {
    if (!over) {
      let text = `${NAMES[turn]}'s turn`;
      if (settings.mode === 'computer') {
        text = computerTurn() ? `${NAMES[turn]} is thinking…` : `Your turn, ${NAMES[turn]}`;
      }
      $('#status').textContent = text;
    }
    boardEl.classList.toggle('locked', over || computerTurn());
    if (!over && computerTurn()) {
      clearTimeout(timer);
      timer = setTimeout(() => place(chooseMove(board, turn, settings.difficulty)), 700);
    }
  }

  function place(i) {
    board[i] = turn;
    cells[i].innerHTML = window.Art[turn];
    label(i);
    window.Sound.play(turn);

    const end = result(board);
    if (end) {
      finish(end);
    } else {
      turn = other(turn);
      update();
    }
  }

  function finish({ winner, line }) {
    over = true;
    starter = other(starter); // players alternate who goes first
    scores[winner] += 1;
    store.save('tct-scores', scores);
    showScores();

    if (winner === 'draw') {
      $('#status').textContent = "It's a draw!";
      window.Sound.play('draw');
    } else {
      $('#status').textContent = `${NAMES[winner]} wins!`;
      line.forEach((i) => cells[i].classList.add('winner'));
      drawLine(line[0], line[2]);
      window.Sound.play('win');
    }
    $('#again').textContent = 'Next round';
    update();
  }

  function drawLine(from, to) {
    const centre = (i) => [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50];
    const [x1, y1] = centre(from);
    const [x2, y2] = centre(to);
    const line = $('#win-line line');
    Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => line.setAttribute(k, v));
    const svg = $('#win-line');
    svg.classList.remove('show');
    svg.getBoundingClientRect(); // restart the drawing animation
    svg.classList.add('show');
  }

  function showScores() {
    for (const key of Object.keys(scores)) $(`#score-${key}`).textContent = scores[key];
  }

  function showMute() {
    window.Sound.setMuted(muted);
    $('#mute').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
    $('#mute').setAttribute('aria-pressed', String(muted));
  }

  function showScreen(name) {
    $('#menu').hidden = name !== 'menu';
    $('#game').hidden = name !== 'game';
  }

  $('#menu-form').addEventListener('change', (event) => {
    settings[event.target.name] = event.target.value;
    $('#computer-options').hidden = settings.mode !== 'computer';
  });

  $('#menu-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    for (const key of Object.keys(settings)) settings[key] = data.get(key);
    starter = 'cat';
    showScreen('game');
    newRound();
  });

  $('#again').addEventListener('click', newRound);
  $('#back').addEventListener('click', () => {
    clearTimeout(timer);
    showScreen('menu');
  });
  $('#reset').addEventListener('click', () => {
    scores = noScores();
    store.save('tct-scores', scores);
    showScores();
  });
  $('#mute').addEventListener('click', () => {
    muted = !muted;
    store.save('tct-muted', muted);
    showMute();
  });

  document.querySelectorAll('[data-art]').forEach((el) => {
    el.innerHTML = window.Art[el.dataset.art];
  });
  // The browser may restore earlier menu choices on reload.
  $('#computer-options').hidden = new FormData($('#menu-form')).get('mode') !== 'computer';
  settings.mode = new FormData($('#menu-form')).get('mode');
  showScores();
  showMute();
})();
