/**
 * AlgoritmoViz — Geradores de labirinto e obstáculos para o grid de Pathfinding.
 * Inclui Recursive Backtracking (iterativo), obstáculos aleatórios e terreno ponderado.
 */
(function (global) {
  'use strict';

  const namespace = (global.AlgoritmoViz = global.AlgoritmoViz || {});

  /**
   * Embaralha um array no local usando Fisher-Yates.
   * @template T
   * @param {T[]} array
   * @returns {T[]}
   */
  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = array[i];
      array[i] = array[j];
      array[j] = temp;
    }
    return array;
  }

  /**
   * Verifica se uma célula coincide com o nó inicial ou final.
   */
  function isEndpoint(row, col, start, end) {
    return (row === start.row && col === start.col) || (row === end.row && col === end.col);
  }

  /**
   * Verifica se a coordenada está dentro dos limites do grid.
   */
  function inBounds(row, col, rows, cols) {
    return row >= 0 && row < rows && col >= 0 && col < cols;
  }

  /**
   * Conecta um ponto terminal (início ou fim) ao corredor aberto mais próximo,
   * evitando que fique isolado caso esteja em uma coordenada par da grade.
   */
  function ensureEndpointConnected(walls, point, rows, cols) {
    walls[point.row][point.col] = false;

    const cardinals = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ];

    // Se já possui um vizinho livre, está conectado.
    for (const [dr, dc] of cardinals) {
      const nr = point.row + dr;
      const nc = point.col + dc;
      if (inBounds(nr, nc, rows, cols) && !walls[nr][nc]) {
        return;
      }
    }

    // Caso contrário, abre um pequeno corredor em direção a um vizinho válido.
    for (const [dr, dc] of cardinals) {
      const nr = point.row + dr;
      const nc = point.col + dc;
      if (inBounds(nr, nc, rows, cols)) {
        walls[nr][nc] = false;
        const nnr = nr + dr;
        const nnc = nc + dc;
        if (inBounds(nnr, nnc, rows, cols) && !walls[nnr][nnc]) {
          return;
        }
      }
    }
  }

  /**
   * Gera um labirinto perfeito utilizando Recursive Backtracking (DFS iterativo).
   * Trabalha com saltos de 2 células para criar paredes finas e corredores contínuos.
   *
   * @param {number} rows Quantidade de linhas do grid.
   * @param {number} cols Quantidade de colunas do grid.
   * @param {{row: number, col: number}} start Coordenada inicial.
   * @param {{row: number, col: number}} end Coordenada final.
   * @returns {{walls: boolean[][], weights: number[][]}}
   */
  function generateRecursiveBacktracking(rows, cols, start, end) {
    const walls = Array.from({ length: rows }, () => Array(cols).fill(true));
    const weights = Array.from({ length: rows }, () => Array(cols).fill(1));
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));

    // Garante ponto de partida ímpar dentro dos limites (melhor alinhamento de corredores).
    const originRow = rows > 2 ? (start.row % 2 === 1 ? start.row : Math.min(rows - 2, start.row + 1)) : start.row;
    const originCol = cols > 2 ? (start.col % 2 === 1 ? start.col : Math.min(cols - 2, start.col + 1)) : start.col;

    const stack = [{ row: originRow, col: originCol }];
    visited[originRow][originCol] = true;
    walls[originRow][originCol] = false;

    const stepDirections = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2]
    ];

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const candidates = [];

      for (const [dr, dc] of stepDirections) {
        const nr = current.row + dr;
        const nc = current.col + dc;
        if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && !visited[nr][nc]) {
          candidates.push({ row: nr, col: nc, wallRow: current.row + dr / 2, wallCol: current.col + dc / 2 });
        }
      }

      if (candidates.length === 0) {
        stack.pop();
        continue;
      }

      shuffle(candidates);
      const next = candidates[0];
      visited[next.row][next.col] = true;
      walls[next.wallRow][next.wallCol] = false;
      walls[next.row][next.col] = false;
      stack.push({ row: next.row, col: next.col });
    }

    // Abre algumas passagens extras em grades grandes para criar múltiplos caminhos interessantes
    // (evidenciando diferenças entre A*, Dijkstra, BFS e DFS).
    const extraOpenings = Math.floor((rows * cols) * 0.025);
    let opened = 0;
    let attempts = 0;
    while (opened < extraOpenings && attempts < extraOpenings * 10) {
      attempts += 1;
      const r = 1 + Math.floor(Math.random() * Math.max(1, rows - 2));
      const c = 1 + Math.floor(Math.random() * Math.max(1, cols - 2));
      if (!walls[r][c]) continue;

      const verticalPassage = !walls[r - 1][c] && !walls[r + 1][c] && walls[r][c - 1] && walls[r][c + 1];
      const horizontalPassage = !walls[r][c - 1] && !walls[r][c + 1] && walls[r - 1][c] && walls[r + 1][c];
      if (verticalPassage || horizontalPassage) {
        walls[r][c] = false;
        opened += 1;
      }
    }

    ensureEndpointConnected(walls, start, rows, cols);
    ensureEndpointConnected(walls, end, rows, cols);

    return { walls, weights };
  }

  /**
   * Gera obstáculos aleatórios no grid mantendo início e fim livres.
   */
  function generateRandomObstacles(rows, cols, start, end, density = 0.28) {
    const walls = Array.from({ length: rows }, () => Array(cols).fill(false));
    const weights = Array.from({ length: rows }, () => Array(cols).fill(1));

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (isEndpoint(r, c, start, end)) continue;
        // Evita bloquear imediatamente os 4 vizinhos de início/fim em excesso.
        const nearStart = Math.abs(r - start.row) + Math.abs(c - start.col) <= 1;
        const nearEnd = Math.abs(r - end.row) + Math.abs(c - end.col) <= 1;
        if ((nearStart || nearEnd) && Math.random() < 0.75) continue;

        if (Math.random() < density) {
          walls[r][c] = true;
        }
      }
    }

    return { walls, weights };
  }

  /**
   * Gera regiões de terreno pesado (custo configurable, padrão 5) mantendo paredes existentes.
   */
  function generateWeightedTerrain(rows, cols, start, end, existingWalls, weightValue = 5) {
    const walls = existingWalls
      ? existingWalls.map((row) => row.slice())
      : Array.from({ length: rows }, () => Array(cols).fill(false));
    const weights = Array.from({ length: rows }, () => Array(cols).fill(1));

    const centersCount = Math.max(4, Math.floor((rows * cols) / 90));
    const centers = [];
    for (let i = 0; i < centersCount; i += 1) {
      centers.push({
        row: Math.floor(Math.random() * rows),
        col: Math.floor(Math.random() * cols),
        radius: 2 + Math.random() * 3.2
      });
    }

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (walls[r][c] || isEndpoint(r, c, start, end)) continue;
        for (const center of centers) {
          const dist = Math.hypot(r - center.row, c - center.col);
          if (dist <= center.radius && Math.random() < 0.85) {
            weights[r][c] = weightValue;
            break;
          }
        }
      }
    }

    return { walls, weights };
  }

  namespace.Maze = {
    generateRecursiveBacktracking,
    generateRandomObstacles,
    generateWeightedTerrain
  };
})(window);
