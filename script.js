/**
 * Tic-Tac-Toe Web App with Smart AI & Minimax
 */

(() => {
  'use strict';

  // Winning combinations (rows, columns, diagonals)
  const WINNING_COMBINATIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
  ];

  // DOM Elements
  const boardEl = document.getElementById('board');
  const cells = Array.from(document.querySelectorAll('.cell'));
  const statusBanner = document.getElementById('statusBanner');
  const statusText = document.getElementById('statusText');
  const strikeSvg = document.getElementById('strikeSvg');
  const strikeLine = document.getElementById('strikeLine');
  const boardWrapper = document.querySelector('.board-wrapper');

  const playerLabel = document.getElementById('playerLabel');
  const aiLabel = document.getElementById('aiLabel');
  const playerScoreEl = document.getElementById('playerScore');
  const tieScoreEl = document.getElementById('tieScore');
  const aiScoreEl = document.getElementById('aiScore');

  const difficultyButtons = document.querySelectorAll('#difficultyGroup .pill-btn');
  const symbolButtons = document.querySelectorAll('#symbolGroup .pill-btn');
  const resetRoundBtn = document.getElementById('resetRoundBtn');
  const resetScoresBtn = document.getElementById('resetScoresBtn');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const soundIcon = document.getElementById('soundIcon');

  // Game State
  let board = Array(9).fill(null);
  let playerSymbol = 'X';
  let aiSymbol = 'O';
  let currentTurn = 'X';
  let difficulty = 'unbeatable'; // 'easy' | 'medium' | 'unbeatable'
  let gameActive = true;
  let isAiThinking = false;

  // Sound Synth via Web Audio API
  let soundEnabled = localStorage.getItem('ttt_sound') !== 'false';
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTone(freq, type = 'sine', duration = 0.1, delay = 0) {
    if (!soundEnabled || !audioCtx) return;
    try {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Audio fallback silent
    }
  }

  function playSound(name) {
    initAudio();
    if (!soundEnabled) return;

    if (name === 'move') {
      playTone(520, 'sine', 0.08);
    } else if (name === 'aiMove') {
      playTone(390, 'triangle', 0.1);
    } else if (name === 'win') {
      playTone(523.25, 'triangle', 0.12, 0);       // C5
      playTone(659.25, 'triangle', 0.12, 0.1);     // E5
      playTone(783.99, 'triangle', 0.25, 0.2);     // G5
    } else if (name === 'lose') {
      playTone(440.00, 'sawtooth', 0.12, 0);       // A4
      playTone(370.00, 'sawtooth', 0.15, 0.12);    // F#4
      playTone(311.13, 'sawtooth', 0.3, 0.25);     // D#4
    } else if (name === 'tie') {
      playTone(440, 'sine', 0.1, 0);
      playTone(440, 'sine', 0.15, 0.12);
    }
  }

  // Scores State
  let scores = { player: 0, ties: 0, ai: 0 };
  const savedScores = localStorage.getItem('ttt_scores');
  if (savedScores) {
    try {
      scores = JSON.parse(savedScores);
    } catch {
      scores = { player: 0, ties: 0, ai: 0 };
    }
  }

  function updateScoreDisplay() {
    playerScoreEl.textContent = scores.player;
    tieScoreEl.textContent = scores.ties;
    aiScoreEl.textContent = scores.ai;
    playerLabel.textContent = `Вы (${playerSymbol})`;
    aiLabel.textContent = `ИИ (${aiSymbol})`;
  }

  function saveScores() {
    localStorage.setItem('ttt_scores', JSON.stringify(scores));
  }

  // Status Banner Helpers
  function setStatus(text, modifier = '') {
    statusText.textContent = text;
    statusBanner.className = 'status-banner ' + modifier;
  }

  // Win / Tie Check
  function checkWinner(currentBoard) {
    for (const combo of WINNING_COMBINATIONS) {
      const [a, b, c] = combo;
      if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
        return { winner: currentBoard[a], combination: combo };
      }
    }
    if (currentBoard.every(cell => cell !== null)) {
      return { winner: 'tie', combination: null };
    }
    return null;
  }

  function getAvailableMoves(currentBoard) {
    const moves = [];
    for (let i = 0; i < 9; i++) {
      if (currentBoard[i] === null) moves.push(i);
    }
    return moves;
  }

  // Minimax Algorithm
  function minimax(currentBoard, depth, isMaximizing) {
    const outcome = checkWinner(currentBoard);
    if (outcome) {
      if (outcome.winner === aiSymbol) return 10 - depth;
      if (outcome.winner === playerSymbol) return depth - 10;
      if (outcome.winner === 'tie') return 0;
    }

    const available = getAvailableMoves(currentBoard);

    if (isMaximizing) {
      let maxScore = -Infinity;
      for (const move of available) {
        currentBoard[move] = aiSymbol;
        const score = minimax(currentBoard, depth + 1, false);
        currentBoard[move] = null;
        maxScore = Math.max(maxScore, score);
      }
      return maxScore;
    } else {
      let minScore = Infinity;
      for (const move of available) {
        currentBoard[move] = playerSymbol;
        const score = minimax(currentBoard, depth + 1, true);
        currentBoard[move] = null;
        minScore = Math.min(minScore, score);
      }
      return minScore;
    }
  }

  function getUnbeatableMove(currentBoard) {
    const available = getAvailableMoves(currentBoard);

    // Empty board optimization (take center or random corner)
    if (available.length === 9) {
      const optimalOpenings = [0, 2, 4, 6, 8];
      return optimalOpenings[Math.floor(Math.random() * optimalOpenings.length)];
    }

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const move of available) {
      currentBoard[move] = aiSymbol;
      const score = minimax(currentBoard, 0, false);
      currentBoard[move] = null;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }

    // Pick randomly among moves with equally optimal score
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function getMediumMove(currentBoard) {
    const available = getAvailableMoves(currentBoard);

    // 1. Check if AI can win immediately
    for (const move of available) {
      currentBoard[move] = aiSymbol;
      if (checkWinner(currentBoard)?.winner === aiSymbol) {
        currentBoard[move] = null;
        return move;
      }
      currentBoard[move] = null;
    }

    // 2. Check if player can win next turn and block them
    for (const move of available) {
      currentBoard[move] = playerSymbol;
      if (checkWinner(currentBoard)?.winner === playerSymbol) {
        currentBoard[move] = null;
        return move;
      }
      currentBoard[move] = null;
    }

    // 3. 60% chance to pick center if open
    if (currentBoard[4] === null && Math.random() < 0.6) {
      return 4;
    }

    // 4. Fallback: random available move
    return available[Math.floor(Math.random() * available.length)];
  }

  function getEasyMove(currentBoard) {
    const available = getAvailableMoves(currentBoard);
    return available[Math.floor(Math.random() * available.length)];
  }

  function calculateAiMove() {
    if (difficulty === 'easy') {
      return getEasyMove(board);
    } else if (difficulty === 'medium') {
      return getMediumMove(board);
    } else {
      return getUnbeatableMove(board);
    }
  }

  // Draw SVG Winning Line
  function drawWinningLine(combo) {
    const [startIdx, , endIdx] = combo;
    const startCell = cells[startIdx];
    const endCell = cells[endIdx];

    const wrapperRect = boardWrapper.getBoundingClientRect();
    const startRect = startCell.getBoundingClientRect();
    const endRect = endCell.getBoundingClientRect();

    const x1 = startRect.left + startRect.width / 2 - wrapperRect.left;
    const y1 = startRect.top + startRect.height / 2 - wrapperRect.top;
    const x2 = endRect.left + endRect.width / 2 - wrapperRect.left;
    const y2 = endRect.top + endRect.height / 2 - wrapperRect.top;

    strikeLine.setAttribute('x1', x1);
    strikeLine.setAttribute('y1', y1);
    strikeLine.setAttribute('x2', x2);
    strikeLine.setAttribute('y2', y2);

    strikeSvg.classList.add('active');

    // Highlight cells
    combo.forEach(idx => cells[idx].classList.add('winning-cell'));
  }

  function clearWinningLine() {
    strikeSvg.classList.remove('active');
    cells.forEach(cell => cell.classList.remove('winning-cell'));
  }

  // Cell rendering
  function renderBoard() {
    board.forEach((val, idx) => {
      const cell = cells[idx];
      cell.textContent = val || '';
      cell.className = 'cell';
      if (val === 'X') cell.classList.add('x');
      if (val === 'O') cell.classList.add('o');
      cell.disabled = val !== null || !gameActive || isAiThinking;
    });
  }

  // End game handler
  function handleGameOver(result) {
    gameActive = false;
    isAiThinking = false;
    renderBoard();

    if (result.winner === 'tie') {
      scores.ties++;
      saveScores();
      updateScoreDisplay();
      setStatus('Ничья! 🤝', 'tie');
      playSound('tie');
    } else if (result.winner === playerSymbol) {
      scores.player++;
      saveScores();
      updateScoreDisplay();
      drawWinningLine(result.combination);
      setStatus('Вы победили! 🎉', 'win');
      playSound('win');
    } else {
      scores.ai++;
      saveScores();
      updateScoreDisplay();
      drawWinningLine(result.combination);
      setStatus('ИИ победил! 🤖', 'lose');
      playSound('lose');
    }
  }

  // AI Turn Execution
  function triggerAiTurn() {
    if (!gameActive) return;

    isAiThinking = true;
    renderBoard();
    setStatus('ИИ думает...');

    // Small delay for natural perception
    const delay = difficulty === 'easy' ? 300 : 450;
    setTimeout(() => {
      if (!gameActive) return;

      const aiMove = calculateAiMove();
      if (aiMove !== undefined && aiMove !== null) {
        board[aiMove] = aiSymbol;
        playSound('aiMove');

        const outcome = checkWinner(board);
        if (outcome) {
          handleGameOver(outcome);
          return;
        }

        currentTurn = playerSymbol;
        isAiThinking = false;
        renderBoard();
        setStatus('Ваш ход');
      }
    }, delay);
  }

  // Cell Click Handler
  function onCellClick(e) {
    initAudio();
    const cell = e.target.closest('.cell');
    if (!cell) return;

    const index = parseInt(cell.dataset.index, 10);
    if (board[index] !== null || !gameActive || isAiThinking || currentTurn !== playerSymbol) {
      return;
    }

    // Player move
    board[index] = playerSymbol;
    playSound('move');
    renderBoard();

    const outcome = checkWinner(board);
    if (outcome) {
      handleGameOver(outcome);
      return;
    }

    currentTurn = aiSymbol;
    triggerAiTurn();
  }

  // Reset Round
  function resetRound() {
    board = Array(9).fill(null);
    clearWinningLine();
    gameActive = true;
    isAiThinking = false;
    currentTurn = 'X'; // 'X' always opens the game

    if (playerSymbol === 'X') {
      setStatus('Ваш ход');
      renderBoard();
    } else {
      // AI plays first as X
      renderBoard();
      triggerAiTurn();
    }
  }

  // Reset Scores
  function resetScores() {
    scores = { player: 0, ties: 0, ai: 0 };
    saveScores();
    updateScoreDisplay();
  }

  // Event Listeners: Difficulty
  difficultyButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      difficultyButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      difficulty = btn.dataset.difficulty;
    });
  });

  // Event Listeners: Symbol Selection
  symbolButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const chosen = btn.dataset.symbol;
      if (chosen === playerSymbol) return;

      symbolButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      playerSymbol = chosen;
      aiSymbol = chosen === 'X' ? 'O' : 'X';
      updateScoreDisplay();
      resetRound();
    });
  });

  // Event Listeners: Sound Toggle
  function updateSoundIcon() {
    soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
  }

  soundToggleBtn.addEventListener('click', () => {
    initAudio();
    soundEnabled = !soundEnabled;
    localStorage.setItem('ttt_sound', soundEnabled ? 'true' : 'false');
    updateSoundIcon();
  });

  // Action Buttons
  resetRoundBtn.addEventListener('click', resetRound);
  resetScoresBtn.addEventListener('click', resetScores);
  boardEl.addEventListener('click', onCellClick);

  // Window resize: re-align SVG strike line if active
  window.addEventListener('resize', () => {
    const outcome = checkWinner(board);
    if (outcome && outcome.winner !== 'tie' && !gameActive) {
      drawWinningLine(outcome.combination);
    }
  });

  // Initialize
  updateScoreDisplay();
  updateSoundIcon();
  resetRound();
})();
