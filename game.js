const SIZE = 4;
const STORAGE_KEY = "prj2048-best-score";

const boardEl = document.getElementById("board");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const statusEl = document.getElementById("status");
const overlayEl = document.getElementById("overlay");
const overlayTitleEl = document.getElementById("overlay-title");
const overlayCopyEl = document.getElementById("overlay-copy");
const newGameBtn = document.getElementById("new-game");
const restartBtn = document.getElementById("restart");
const overlayRestartBtn = document.getElementById("overlay-restart");
const padButtons = document.querySelectorAll("[data-dir]");

let board = [];
let score = 0;
let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
let hasWon = false;
let winAcknowledged = false;
let gameOver = false;
let lastSpawn = null;

function createEmptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function initCells() {
  const layer = document.createElement("div");
  layer.className = "cell-layer";

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      layer.appendChild(cell);
    }
  }

  boardEl.appendChild(layer);
}

function syncCellLayer() {
  const cellLayer = boardEl.querySelector(".cell-layer");
  if (!cellLayer) {
    return;
  }

  const cells = cellLayer.querySelectorAll(".cell");
  cells.forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const { x, y, tileSize } = getTransform(row, col);
    cell.style.width = `${tileSize}px`;
    cell.style.height = `${tileSize}px`;
    cell.style.transform = `translate(${x}px, ${y}px)`;
  });
}

function updateScoreboard() {
  scoreEl.textContent = String(score);
  bestScoreEl.textContent = String(bestScore);
}

function updateStatus(message) {
  statusEl.textContent = message;
}

function boardHasMoves(current) {
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const value = current[row][col];
      if (!value) {
        return true;
      }
      if (col < SIZE - 1 && value === current[row][col + 1]) {
        return true;
      }
      if (row < SIZE - 1 && value === current[row + 1][col]) {
        return true;
      }
    }
  }
  return false;
}

function spawnTile() {
  const empties = [];

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      if (board[row][col] === 0) {
        empties.push([row, col]);
      }
    }
  }

  if (empties.length === 0) {
    return false;
  }

  const [row, col] = empties[Math.floor(Math.random() * empties.length)];
  board[row][col] = Math.random() < 0.9 ? 2 : 4;
  lastSpawn = { row, col };
  return true;
}

function getTransform(row, col) {
  const boardWidth = boardEl.getBoundingClientRect().width;
  const gap = parseFloat(getComputedStyle(boardEl).getPropertyValue("--gap")) || 12;
  const tileSize = (boardWidth - gap * (SIZE + 1)) / SIZE;
  const x = col * (tileSize + gap);
  const y = row * (tileSize + gap);
  return { x, y, tileSize };
}

function render() {
  syncCellLayer();

  const prevTileLayer = boardEl.querySelector(".tile-layer");
  if (prevTileLayer) {
    prevTileLayer.remove();
  }

  const tileLayer = document.createElement("div");
  tileLayer.className = "tile-layer";

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const value = board[row][col];
      if (!value) {
        continue;
      }

      const tile = document.createElement("div");
      tile.className = "tile";
      tile.dataset.value = String(value);
      tile.setAttribute("role", "gridcell");
      tile.setAttribute("aria-label", `数字 ${value}`);
      tile.innerHTML = `<span>${value}</span>`;

      const { x, y, tileSize } = getTransform(row, col);
      tile.style.width = `${tileSize}px`;
      tile.style.height = `${tileSize}px`;
      tile.style.transform = `translate(${x}px, ${y}px)`;

      if (lastSpawn && lastSpawn.row === row && lastSpawn.col === col) {
        tile.classList.add("is-new");
      }

      tileLayer.appendChild(tile);
    }
  }

  boardEl.appendChild(tileLayer);
  updateScoreboard();

  const canContinue = boardHasMoves(board);
  gameOver = !canContinue;

  if (hasWon && !winAcknowledged) {
    const winCopy = canContinue
      ? "已经合成到 2048 了，点击继续游戏还能冲更高分。"
      : "已经合成到 2048，但棋盘也已经走不动了。";

    overlayEl.classList.remove("hidden");
    overlayEl.setAttribute("aria-hidden", "false");
    overlayTitleEl.textContent = "你赢了";
    overlayCopyEl.textContent = winCopy;
    overlayRestartBtn.textContent = canContinue ? "继续游戏" : "再来一局";
    updateStatus("你已经合成 2048，可以选择继续游戏。");
  } else if (!canContinue) {
    overlayEl.classList.remove("hidden");
    overlayEl.setAttribute("aria-hidden", "false");
    overlayTitleEl.textContent = "游戏结束";
    overlayCopyEl.textContent = "棋盘已经没有可移动的位置了，点击再来一局重新开始。";
    overlayRestartBtn.textContent = "再来一局";
    updateStatus("游戏结束了，点击新游戏继续。");
  } else {
    overlayEl.classList.add("hidden");
    overlayEl.setAttribute("aria-hidden", "true");
  }
}

