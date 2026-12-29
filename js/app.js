/**
 * AlgoritmoViz — Controlador principal da aplicação.
 * Coordena tema Dark/Light, navegação entre modos, loop de animação,
 * métricas ao vivo, pseudocódigo sincronizado e interações de UI.
 */
(function (global) {
  'use strict';

  const THEME_STORAGE_KEY = 'algoritmoviz_theme';

  document.addEventListener('DOMContentLoaded', () => {
    const { Pathfinding, Sorting } = global.AlgoritmoViz;

    // Referências de elementos do DOM
    const el = {
      root: document.documentElement,
      tabPathfinding: document.getElementById('tab-pathfinding'),
      tabSorting: document.getElementById('tab-sorting'),
      themeToggle: document.getElementById('theme-toggle'),
      themeLabel: document.getElementById('theme-label'),

      algorithmSelect: document.getElementById('algorithm-select'),
      speedSlider: document.getElementById('speed-slider'),
      speedValue: document.getElementById('speed-value'),
      sizeGroup: document.getElementById('array-size-group'),
      sizeSlider: document.getElementById('size-slider'),
      sizeValue: document.getElementById('size-value'),

      btnRun: document.getElementById('btn-run'),
      btnRunLabel: document.getElementById('btn-run-label'),
      btnStep: document.getElementById('btn-step'),
      btnReset: document.getElementById('btn-reset'),

      pathfindingTools: document.getElementById('pathfinding-tools'),
      sortingTools: document.getElementById('sorting-tools'),
      toolButtons: Array.from(document.querySelectorAll('.tool-btn')),

      btnMaze: document.getElementById('btn-maze'),
      btnObstacles: document.getElementById('btn-obstacles'),
      btnWeights: document.getElementById('btn-weights'),
      btnClearPath: document.getElementById('btn-clear-path'),
      btnClearAll: document.getElementById('btn-clear-all'),

      btnShuffle: document.getElementById('btn-shuffle'),
      btnNearlySorted: document.getElementById('btn-nearly-sorted'),
      btnReversed: document.getElementById('btn-reversed'),

      panelPathfinding: document.getElementById('panel-pathfinding'),
      panelSorting: document.getElementById('panel-sorting'),
      pathfindingContainer: document.getElementById('pathfinding-container'),
      pathfindingCanvas: document.getElementById('pathfinding-canvas'),
      sortingContainer: document.getElementById('sorting-container'),
      sortingCanvas: document.getElementById('sorting-canvas'),

      metric1Label: document.getElementById('metric-1-label'),
      metric1Value: document.getElementById('metric-1-value'),
      metric2Label: document.getElementById('metric-2-label'),
      metric2Value: document.getElementById('metric-2-value'),
      metric3Label: document.getElementById('metric-3-label'),
      metric3Value: document.getElementById('metric-3-value'),
      metricTimeValue: document.getElementById('metric-time-value'),
      metricStatus: document.getElementById('metric-status'),

      legendList: document.getElementById('legend-list'),
      algoInfoName: document.getElementById('algo-info-name'),
      algoInfoBadge: document.getElementById('algo-info-badge'),
      algoInfoDescription: document.getElementById('algo-info-description'),
      algoTimeAvg: document.getElementById('algo-time-avg'),
      algoTimeWorst: document.getElementById('algo-time-worst'),
      algoSpace: document.getElementById('algo-space'),
      algoExtraLabel: document.getElementById('algo-extra-label'),
      algoExtraValue: document.getElementById('algo-extra-value'),

      pseudocodeList: document.getElementById('pseudocode-list'),
      stepCounter: document.getElementById('step-counter')
    };

    // Estado centralizado da aplicação
    const state = {
      mode: 'pathfinding', // 'pathfinding' | 'sorting'
      theme: loadInitialTheme(),
      algorithmByMode: {
        pathfinding: 'astar',
        sorting: 'quicksort'
      },
      speed: Number(el.speedSlider.value),
      arraySize: Number(el.sizeSlider.value),
      playback: 'idle', // 'idle' | 'running' | 'paused' | 'done' | 'error'
      steps: [],
      stepIndex: 0,
      lastElapsedMs: 0,
      rafId: null,
      lastFrameTime: 0,
      stepAccumulator: 0,
      activeLine: -1,
      codeLineElements: []
    };

    // Instâncias dos visualizadores em Canvas
    const pathBoard = new Pathfinding.PathfindingBoard(el.pathfindingCanvas, el.pathfindingContainer, {
      onBoardEdit: () => {
        if (state.mode === 'pathfinding' && state.playback !== 'idle') {
          resetSimulation({ keepOverlay: false });
        }
      }
    });

    const sortViz = new Sorting.SortingVisualizer(el.sortingCanvas, el.sortingContainer);

    function loadInitialTheme() {
      try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
          return stored;
        }
      } catch (_) {
        // Ignora caso localStorage esteja bloqueado
      }
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        return 'light';
      }
      return 'light';
    }

    function applyTheme(theme) {
      state.theme = theme === 'dark' ? 'dark' : 'light';
      el.root.setAttribute('data-theme', state.theme);
      el.themeLabel.textContent = state.theme === 'dark' ? 'Escuro' : 'Claro';

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', state.theme === 'dark' ? '#141413' : '#F4F3EE');
      }

      try {
        localStorage.setItem(THEME_STORAGE_KEY, state.theme);
      } catch (_) {
        // Ignora erro de armazenamento
      }

      pathBoard.setTheme(state.theme);
      sortViz.setTheme(state.theme);
      renderLegend();
    }

    function getActiveAlgorithmsMap() {
      return state.mode === 'pathfinding' ? Pathfinding.ALGORITHMS : Sorting.ALGORITHMS;
    }

    function getActiveAlgorithmMeta() {
      const map = getActiveAlgorithmsMap();
      return map[state.algorithmByMode[state.mode]];
    }

    function populateAlgorithmSelect() {
      const map = getActiveAlgorithmsMap();
      const selectedId = state.algorithmByMode[state.mode];
      el.algorithmSelect.replaceChildren();

      Object.values(map).forEach((algo) => {
        const opt = document.createElement('option');
        opt.value = algo.id;
        opt.textContent = algo.name;
        if (algo.id === selectedId) {
          opt.selected = true;
        }
        el.algorithmSelect.appendChild(opt);
      });
    }

    function renderAlgorithmInfoAndCode() {
      const meta = getActiveAlgorithmMeta();
      el.algoInfoName.textContent = meta.name;
      el.algoInfoBadge.textContent = meta.badge;
      el.algoInfoDescription.textContent = meta.description;
      el.algoTimeAvg.textContent = meta.timeAvg;
      el.algoTimeWorst.textContent = meta.timeWorst;
      el.algoSpace.textContent = meta.space;
      el.algoExtraLabel.textContent = meta.extraLabel;
      el.algoExtraValue.textContent = meta.extraValue;

      el.pseudocodeList.replaceChildren();
      state.codeLineElements = meta.pseudocode.map((lineText, idx) => {
        const li = document.createElement('li');
        li.className = 'code-line';

        const num = document.createElement('span');
        num.className = 'code-line-num';
        num.textContent = String(idx + 1);

        const code = document.createElement('span');
        code.textContent = lineText;

        li.appendChild(num);
        li.appendChild(code);
        el.pseudocodeList.appendChild(li);
        return li;
      });

      state.activeLine = -1;
      updateStepCounter();
    }

    function highlightCodeLine(lineIndex) {
      if (state.activeLine === lineIndex) return;
      if (state.activeLine >= 0 && state.codeLineElements[state.activeLine]) {
        state.codeLineElements[state.activeLine].classList.remove('is-active');
      }
      state.activeLine = lineIndex;
      if (lineIndex >= 0 && state.codeLineElements[lineIndex]) {
        const activeEl = state.codeLineElements[lineIndex];
        activeEl.classList.add('is-active');
        // Mantém a linha visível suavemente dentro do painel de pseudocódigo
        const container = el.pseudocodeList;
        const top = activeEl.offsetTop - container.offsetTop;
        const bottom = top + activeEl.offsetHeight;
        if (top < container.scrollTop) {
          container.scrollTop = Math.max(0, top - 16);
        } else if (bottom > container.scrollTop + container.clientHeight) {
          container.scrollTop = bottom - container.clientHeight + 16;
        }
      }
    }

    function renderLegend() {
      const items =
        state.mode === 'pathfinding'
          ? Pathfinding.getLegend(state.theme)
          : Sorting.getLegend(state.theme);

      el.legendList.replaceChildren();
      items.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'legend-item';

        const swatch = document.createElement('span');
        swatch.className = 'legend-swatch';
        swatch.style.backgroundColor = item.color;

        const label = document.createElement('span');
        label.textContent = item.label;

        li.appendChild(swatch);
        li.appendChild(label);
        el.legendList.appendChild(li);
      });
    }

    function updateMetricLabels() {
      if (state.mode === 'pathfinding') {
        el.metric1Label.textContent = 'Nós Visitados';
        el.metric2Label.textContent = 'Tamanho do Caminho';
        el.metric3Label.textContent = 'Custo Total';
      } else {
        el.metric1Label.textContent = 'Comparações';
        el.metric2Label.textContent = 'Trocas / Escritas';
        el.metric3Label.textContent = 'Elementos';
      }
    }

    function updateMetrics() {
      if (state.mode === 'pathfinding') {
        el.metric1Value.textContent = String(pathBoard.visitedCount);
        el.metric2Value.textContent = pathBoard.pathLength > 0 ? String(pathBoard.pathLength) : '—';
        el.metric3Value.textContent = pathBoard.pathCost > 0 ? String(pathBoard.pathCost) : '—';
      } else {
        el.metric1Value.textContent = String(sortViz.comparisons);
        el.metric2Value.textContent = String(sortViz.swaps);
        el.metric3Value.textContent = String(sortViz.array.length);
      }
      el.metricTimeValue.textContent = `${state.lastElapsedMs.toFixed(2)} ms`;
      updateStepCounter();
    }

    function updateStepCounter() {
      el.stepCounter.textContent = `Passo ${state.stepIndex} / ${state.steps.length}`;
    }

    function setStatus(statusState, label) {
      state.playback = statusState;
      el.metricStatus.setAttribute('data-state', statusState === 'idle' ? 'idle' : statusState);
      el.metricStatus.textContent = label;

      const isRunning = statusState === 'running';
      pathBoard.setLocked(isRunning);

      if (isRunning) {
        el.btnRunLabel.textContent = 'Pausar';
      } else if (statusState === 'paused') {
        el.btnRunLabel.textContent = 'Continuar';
      } else {
        el.btnRunLabel.textContent = 'Executar';
      }

      el.btnStep.disabled = isRunning || statusState === 'done' || statusState === 'error';
      el.sizeSlider.disabled = isRunning;
      el.algorithmSelect.disabled = isRunning;
    }

    function stopLoop() {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    }

    function resetSimulation(options = {}) {
      stopLoop();
      state.steps = [];
      state.stepIndex = 0;
      state.lastElapsedMs = 0;
      state.stepAccumulator = 0;

      if (!options.keepOverlay) {
        if (state.mode === 'pathfinding') {
          pathBoard.clearOverlay();
        } else {
          sortViz.resetToBase();
        }
      }

      highlightCodeLine(-1);
      setStatus('idle', 'Pronto');
      updateMetrics();
    }

    function prepareStepsIfNeeded() {
      if (state.steps.length > 0 && state.stepIndex < state.steps.length) {
        return true;
      }

      const algoId = state.algorithmByMode[state.mode];
      if (state.mode === 'pathfinding') {
        const result = pathBoard.compute(algoId);
        state.steps = result.steps;
        state.lastElapsedMs = result.elapsedMs;
      } else {
        const result = sortViz.compute(algoId);
        state.steps = result.steps;
        state.lastElapsedMs = result.elapsedMs;
      }
      state.stepIndex = 0;
      state.stepAccumulator = 0;
      return state.steps.length > 0;
    }

    function applyNextStep() {
      if (state.stepIndex >= state.steps.length) return false;

      const step = state.steps[state.stepIndex];
      state.stepIndex += 1;

      if (state.mode === 'pathfinding') {
        pathBoard.applyStep(step);
      } else {
        sortViz.applyStep(step);
      }

      if (typeof step.line === 'number') {
        highlightCodeLine(step.line);
      }

      if (step.type === 'done') {
        if (state.mode === 'pathfinding' && !step.found) {
          setStatus('error', 'Sem caminho');
        } else {
          setStatus('done', 'Concluído');
        }
        return false;
      }

      return true;
    }

    /**
     * Calcula passos por segundo conforme o slider de velocidade (escala não linear
     * para dar controle fino em baixas velocidades e animação rápida no máximo).
     */
    function getStepsPerSecond() {
      const t = state.speed / 100;
      if (state.mode === 'pathfinding') {
        return 4 + Math.pow(t, 2.4) * 340;
      }
      return 3 + Math.pow(t, 2.3) * 260;
    }

    function tick(timestamp) {
      if (state.playback !== 'running') {
        state.rafId = null;
        return;
      }

      if (state.lastFrameTime === 0) {
        state.lastFrameTime = timestamp;
      }
      const deltaSeconds = Math.min(0.08, (timestamp - state.lastFrameTime) / 1000);
      state.lastFrameTime = timestamp;

      state.stepAccumulator += deltaSeconds * getStepsPerSecond();
      const maxStepsPerFrame = 45;
      let stepsThisFrame = 0;
      let keepGoing = true;

      while (state.stepAccumulator >= 1 && stepsThisFrame < maxStepsPerFrame && keepGoing) {
        state.stepAccumulator -= 1;
        stepsThisFrame += 1;
        keepGoing = applyNextStep();
      }

      if (state.mode === 'pathfinding') {
        pathBoard.render();
      } else {
        sortViz.render();
      }
      updateMetrics();

      if (keepGoing && state.stepIndex < state.steps.length) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        state.rafId = null;
      }
    }

    function toggleRun() {
      if (state.playback === 'running') {
        stopLoop();
        setStatus('paused', 'Pausado');
        return;
      }

      if (state.playback === 'done' || state.playback === 'error') {
        resetSimulation();
      }

      if (!prepareStepsIfNeeded()) return;

      state.lastFrameTime = 0;
      setStatus('running', 'Executando...');
      state.rafId = requestAnimationFrame(tick);
    }

    function stepOnce() {
      if (state.playback === 'running') return;
      if (state.playback === 'done' || state.playback === 'error') return;

      if (!prepareStepsIfNeeded()) return;
      const more = applyNextStep();

      if (state.mode === 'pathfinding') {
        pathBoard.render();
      } else {
        sortViz.render();
      }
      updateMetrics();

      if (more && state.stepIndex < state.steps.length) {
        setStatus('paused', 'Passo a passo');
      }
    }

    function switchMode(newMode) {
      if (state.mode === newMode) return;
      stopLoop();
      state.mode = newMode;

      const isPath = newMode === 'pathfinding';
      el.tabPathfinding.classList.toggle('is-active', isPath);
      el.tabPathfinding.setAttribute('aria-selected', String(isPath));
      el.tabSorting.classList.toggle('is-active', !isPath);
      el.tabSorting.setAttribute('aria-selected', String(!isPath));

      el.panelPathfinding.hidden = !isPath;
      el.panelSorting.hidden = isPath;
      el.pathfindingTools.hidden = !isPath;
      el.sortingTools.hidden = isPath;
      el.sizeGroup.hidden = isPath;

      populateAlgorithmSelect();
      renderAlgorithmInfoAndCode();
      renderLegend();
      updateMetricLabels();
      resetSimulation();

      // Garante redimensionamento correto do Canvas agora visível
      requestAnimationFrame(() => {
        if (isPath) pathBoard.resize();
        else sortViz.resize();
      });
    }

    // Eventos de navegação e tema
    el.tabPathfinding.addEventListener('click', () => switchMode('pathfinding'));
    el.tabSorting.addEventListener('click', () => switchMode('sorting'));

    el.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    // Seleção de algoritmo e sliders
    el.algorithmSelect.addEventListener('change', (event) => {
      state.algorithmByMode[state.mode] = event.target.value;
      renderAlgorithmInfoAndCode();
      resetSimulation();
    });

    el.speedSlider.addEventListener('input', (event) => {
      state.speed = Number(event.target.value);
      el.speedValue.textContent = `${state.speed}%`;
    });

    el.sizeSlider.addEventListener('input', (event) => {
      state.arraySize = Number(event.target.value);
      el.sizeValue.textContent = String(state.arraySize);
      stopLoop();
      sortViz.generate(state.arraySize, 'random');
      resetSimulation({ keepOverlay: true });
    });

    // Ações principais
    el.btnRun.addEventListener('click', toggleRun);
    el.btnStep.addEventListener('click', stepOnce);
    el.btnReset.addEventListener('click', () => resetSimulation());

    // Ferramentas de desenho (Pathfinding)
    el.toolButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.getAttribute('data-tool');
        pathBoard.setTool(tool);
        el.toolButtons.forEach((other) => {
          const active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
      });
    });

    // Geradores de Pathfinding
    el.btnMaze.addEventListener('click', () => {
      stopLoop();
      pathBoard.applyMaze();
      resetSimulation({ keepOverlay: true });
    });

    el.btnObstacles.addEventListener('click', () => {
      stopLoop();
      pathBoard.applyRandomObstacles();
      resetSimulation({ keepOverlay: true });
    });

    el.btnWeights.addEventListener('click', () => {
      stopLoop();
      pathBoard.applyWeightedTerrain();
      resetSimulation({ keepOverlay: true });
    });

    el.btnClearPath.addEventListener('click', () => resetSimulation());

    el.btnClearAll.addEventListener('click', () => {
      stopLoop();
      pathBoard.clearAll();
      resetSimulation({ keepOverlay: true });
    });

    // Geradores de Ordenação
    el.btnShuffle.addEventListener('click', () => {
      stopLoop();
      sortViz.generate(state.arraySize, 'random');
      resetSimulation({ keepOverlay: true });
    });

    el.btnNearlySorted.addEventListener('click', () => {
      stopLoop();
      sortViz.generate(state.arraySize, 'nearly-sorted');
      resetSimulation({ keepOverlay: true });
    });

    el.btnReversed.addEventListener('click', () => {
      stopLoop();
      sortViz.generate(state.arraySize, 'reversed');
      resetSimulation({ keepOverlay: true });
    });

    // Atalhos de teclado
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      const isFormElement =
        target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA');
      if (isFormElement) return;

      if (event.code === 'Space') {
        event.preventDefault();
        toggleRun();
      } else if (event.key === 's' || event.key === 'S') {
        event.preventDefault();
        stepOnce();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        resetSimulation();
      } else if (event.key === 't' || event.key === 'T') {
        event.preventDefault();
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      }
    });

    // Redimensionamento responsivo dos Canvas
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        if (state.mode === 'pathfinding') {
          pathBoard.resize();
        } else {
          sortViz.resize();
        }
      });
      observer.observe(el.pathfindingContainer);
      observer.observe(el.sortingContainer);
    } else {
      window.addEventListener('resize', () => {
        pathBoard.resize();
        sortViz.resize();
      });
    }

    // Inicialização
    applyTheme(state.theme);
    populateAlgorithmSelect();
    renderAlgorithmInfoAndCode();
    updateMetricLabels();
    el.speedValue.textContent = `${state.speed}%`;
    el.sizeValue.textContent = String(state.arraySize);
    setStatus('idle', 'Pronto');
    updateMetrics();
  });
})(window);
