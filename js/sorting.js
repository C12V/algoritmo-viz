/**
 * AlgoritmoViz — Algoritmos e renderização Canvas 2D para Ordenação.
 * Implementa: QuickSort, MergeSort, HeapSort e InsertionSort.
 */
(function (global) {
  'use strict';

  const namespace = (global.AlgoritmoViz = global.AlgoritmoViz || {});

  /**
   * Metadados e pseudocódigo de cada algoritmo de ordenação.
   */
  const ALGORITHMS = {
    quicksort: {
      id: 'quicksort',
      name: 'QuickSort',
      badge: 'Divisão & Conquista',
      description:
        'Escolhe um pivô e particiona o array colocando menores à esquerda e maiores à direita, ordenando recursivamente as duas metades.',
      timeAvg: 'O(n log n)',
      timeWorst: 'O(n²)',
      space: 'O(log n)',
      extraLabel: 'Estável',
      extraValue: 'Não',
      pseudocode: [
        'funcao QuickSort(A, inicio, fim):',
        '  se inicio < fim:',
        '    p ← Particionar(A, inicio, fim)',
        '    QuickSort(A, inicio, p - 1)',
        '    QuickSort(A, p + 1, fim)',
        'funcao Particionar(A, inicio, fim):',
        '  pivo ← A[fim]; i ← inicio - 1',
        '  para j de inicio até fim - 1:',
        '    se A[j] <= pivo:',
        '      i ← i + 1; trocar A[i], A[j]',
        '  trocar A[i + 1], A[fim]',
        '  retornar i + 1'
      ]
    },
    mergesort: {
      id: 'mergesort',
      name: 'MergeSort',
      badge: 'Estável O(n log n)',
      description:
        'Divide o array continuamente ao meio até subvetores unitários e depois intercala (merge) as metades já ordenadas de forma estável.',
      timeAvg: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(n)',
      extraLabel: 'Estável',
      extraValue: 'Sim',
      pseudocode: [
        'funcao MergeSort(A, esq, dir):',
        '  se esq >= dir: retornar',
        '  meio ← floor((esq + dir) / 2)',
        '  MergeSort(A, esq, meio)',
        '  MergeSort(A, meio + 1, dir)',
        '  Intercalar(A, esq, meio, dir)',
        'funcao Intercalar(A, esq, meio, dir):',
        '  copiar metades L e R; i ← 0; j ← 0; k ← esq',
        '  enquanto i < |L| e j < |R|:',
        '    se L[i] <= R[j]: A[k++] ← L[i++]',
        '    senao: A[k++] ← R[j++]',
        '  copiar elementos restantes de L e R'
      ]
    },
    heapsort: {
      id: 'heapsort',
      name: 'HeapSort',
      badge: 'In-Place O(n log n)',
      description:
        'Constrói um Max-Heap no próprio array e extrai repetidamente o maior elemento (raiz) para o final, mantendo complexidade O(n log n) no pior caso.',
      timeAvg: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(1)',
      extraLabel: 'Estável',
      extraValue: 'Não',
      pseudocode: [
        'funcao HeapSort(A, n):',
        '  para i de floor(n/2) - 1 até 0:',
        '    Heapify(A, n, i)',
        '  para i de n - 1 até 1:',
        '    trocar A[0], A[i]',
        '    Heapify(A, i, 0)',
        'funcao Heapify(A, tam, raiz):',
        '  maior ← raiz; esq ← 2*raiz+1; dir ← 2*raiz+2',
        '  se esq < tam e A[esq] > A[maior]: maior ← esq',
        '  se dir < tam e A[dir] > A[maior]: maior ← dir',
        '  se maior != raiz:',
        '    trocar A[raiz], A[maior]; Heapify(A, tam, maior)'
      ]
    },
    insertionsort: {
      id: 'insertionsort',
      name: 'InsertionSort',
      badge: 'Adaptativo',
      description:
        'Constrói a porção ordenada um elemento por vez, deslocando valores maiores para a direita até encontrar a posição exata da chave. Excelente para arrays quase ordenados.',
      timeAvg: 'O(n²)',
      timeWorst: 'O(n²)',
      space: 'O(1)',
      extraLabel: 'Estável',
      extraValue: 'Sim',
      pseudocode: [
        'funcao InsertionSort(A, n):',
        '  para i de 1 até n - 1:',
        '    chave ← A[i]',
        '    j ← i - 1',
        '    enquanto j >= 0 e A[j] > chave:',
        '      A[j + 1] ← A[j]',
        '      j ← j - 1',
        '    A[j + 1] ← chave',
        '  retornar A (ordenado)'
      ]
    }
  };

  function generateArray(size, pattern = 'random') {
    const arr = [];
    if (pattern === 'reversed') {
      for (let i = 0; i < size; i += 1) {
        const value = Math.round(98 - (i / Math.max(1, size - 1)) * 88);
        arr.push(value);
      }
      return arr;
    }

    if (pattern === 'nearly-sorted') {
      for (let i = 0; i < size; i += 1) {
        const value = Math.round(10 + (i / Math.max(1, size - 1)) * 88);
        arr.push(value);
      }
      const swaps = Math.max(2, Math.floor(size * 0.12));
      for (let s = 0; s < swaps; s += 1) {
        const a = Math.floor(Math.random() * size);
        const offset = Math.floor(Math.random() * 5) - 2;
        const b = Math.min(size - 1, Math.max(0, a + offset));
        const temp = arr[a];
        arr[a] = arr[b];
        arr[b] = temp;
      }
      return arr;
    }

    for (let i = 0; i < size; i += 1) {
      arr.push(8 + Math.floor(Math.random() * 91));
    }
    return arr;
  }

  /**
   * QuickSort (particionamento Lomuto) registrando cada passo visual.
   */
  function runQuickSort(source) {
    const t0 = performance.now();
    const arr = source.slice();
    const steps = [];
    const sorted = [];
    let comparisons = 0;
    let swaps = 0;

    function swap(i, j, line, pivotIdx, range) {
      if (i === j) return;
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
      swaps += 1;
      steps.push({
        type: 'swap',
        indices: [i, j],
        values: [arr[i], arr[j]],
        pivot: pivotIdx,
        range,
        line,
        comparisons,
        swaps
      });
    }

    function partition(low, high) {
      const pivotValue = arr[high];
      const range = [low, high];
      steps.push({ type: 'pivot', pivot: high, range, line: 6, comparisons, swaps });
      let i = low - 1;

      for (let j = low; j < high; j += 1) {
        comparisons += 1;
        steps.push({
          type: 'compare',
          indices: [j, high],
          pivot: high,
          range,
          line: 8,
          comparisons,
          swaps
        });

        if (arr[j] <= pivotValue) {
          i += 1;
          swap(i, j, 9, high, range);
        }
      }

      swap(i + 1, high, 10, i + 1, range);
      return i + 1;
    }

    function sort(low, high) {
      if (low < high) {
        const p = partition(low, high);
        sorted.push(p);
        steps.push({ type: 'markSorted', indices: [p], line: 2, comparisons, swaps });
        sort(low, p - 1);
        sort(p + 1, high);
      } else if (low === high && low >= 0 && low < arr.length) {
        sorted.push(low);
        steps.push({ type: 'markSorted', indices: [low], line: 1, comparisons, swaps });
      }
    }

    sort(0, arr.length - 1);
    const allIndices = arr.map((_, idx) => idx);
    steps.push({ type: 'done', indices: allIndices, line: 0, comparisons, swaps });

    return {
      steps,
      sortedArray: arr,
      comparisons,
      swaps,
      elapsedMs: performance.now() - t0
    };
  }

  /**
   * MergeSort top-down registrando comparações e escritas no array principal.
   */
  function runMergeSort(source) {
    const t0 = performance.now();
    const arr = source.slice();
    const steps = [];
    let comparisons = 0;
    let swaps = 0;

    function merge(left, mid, right) {
      const leftPart = arr.slice(left, mid + 1);
      const rightPart = arr.slice(mid + 1, right + 1);
      const range = [left, right];

      let i = 0;
      let j = 0;
      let k = left;

      steps.push({ type: 'range', range, line: 7, comparisons, swaps });

      while (i < leftPart.length && j < rightPart.length) {
        comparisons += 1;
        steps.push({
          type: 'compare',
          indices: [left + i, mid + 1 + j],
          range,
          line: 9,
          comparisons,
          swaps
        });

        if (leftPart[i] <= rightPart[j]) {
          arr[k] = leftPart[i];
          swaps += 1;
          steps.push({
            type: 'overwrite',
            indices: [k],
            values: [leftPart[i]],
            range,
            line: 9,
            comparisons,
            swaps
          });
          i += 1;
        } else {
          arr[k] = rightPart[j];
          swaps += 1;
          steps.push({
            type: 'overwrite',
            indices: [k],
            values: [rightPart[j]],
            range,
            line: 10,
            comparisons,
            swaps
          });
          j += 1;
        }
        k += 1;
      }

      while (i < leftPart.length) {
        arr[k] = leftPart[i];
        swaps += 1;
        steps.push({
          type: 'overwrite',
          indices: [k],
          values: [leftPart[i]],
          range,
          line: 11,
          comparisons,
          swaps
        });
        i += 1;
        k += 1;
      }

      while (j < rightPart.length) {
        arr[k] = rightPart[j];
        swaps += 1;
        steps.push({
          type: 'overwrite',
          indices: [k],
          values: [rightPart[j]],
          range,
          line: 11,
          comparisons,
          swaps
        });
        j += 1;
        k += 1;
      }
    }

    function sort(left, right) {
      if (left >= right) return;
      const mid = Math.floor((left + right) / 2);
      steps.push({ type: 'range', range: [left, right], line: 2, comparisons, swaps });
      sort(left, mid);
      sort(mid + 1, right);
      merge(left, mid, right);
    }

    sort(0, arr.length - 1);
    steps.push({ type: 'done', indices: arr.map((_, idx) => idx), line: 5, comparisons, swaps });

    return {
      steps,
      sortedArray: arr,
      comparisons,
      swaps,
      elapsedMs: performance.now() - t0
    };
  }

  /**
   * HeapSort (Max-Heap in-place).
   */
  function runHeapSort(source) {
    const t0 = performance.now();
    const arr = source.slice();
    const n = arr.length;
    const steps = [];
    let comparisons = 0;
    let swaps = 0;

    function swap(i, j, line, range) {
      if (i === j) return;
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
      swaps += 1;
      steps.push({
        type: 'swap',
        indices: [i, j],
        values: [arr[i], arr[j]],
        range,
        line,
        comparisons,
        swaps
      });
    }

    function heapify(heapSize, root) {
      let largest = root;
      const left = 2 * root + 1;
      const right = 2 * root + 2;
      const range = [0, heapSize - 1];

      if (left < heapSize) {
        comparisons += 1;
        steps.push({
          type: 'compare',
          indices: [left, largest],
          pivot: root,
          range,
          line: 8,
          comparisons,
          swaps
        });
        if (arr[left] > arr[largest]) {
          largest = left;
        }
      }

      if (right < heapSize) {
        comparisons += 1;
        steps.push({
          type: 'compare',
          indices: [right, largest],
          pivot: root,
          range,
          line: 9,
          comparisons,
          swaps
        });
        if (arr[right] > arr[largest]) {
          largest = right;
        }
      }

      if (largest !== root) {
        swap(root, largest, 11, range);
        heapify(heapSize, largest);
      }
    }

    for (let i = Math.floor(n / 2) - 1; i >= 0; i -= 1) {
      steps.push({ type: 'pivot', pivot: i, range: [0, n - 1], line: 2, comparisons, swaps });
      heapify(n, i);
    }

    for (let i = n - 1; i > 0; i -= 1) {
      swap(0, i, 4, [0, i]);
      steps.push({ type: 'markSorted', indices: [i], line: 4, comparisons, swaps });
      heapify(i, 0);
    }

    if (n > 0) {
      steps.push({ type: 'markSorted', indices: [0], line: 3, comparisons, swaps });
    }
    steps.push({ type: 'done', indices: arr.map((_, idx) => idx), line: 0, comparisons, swaps });

    return {
      steps,
      sortedArray: arr,
      comparisons,
      swaps,
      elapsedMs: performance.now() - t0
    };
  }

  /**
   * InsertionSort com destaque da chave e deslocamentos à direita.
   */
  function runInsertionSort(source) {
    const t0 = performance.now();
    const arr = source.slice();
    const n = arr.length;
    const steps = [];
    let comparisons = 0;
    let swaps = 0;

    if (n > 0) {
      steps.push({ type: 'markSorted', indices: [0], line: 1, comparisons, swaps });
    }

    for (let i = 1; i < n; i += 1) {
      const key = arr[i];
      let j = i - 1;
      steps.push({ type: 'pivot', pivot: i, range: [0, i], line: 2, comparisons, swaps });

      while (j >= 0) {
        comparisons += 1;
        steps.push({
          type: 'compare',
          indices: [j, j + 1],
          pivot: i,
          range: [0, i],
          line: 4,
          comparisons,
          swaps
        });

        if (arr[j] > key) {
          arr[j + 1] = arr[j];
          swaps += 1;
          steps.push({
            type: 'overwrite',
            indices: [j + 1],
            values: [arr[j]],
            range: [0, i],
            line: 5,
            comparisons,
            swaps
          });
          j -= 1;
        } else {
          break;
        }
      }

      arr[j + 1] = key;
      swaps += 1;
      steps.push({
        type: 'overwrite',
        indices: [j + 1],
        values: [key],
        range: [0, i],
        line: 7,
        comparisons,
        swaps
      });
      steps.push({ type: 'markSorted', indices: [i], line: 7, comparisons, swaps });
    }

    steps.push({ type: 'done', indices: arr.map((_, idx) => idx), line: 8, comparisons, swaps });

    return {
      steps,
      sortedArray: arr,
      comparisons,
      swaps,
      elapsedMs: performance.now() - t0
    };
  }

  function runAlgorithm(id, array) {
    switch (id) {
      case 'quicksort':
        return runQuickSort(array);
      case 'mergesort':
        return runMergeSort(array);
      case 'heapsort':
        return runHeapSort(array);
      case 'insertionsort':
        return runInsertionSort(array);
      default:
        return runQuickSort(array);
    }
  }

  function getPalette(theme) {
    if (theme === 'light') {
      return {
        bg: '#f8fafc',
        gridLine: '#e2e8f0',
        bar: '#3b82f6',
        barDim: '#cbd5e1',
        compare: '#f59e0b',
        swap: '#ef4444',
        pivot: '#8b5cf6',
        sorted: '#10b981',
        text: '#334155',
        rangeBg: 'rgba(59, 130, 246, 0.08)'
      };
    }

    return {
      bg: '#090f1d',
      gridLine: '#17223a',
      bar: '#38bdf8',
      barDim: '#243451',
      compare: '#fbbf24',
      swap: '#f43f5e',
      pivot: '#a78bfa',
      sorted: '#34d399',
      text: '#cbd5e1',
      rangeBg: 'rgba(56, 189, 248, 0.08)'
    };
  }

  function getLegend(theme) {
    const p = getPalette(theme);
    return [
      { label: 'Padrão', color: p.bar },
      { label: 'Comparando', color: p.compare },
      { label: 'Trocando / Escrevendo', color: p.swap },
      { label: 'Pivô / Chave', color: p.pivot },
      { label: 'Ordenado', color: p.sorted }
    ];
  }

  /**
   * Renderizador Canvas 2D HiDPI para algoritmos de ordenação.
   */
  class SortingVisualizer {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.container = container;
      this.theme = 'dark';

      this.size = 48;
      this.baseArray = generateArray(this.size, 'random');
      this.array = this.baseArray.slice();

      this.comparing = new Set();
      this.swapping = new Set();
      this.sortedSet = new Set();
      this.pivotIndex = -1;
      this.activeRange = null;

      this.comparisons = 0;
      this.swaps = 0;

      this.width = 0;
      this.height = 0;

      this.resize();
    }

    setTheme(theme) {
      this.theme = theme;
      this.render();
    }

    generate(size, pattern = 'random') {
      this.size = size;
      this.baseArray = generateArray(size, pattern);
      this.resetToBase();
    }

    resetToBase() {
      this.array = this.baseArray.slice();
      this.comparing.clear();
      this.swapping.clear();
      this.sortedSet.clear();
      this.pivotIndex = -1;
      this.activeRange = null;
      this.comparisons = 0;
      this.swaps = 0;
      this.render();
    }

    compute(algorithmId) {
      this.resetToBase();
      return runAlgorithm(algorithmId, this.baseArray);
    }

    applyStep(step) {
      if (!step) return;
      this.comparing.clear();
      this.swapping.clear();

      if (typeof step.comparisons === 'number') this.comparisons = step.comparisons;
      if (typeof step.swaps === 'number') this.swaps = step.swaps;
      if (Array.isArray(step.range)) this.activeRange = step.range;
      if (typeof step.pivot === 'number') this.pivotIndex = step.pivot;
      else if (step.type === 'done' || step.type === 'markSorted') this.pivotIndex = -1;

      if (step.type === 'compare') {
        for (const idx of step.indices) this.comparing.add(idx);
      } else if (step.type === 'swap') {
        const [i, j] = step.indices;
        this.array[i] = step.values[0];
        this.array[j] = step.values[1];
        this.swapping.add(i);
        this.swapping.add(j);
      } else if (step.type === 'overwrite') {
        const idx = step.indices[0];
        this.array[idx] = step.values[0];
        this.swapping.add(idx);
      } else if (step.type === 'markSorted') {
        for (const idx of step.indices) this.sortedSet.add(idx);
      } else if (step.type === 'done') {
        this.activeRange = null;
        this.pivotIndex = -1;
        for (const idx of step.indices) this.sortedSet.add(idx);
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

      this.render();
    }

    render() {
      if (this.width <= 0 || this.height <= 0) return;

      const ctx = this.ctx;
      const palette = getPalette(this.theme);
      const count = this.array.length;

      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, this.width, this.height);

      const padX = 18;
      const padTop = 26;
      const padBottom = 18;
      const innerW = Math.max(10, this.width - padX * 2);
      const innerH = Math.max(10, this.height - padTop - padBottom);

      // Linhas guia horizontais sutis
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g += 1) {
        const y = Math.round(padTop + (innerH * g) / 4) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(this.width - padX, y);
        ctx.stroke();
      }

      const slotW = innerW / count;
      const gap = count > 90 ? 0.5 : count > 50 ? 1.5 : 3;
      const barW = Math.max(1.5, slotW - gap);

      // Faixa sutil indicando o subvetor ativo
      if (this.activeRange) {
        const [startIdx, endIdx] = this.activeRange;
        const rx = padX + startIdx * slotW;
        const rw = (endIdx - startIdx + 1) * slotW;
        ctx.fillStyle = palette.rangeBg;
        ctx.fillRect(rx, padTop - 8, rw, innerH + 10);
      }

      const showLabels = count <= 32 && barW >= 14;
      const maxVal = 100;

      for (let i = 0; i < count; i += 1) {
        const value = this.array[i];
        const barH = Math.max(4, (value / maxVal) * innerH);
        const x = padX + i * slotW + gap / 2;
        const y = padTop + innerH - barH;

        let color = palette.bar;
        if (this.swapping.has(i)) {
          color = palette.swap;
        } else if (this.comparing.has(i)) {
          color = palette.compare;
        } else if (i === this.pivotIndex) {
          color = palette.pivot;
        } else if (this.sortedSet.has(i)) {
          color = palette.sorted;
        } else if (this.activeRange && (i < this.activeRange[0] || i > this.activeRange[1])) {
          color = palette.barDim;
        }

        const radius = Math.min(4, barW / 2);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, y + barH);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.lineTo(x + barW - radius, y);
        ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
        ctx.lineTo(x + barW, y + barH);
        ctx.closePath();
        ctx.fill();

        if (showLabels) {
          ctx.fillStyle = palette.text;
          ctx.font = '600 10px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(value), x + barW / 2, y - 3);
        }
      }
    }
  }

  namespace.Sorting = {
    ALGORITHMS,
    generateArray,
    getLegend,
    runAlgorithm,
    SortingVisualizer
  };
})(window);