function handleOverlayAction() {
  if (hasWon && !winAcknowledged && boardHasMoves(board)) {
    winAcknowledged = true;
    updateStatus("继续挑战已开启，下一步仍然可以移动。");
    render();
    return;
  }

  resetGame();
}

function resetGame() {
  board = createEmptyBoard();
  score = 0;
  hasWon = false;
  winAcknowledged = false;
  gameOver = false;
  lastSpawn = null;
  spawnTile();
  spawnTile();
  updateStatus("新的棋盘已经打开，准备开始合并。");
  render();
}

function mergeLine(values) {
  const filtered = values.filter((value) => value !== 0);
  const merged = [];
  let gained = 0;

  for (let i = 0; i < filtered.length; i += 1) {
    const current = filtered[i];
    const next = filtered[i + 1];
    if (current === next) {
      const doubled = current * 2;
      merged.push(doubled);
      gained += doubled;
      i += 1;
    } else {
      merged.push(current);
    }
  }

  while (merged.length < SIZE) {
    merged.push(0);
  }

  return { line: merged, gained };
}

function move(direction) {
  if (gameOver) {
    return;
  }

  const previous = board.map((row) => [...row]);
  let moved = false;
  let gainedTotal = 0;
  const nextBoard = createEmptyBoard();

  const readLine = (index) => {
    if (direction === "left") {
      return board[index];
    }
    if (direction === "right") {
      return [...board[index]].reverse();
    }
    if (direction === "up") {
      return board.map((row) => row[index]);
    }
    return board.map((row) => row[index]).reverse();
  };

  const writeLine = (index, line) => {
    if (direction === "left") {
      nextBoard[index] = line;
      return;
    }
    if (direction === "right") {
      nextBoard[index] = [...line].reverse();
      return;
    }
    if (direction === "up") {
      line.forEach((value, row) => {
        nextBoard[row][index] = value;
      });
      return;
    }
    [...line].reverse().forEach((value, row) => {
      nextBoard[row][index] = value;
    });
  };

  for (let i = 0; i < SIZE; i += 1) {
    const line = readLine(i);
    const { line: mergedLine, gained } = mergeLine(line);
    gainedTotal += gained;
    writeLine(i, mergedLine);
  }

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      if (nextBoard[row][col] !== previous[row][col]) {
        moved = true;
      }
    }
  }

  if (!moved) {
    updateStatus("这一方向没有变化，换个方向试试。");
    return;
  }

  board = nextBoard;
  score += gainedTotal;
  bestScore = Math.max(bestScore, score);
  localStorage.setItem(STORAGE_KEY, String(bestScore));

  if (board.flat().includes(2048)) {
    hasWon = true;
  }

  spawnTile();
  gameOver = !boardHasMoves(board);
  render();
}

function handleKeydown(event) {
  const map = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    a: "left",
    d: "right",
    w: "up",
    s: "down",
    A: "left",
    D: "right",
    W: "up",
    S: "down",
  };

  const direction = map[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  move(direction);
}

function setupControls() {
  padButtons.forEach((button) => {
    button.addEventListener("click", () => move(button.dataset.dir));
  });

  newGameBtn.addEventListener("click", resetGame);
  restartBtn.addEventListener("click", resetGame);
  overlayRestartBtn.addEventListener("click", handleOverlayAction);
  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("resize", render);
}

function boot() {
  initCells();
  updateScoreboard();
  setupControls();
  resetGame();
}

boot();
