/**
 * AlgoritmoViz — Algoritmos e renderização Canvas 2D para Pathfinding.
 * Implementa: A* (Manhattan + MinHeap), Dijkstra, BFS e DFS.
 */
(function (global) {
  'use strict';

  const namespace = (global.AlgoritmoViz = global.AlgoritmoViz || {});

  const DEFAULT_WEIGHT = 5;
  const DIRECTIONS = [
    [-1, 0], // cima
    [0, 1],  // direita
    [1, 0],  // baixo
    [0, -1]  // esquerda
  ];

  /**
   * Fila de prioridade mínima (MinHeap) para A* e Dijkstra.
   */
  class MinHeap {
    constructor(compareFn) {
      this.items = [];
      this.compare = compareFn || ((a, b) => a.priority - b.priority);
    }

    get size() {
      return this.items.length;
    }

    isEmpty() {
      return this.items.length === 0;
    }

    push(value) {
      this.items.push(value);
      this.bubbleUp(this.items.length - 1);
    }

    pop() {
      if (this.items.length === 0) return undefined;
      const top = this.items[0];
      const last = this.items.pop();
      if (this.items.length > 0) {
        this.items[0] = last;
        this.sinkDown(0);
      }
      return top;
    }

    bubbleUp(index) {
      let current = index;
      while (current > 0) {
        const parent = Math.floor((current - 1) / 2);
        if (this.compare(this.items[current], this.items[parent]) >= 0) break;
        const temp = this.items[current];
        this.items[current] = this.items[parent];
        this.items[parent] = temp;
        current = parent;
      }
    }

    sinkDown(index) {
      let current = index;
      const length = this.items.length;
      while (true) {
        const left = 2 * current + 1;
        const right = 2 * current + 2;
        let smallest = current;

        if (left < length && this.compare(this.items[left], this.items[smallest]) < 0) {
          smallest = left;
        }
        if (right < length && this.compare(this.items[right], this.items[smallest]) < 0) {
          smallest = right;
        }
        if (smallest === current) break;

        const temp = this.items[current];
        this.items[current] = this.items[smallest];
        this.items[smallest] = temp;
        current = smallest;
      }
    }
  }

  /**
   * Metadados e pseudocódigo de cada algoritmo de Pathfinding.
   */
  const ALGORITHMS = {
    astar: {
      id: 'astar',
      name: 'A* (A-Estrela)',
      badge: 'Ótimo + Heurística',
      description:
        'Combina o custo real percorrido g(n) com a heurística de Manhattan h(n) até o destino, usando uma MinHeap para explorar primeiro os caminhos mais promissores.',
      timeAvg: 'O(E log V)',
      timeWorst: 'O(E log V)',
      space: 'O(V)',
      extraLabel: 'Suporta Pesos',
      extraValue: 'Sim (Ótimo)',
      pseudocode: [
        'funcao AEstrela(inicio, fim):',
        '  aberta ← MinHeap com {inicio, f: h(inicio)}',
        '  g[inicio] ← 0',
        '  enquanto aberta não vazia:',
        '    atual ← aberta.extrairMinimo()',
        '    se atual == fim: retornar reconstruir(atual)',
        '    marcar atual como visitado',
        '    para cada vizinho livre de atual:',
        '      novoG ← g[atual] + peso(vizinho)',
        '      se novoG < g[vizinho]:',
        '        g[vizinho] ← novoG; pai[vizinho] ← atual',
        '        aberta.inserir(vizinho, novoG + h(vizinho))',
        '  retornar "Sem caminho"'
      ]
    },
    dijkstra: {
      id: 'dijkstra',
      name: 'Dijkstra',
      badge: 'Custo Mínimo',
      description:
        'Expande sempre o vértice com menor custo acumulado a partir da origem. Garante o caminho de custo mínimo em grafos com pesos positivos.',
      timeAvg: 'O(E log V)',
      timeWorst: 'O(E log V)',
      space: 'O(V)',
      extraLabel: 'Suporta Pesos',
      extraValue: 'Sim (Ótimo)',
      pseudocode: [
        'funcao Dijkstra(inicio, fim):',
        '  fila ← MinHeap com {inicio, dist: 0}',
        '  dist[inicio] ← 0',
        '  enquanto fila não vazia:',
        '    atual ← fila.extrairMinimo()',
        '    se atual == fim: retornar reconstruir(atual)',
        '    marcar atual como visitado',
        '    para cada vizinho livre de atual:',
        '      novaDist ← dist[atual] + peso(vizinho)',
        '      se novaDist < dist[vizinho]:',
        '        dist[vizinho] ← novaDist; pai[vizinho] ← atual',
        '        fila.inserir(vizinho, novaDist)',
        '  retornar "Sem caminho"'
      ]
    },
    bfs: {
      id: 'bfs',
      name: 'BFS (Busca em Largura)',
      badge: 'Menos Passos',
      description:
        'Explora o grafo em camadas usando uma fila FIFO. Garante o caminho com menor número de células quando não há pesos (ignora custos de terreno).',
      timeAvg: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
      extraLabel: 'Suporta Pesos',
      extraValue: 'Não (Ignora)',
      pseudocode: [
        'funcao BFS(inicio, fim):',
        '  fila ← [inicio]',
        '  marcar inicio como visitado',
        '  enquanto fila não vazia:',
        '    atual ← fila.removerPrimeiro()',
        '    se atual == fim: retornar reconstruir(atual)',
        '    para cada vizinho livre de atual:',
        '      se vizinho não visitado:',
        '        marcar vizinho como visitado',
        '        pai[vizinho] ← atual',
        '        fila.inserir(vizinho)',
        '  retornar "Sem caminho"'
      ]
    },
    dfs: {
      id: 'dfs',
      name: 'DFS (Busca em Profundidade)',
      badge: 'Não Ótimo',
      description:
        'Avança o mais fundo possível por um ramo antes de retroceder (pilha LIFO). Ótimo para exploração de labirintos, mas não garante o menor caminho.',
      timeAvg: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
      extraLabel: 'Suporta Pesos',
      extraValue: 'Não (Ignora)',
      pseudocode: [
        'funcao DFS(inicio, fim):',
        '  pilha ← [inicio]',
        '  enquanto pilha não vazia:',
        '    atual ← pilha.removerTopo()',
        '    se atual já visitado: continuar',
        '    marcar atual como visitado',
        '    se atual == fim: retornar reconstruir(atual)',
        '    para cada vizinho livre de atual:',
        '      se vizinho não visitado:',
        '        pai[vizinho] ← atual',
        '        pilha.empilhar(vizinho)',
        '  retornar "Sem caminho"'
      ]
    }
  };

  function cellKey(row, col) {
    return `${row},${col}`;
  }

  function manhattan(r1, c1, r2, c2) {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2);
  }

  function reconstructPath(parentMap, start, end, weights) {
    const path = [];
    let current = { row: end.row, col: end.col };
    let totalCost = 0;

    while (current) {
      path.push(current);
      if (current.row === start.row && current.col === start.col) break;
      totalCost += weights[current.row][current.col];
      current = parentMap.get(cellKey(current.row, current.col));
    }

    path.reverse();
    if (path.length === 0 || path[0].row !== start.row || path[0].col !== start.col) {
      return { path: [], cost: 0 };
    }
    return { path, cost: totalCost };
  }

  function appendPathSteps(steps, path, lineIndex) {
    for (let i = 0; i < path.length; i += 1) {
      steps.push({
        type: 'path',
        row: path[i].row,
        col: path[i].col,
        line: lineIndex
      });
    }
  }

  /**
   * Algoritmo A* com heurística de Manhattan e fila de prioridade MinHeap.
   */
  function runAStar(rows, cols, walls, weights, start, end) {
    const t0 = performance.now();
    const steps = [];
    const gScore = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
    const closed = Array.from({ length: rows }, () => Array(cols).fill(false));
    const parent = new Map();

    const heap = new MinHeap((a, b) => {
      if (a.f !== b.f) return a.f - b.f;
      return a.h - b.h;
    });

    const hStart = manhattan(start.row, start.col, end.row, end.col);
    gScore[start.row][start.col] = 0;
    heap.push({ row: start.row, col: start.col, g: 0, h: hStart, f: hStart });
    steps.push({ type: 'frontier', row: start.row, col: start.col, line: 1 });

    let visitedCount = 0;
    let found = false;

    while (!heap.isEmpty()) {
      const current = heap.pop();
      const { row, col } = current;
      if (closed[row][col]) continue;

      closed[row][col] = true;
      visitedCount += 1;
      steps.push({ type: 'visit', row, col, line: 6 });

      if (row === end.row && col === end.col) {
        found = true;
        break;
      }

      for (const [dr, dc] of DIRECTIONS) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (walls[nr][nc] || closed[nr][nc]) continue;

        const tentativeG = gScore[row][col] + weights[nr][nc];
        if (tentativeG < gScore[nr][nc]) {
          gScore[nr][nc] = tentativeG;
          parent.set(cellKey(nr, nc), { row, col });
          const h = manhattan(nr, nc, end.row, end.col);
          heap.push({ row: nr, col: nc, g: tentativeG, h, f: tentativeG + h });
          steps.push({ type: 'frontier', row: nr, col: nc, line: 11 });
        }
      }
    }

    const elapsedMs = performance.now() - t0;
    if (found) {
      const { path, cost } = reconstructPath(parent, start, end, weights);
      appendPathSteps(steps, path, 5);
      steps.push({ type: 'done', found: true, pathLength: Math.max(0, path.length - 1), pathCost: cost, line: 5 });
      return { steps, path, visitedCount, pathLength: Math.max(0, path.length - 1), pathCost: cost, found: true, elapsedMs };
    }

    steps.push({ type: 'done', found: false, pathLength: 0, pathCost: 0, line: 12 });
    return { steps, path: [], visitedCount, pathLength: 0, pathCost: 0, found: false, elapsedMs };
  }

  /**
   * Algoritmo de Dijkstra suportando células com peso positivo.
   */
  function runDijkstra(rows, cols, walls, weights, start, end) {
    const t0 = performance.now();
    const steps = [];
    const dist = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
    const settled = Array.from({ length: rows }, () => Array(cols).fill(false));
    const parent = new Map();

    const heap = new MinHeap((a, b) => a.dist - b.dist);
    dist[start.row][start.col] = 0;
    heap.push({ row: start.row, col: start.col, dist: 0 });
    steps.push({ type: 'frontier', row: start.row, col: start.col, line: 1 });

    let visitedCount = 0;
    let found = false;

    while (!heap.isEmpty()) {
      const current = heap.pop();
      const { row, col } = current;
      if (settled[row][col]) continue;

      settled[row][col] = true;
      visitedCount += 1;
      steps.push({ type: 'visit', row, col, line: 6 });

      if (row === end.row && col === end.col) {
        found = true;
        break;
      }

      for (const [dr, dc] of DIRECTIONS) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (walls[nr][nc] || settled[nr][nc]) continue;

        const newDist = dist[row][col] + weights[nr][nc];
        if (newDist < dist[nr][nc]) {
          dist[nr][nc] = newDist;
          parent.set(cellKey(nr, nc), { row, col });
          heap.push({ row: nr, col: nc, dist: newDist });
          steps.push({ type: 'frontier', row: nr, col: nc, line: 11 });
        }
      }
    }

    const elapsedMs = performance.now() - t0;
    if (found) {
      const { path, cost } = reconstructPath(parent, start, end, weights);
      appendPathSteps(steps, path, 5);
      steps.push({ type: 'done', found: true, pathLength: Math.max(0, path.length - 1), pathCost: cost, line: 5 });
      return { steps, path, visitedCount, pathLength: Math.max(0, path.length - 1), pathCost: cost, found: true, elapsedMs };
    }

    steps.push({ type: 'done', found: false, pathLength: 0, pathCost: 0, line: 12 });
    return { steps, path: [], visitedCount, pathLength: 0, pathCost: 0, found: false, elapsedMs };
  }

  /**
   * Busca em Largura (BFS) — garante menor número de passos em grafo não ponderado.
   */
  function runBFS(rows, cols, walls, weights, start, end) {
    const t0 = performance.now();
    const steps = [];
    const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
    const parent = new Map();
    const queue = [{ row: start.row, col: start.col }];
    let head = 0;

    seen[start.row][start.col] = true;
    steps.push({ type: 'frontier', row: start.row, col: start.col, line: 2 });

    let visitedCount = 0;
    let found = false;

    while (head < queue.length) {
      const { row, col } = queue[head];
      head += 1;
      visitedCount += 1;
      steps.push({ type: 'visit', row, col, line: 4 });

      if (row === end.row && col === end.col) {
        found = true;
        break;
      }

      for (const [dr, dc] of DIRECTIONS) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (walls[nr][nc] || seen[nr][nc]) continue;

        seen[nr][nc] = true;
        parent.set(cellKey(nr, nc), { row, col });
        queue.push({ row: nr, col: nc });
        steps.push({ type: 'frontier', row: nr, col: nc, line: 10 });
      }
    }

    const elapsedMs = performance.now() - t0;
    if (found) {
      const { path, cost } = reconstructPath(parent, start, end, weights);
      appendPathSteps(steps, path, 5);
      steps.push({ type: 'done', found: true, pathLength: Math.max(0, path.length - 1), pathCost: cost, line: 5 });
      return { steps, path, visitedCount, pathLength: Math.max(0, path.length - 1), pathCost: cost, found: true, elapsedMs };
    }

    steps.push({ type: 'done', found: false, pathLength: 0, pathCost: 0, line: 11 });
    return { steps, path: [], visitedCount, pathLength: 0, pathCost: 0, found: false, elapsedMs };
  }

  /**
   * Busca em Profundidade (DFS) iterativa.
   */
  function runDFS(rows, cols, walls, weights, start, end) {
    const t0 = performance.now();
    const steps = [];
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    const parent = new Map();
    const stack = [{ row: start.row, col: start.col }];

    let visitedCount = 0;
    let found = false;

    while (stack.length > 0) {
      const { row, col } = stack.pop();
      if (visited[row][col]) continue;

      visited[row][col] = true;
      visitedCount += 1;
      steps.push({ type: 'visit', row, col, line: 5 });

      if (row === end.row && col === end.col) {
        found = true;
        break;
      }

      // Ordem reversa para priorizar visualmente cima -> direita -> baixo -> esquerda ao desempilhar.
      for (let i = DIRECTIONS.length - 1; i >= 0; i -= 1) {
        const [dr, dc] = DIRECTIONS[i];
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (walls[nr][nc] || visited[nr][nc]) continue;

        if (!parent.has(cellKey(nr, nc))) {
          parent.set(cellKey(nr, nc), { row, col });
        }
        stack.push({ row: nr, col: nc });
        steps.push({ type: 'frontier', row: nr, col: nc, line: 10 });
      }
    }

    const elapsedMs = performance.now() - t0;
    if (found) {
      const { path, cost } = reconstructPath(parent, start, end, weights);
      appendPathSteps(steps, path, 6);
      steps.push({ type: 'done', found: true, pathLength: Math.max(0, path.length - 1), pathCost: cost, line: 6 });
      return { steps, path, visitedCount, pathLength: Math.max(0, path.length - 1), pathCost: cost, found: true, elapsedMs };
    }

    steps.push({ type: 'done', found: false, pathLength: 0, pathCost: 0, line: 11 });
    return { steps, path: [], visitedCount, pathLength: 0, pathCost: 0, found: false, elapsedMs };
  }

  function runAlgorithm(id, rows, cols, walls, weights, start, end) {
    switch (id) {
      case 'astar':
        return runAStar(rows, cols, walls, weights, start, end);
      case 'dijkstra':
        return runDijkstra(rows, cols, walls, weights, start, end);
      case 'bfs':
        return runBFS(rows, cols, walls, weights, start, end);
      case 'dfs':
        return runDFS(rows, cols, walls, weights, start, end);
      default:
        return runAStar(rows, cols, walls, weights, start, end);
    }
  }

  /**
   * Paleta de renderização dependente do tema ativo (dark / light).
   */
  function getPalette(theme) {
    if (theme === 'light') {
      return {
        bg: '#f1f5f9',
        gridLine: '#dce5f0',
        empty: '#ffffff',
        wall: '#1e293b',
        weight: '#fef3c7',
        weightBorder: '#f59e0b',
        weightText: '#92400e',
        frontier: '#93c5fd',
        visited: '#38bdf8',
        visitedAlt: '#6366f1',
        path: '#f59e0b',
        pathGlow: 'rgba(245, 158, 11, 0.35)',
        start: '#10b981',
        end: '#ef4444',
        icon: '#ffffff'
      };
    }

    return {
      bg: '#090f1d',
      gridLine: '#17223a',
      empty: '#0e1628',
      wall: '#334155',
      weight: '#3b2f16',
      weightBorder: '#d97706',
      weightText: '#fbbf24',
      frontier: '#1d4ed8',
      visited: '#0891b2',
      visitedAlt: '#4338ca',
      path: '#fbbf24',
      pathGlow: 'rgba(251, 191, 36, 0.42)',
      start: '#10b981',
      end: '#f43f5e',
      icon: '#ffffff'
    };
  }

  function getLegend(theme) {
    const p = getPalette(theme);
    return [
      { label: 'Início', color: p.start },
      { label: 'Destino', color: p.end },
      { label: 'Parede', color: p.wall },
      { label: 'Peso (5×)', color: p.weightBorder },
      { label: 'Fronteira', color: p.frontier },
      { label: 'Visitado', color: p.visited },
      { label: 'Menor Caminho', color: p.path }
    ];
  }

  /**
   * Controlador de grid interativo e renderização HiDPI em Canvas 2D.
   */
  class PathfindingBoard {
    constructor(canvas, container, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.container = container;
      this.callbacks = callbacks || {};

      this.rows = 21;
      this.cols = 39;
      this.theme = 'dark';
      this.activeTool = 'wall';
      this.isDrawing = false;
      this.dragTarget = null; // 'start' | 'end' | null
      this.lastPaintedCell = null;
      this.locked = false;

      this.start = { row: 10, col: 6 };
      this.end = { row: 10, col: 32 };

      this.walls = [];
      this.weights = [];
      this.cellState = []; // 0: empty, 1: frontier, 2: visited, 3: path
      this.pathSequence = [];

      this.visitedCount = 0;
      this.pathLength = 0;
      this.pathCost = 0;

      // Dimensões calculadas
      this.width = 0;
      this.height = 0;
      this.cellSize = 20;
      this.offsetX = 0;
      this.offsetY = 0;

      this.initGrid();
      this.seedStarterPattern();
      this.bindEvents();
      this.resize();
    }

    initGrid() {
      this.walls = Array.from({ length: this.rows }, () => Array(this.cols).fill(false));
      this.weights = Array.from({ length: this.rows }, () => Array(this.cols).fill(1));
      this.cellState = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
      this.pathSequence = [];
      this.visitedCount = 0;
      this.pathLength = 0;
      this.pathCost = 0;
    }

    /**
     * Cria um obstáculo inicial elegante para demonstrar os algoritmos imediatamente.
     */
    seedStarterPattern() {
      const midCol = Math.floor(this.cols / 2);
      for (let r = 3; r < this.rows - 3; r += 1) {
        if (r === 10) continue;
        this.walls[r][midCol] = true;
      }
      // Pequena faixa de peso próximo à passagem superior
      for (let r = 7; r <= 12; r += 1) {
        for (let c = midCol - 5; c <= midCol - 2; c += 1) {
          if (!(r === this.start.row && c === this.start.col)) {
            this.weights[r][c] = DEFAULT_WEIGHT;
          }
        }
      }
    }

    setTheme(theme) {
      this.theme = theme;
      this.render();
    }

    setTool(tool) {
      this.activeTool = tool;
    }

    setLocked(locked) {
      this.locked = locked;
    }

    clearOverlay() {
      for (let r = 0; r < this.rows; r += 1) {
        for (let c = 0; c < this.cols; c += 1) {
          this.cellState[r][c] = 0;
        }
      }
      this.pathSequence = [];
      this.visitedCount = 0;
      this.pathLength = 0;
      this.pathCost = 0;
      this.render();
    }

    clearAll() {
      this.initGrid();
      this.render();
    }

    applyMaze() {
      const result = namespace.Maze.generateRecursiveBacktracking(this.rows, this.cols, this.start, this.end);
      this.walls = result.walls;
      this.weights = result.weights;
      this.clearOverlay();
    }

    applyRandomObstacles() {
      const result = namespace.Maze.generateRandomObstacles(this.rows, this.cols, this.start, this.end, 0.28);
      this.walls = result.walls;
      this.weights = result.weights;
      this.clearOverlay();
    }

    applyWeightedTerrain() {
      const result = namespace.Maze.generateWeightedTerrain(
        this.rows,
        this.cols,
        this.start,
        this.end,
        this.walls,
        DEFAULT_WEIGHT
      );
      this.walls = result.walls;
      this.weights = result.weights;
      this.clearOverlay();
    }

    compute(algorithmId) {
      this.clearOverlay();
      return runAlgorithm(algorithmId, this.rows, this.cols, this.walls, this.weights, this.start, this.end);
    }

    applyStep(step) {
      if (!step) return;
      if (step.type === 'frontier') {
        if (this.cellState[step.row][step.col] === 0) {
          this.cellState[step.row][step.col] = 1;
        }
      } else if (step.type === 'visit') {
        if (this.cellState[step.row][step.col] !== 2 && this.cellState[step.row][step.col] !== 3) {
          this.cellState[step.row][step.col] = 2;
          this.visitedCount += 1;
        }
      } else if (step.type === 'path') {
        this.cellState[step.row][step.col] = 3;
        this.pathSequence.push({ row: step.row, col: step.col });
      } else if (step.type === 'done') {
        this.pathLength = step.pathLength || 0;
        this.pathCost = step.pathCost || 0;
      }
    }

    resize() {
      const rect = this.container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.floor(rect.width);
      this.height = Math.floor(rect.height);

      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cellW = this.width / this.cols;
      const cellH = this.height / this.rows;
      this.cellSize = Math.floor(Math.min(cellW, cellH));
      if (this.cellSize < 8) this.cellSize = Math.min(cellW, cellH);

      this.offsetX = Math.floor((this.width - this.cellSize * this.cols) / 2);
      this.offsetY = Math.floor((this.height - this.cellSize * this.rows) / 2);

      this.render();
    }

    pointerToCell(event) {
      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left - this.offsetX;
      const y = event.clientY - rect.top - this.offsetY;
      const col = Math.floor(x / this.cellSize);
      const row = Math.floor(y / this.cellSize);
      if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
      return { row, col };
    }

    paintCell(row, col) {
      const isStart = row === this.start.row && col === this.start.col;
      const isEnd = row === this.end.row && col === this.end.col;

      if (this.dragTarget === 'start' || this.activeTool === 'start') {
        if (!isEnd) {
          this.walls[row][col] = false;
          this.weights[row][col] = 1;
          this.start = { row, col };
        }
        return true;
      }

      if (this.dragTarget === 'end' || this.activeTool === 'end') {
        if (!isStart) {
          this.walls[row][col] = false;
          this.weights[row][col] = 1;
          this.end = { row, col };
        }
        return true;
      }

      if (isStart || isEnd) return false;

      if (this.activeTool === 'wall') {
        this.walls[row][col] = true;
        this.weights[row][col] = 1;
      } else if (this.activeTool === 'weight') {
        this.walls[row][col] = false;
        this.weights[row][col] = DEFAULT_WEIGHT;
      } else if (this.activeTool === 'erase') {
        this.walls[row][col] = false;
        this.weights[row][col] = 1;
      }
      return true;
    }

    bindEvents() {
      this.canvas.addEventListener('pointerdown', (event) => {
        if (this.locked) return;
        const cell = this.pointerToCell(event);
        if (!cell) return;

        this.canvas.setPointerCapture(event.pointerId);
        this.isDrawing = true;
        this.lastPaintedCell = cellKey(cell.row, cell.col);

        if (cell.row === this.start.row && cell.col === this.start.col) {
          this.dragTarget = 'start';
        } else if (cell.row === this.end.row && cell.col === this.end.col) {
          this.dragTarget = 'end';
        } else {
          this.dragTarget = null;
        }

        if (this.callbacks.onBoardEdit) {
          this.callbacks.onBoardEdit();
        }
        this.paintCell(cell.row, cell.col);
        this.render();
      });

      this.canvas.addEventListener('pointermove', (event) => {
        if (!this.isDrawing || this.locked) return;
        const cell = this.pointerToCell(event);
        if (!cell) return;
        const key = cellKey(cell.row, cell.col);
        if (key === this.lastPaintedCell) return;
        this.lastPaintedCell = key;

        if (this.paintCell(cell.row, cell.col)) {
          this.render();
        }
      });

      const stopDrawing = () => {
        this.isDrawing = false;
        this.dragTarget = null;
        this.lastPaintedCell = null;
      };

      this.canvas.addEventListener('pointerup', stopDrawing);
      this.canvas.addEventListener('pointercancel', stopDrawing);
      this.canvas.addEventListener('pointerleave', stopDrawing);
    }

    drawStartIcon(ctx, x, y, size, color) {
      const pad = size * 0.24;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x + pad, y + pad * 0.9);
      ctx.lineTo(x + size - pad * 0.85, y + size / 2);
      ctx.lineTo(x + pad, y + size - pad * 0.9);
      ctx.closePath();
      ctx.fill();
    }

    drawEndIcon(ctx, x, y, size, color) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, size * 0.1);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }

    render() {
      if (this.width <= 0 || this.height <= 0) return;

      const ctx = this.ctx;
      const palette = getPalette(this.theme);
      const size = this.cellSize;
      const gap = size >= 14 ? 1 : 0.5;

      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, this.width, this.height);

      for (let r = 0; r < this.rows; r += 1) {
        for (let c = 0; c < this.cols; c += 1) {
          const x = this.offsetX + c * size;
          const y = this.offsetY + r * size;
          const state = this.cellState[r][c];
          const isStart = r === this.start.row && c === this.start.col;
          const isEnd = r === this.end.row && c === this.end.col;

          let fill = palette.empty;
          if (this.walls[r][c]) {
            fill = palette.wall;
          } else if (isStart) {
            fill = palette.start;
          } else if (isEnd) {
            fill = palette.end;
          } else if (state === 3) {
            fill = palette.path;
          } else if (state === 2) {
            fill = this.weights[r][c] > 1 ? palette.visitedAlt : palette.visited;
          } else if (state === 1) {
            fill = palette.frontier;
          } else if (this.weights[r][c] > 1) {
            fill = palette.weight;
          }

          ctx.fillStyle = fill;
          ctx.fillRect(x + gap * 0.5, y + gap * 0.5, size - gap, size - gap);

          // Borda sutil para células com peso não visitadas
          if (!this.walls[r][c] && !isStart && !isEnd && this.weights[r][c] > 1 && state !== 3) {
            ctx.strokeStyle = palette.weightBorder;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + gap + 0.5, y + gap + 0.5, size - gap * 2 - 1, size - gap * 2 - 1);

            if (size >= 16) {
              ctx.fillStyle = state === 0 ? palette.weightText : '#ffffff';
              ctx.font = `700 ${Math.floor(size * 0.45)}px ui-monospace, monospace`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(this.weights[r][c]), x + size / 2, y + size / 2 + 0.5);
            }
          }

          if (isStart) {
            this.drawStartIcon(ctx, x, y, size, palette.icon);
          } else if (isEnd) {
            this.drawEndIcon(ctx, x, y, size, palette.icon);
          }
        }
      }

      // Traço suave destacando o caminho reconstruído
      if (this.pathSequence.length > 1) {
        ctx.save();
        ctx.strokeStyle = palette.pathGlow;
        ctx.lineWidth = Math.max(4, size * 0.42);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < this.pathSequence.length; i += 1) {
          const p = this.pathSequence[i];
          const px = this.offsetX + p.col * size + size / 2;
          const py = this.offsetY + p.row * size + size / 2;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = this.theme === 'dark' ? 0.65 : 0.85;
        ctx.lineWidth = Math.max(1.8, size * 0.14);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  namespace.Pathfinding = {
    MinHeap,
    ALGORITHMS,
    getLegend,
    runAlgorithm,
    PathfindingBoard
  };
})(window);
