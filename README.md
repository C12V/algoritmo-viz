# AlgoritmoViz

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D_HiDPI-0EA5E9?style=for-the-badge)
![Zero Dependencies](https://img.shields.io/badge/Dependências-Zero-10B981?style=for-the-badge)
![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub_Pages-222222?style=for-the-badge&logo=github)
![License: MIT](https://img.shields.io/badge/Licença-MIT-38BDF8?style=for-the-badge)

Visualizador interativo de algoritmos clássicos de **Pathfinding** (busca em grafos/grade) e **Ordenação**, construído 100% com **HTML5, CSS3, Vanilla JavaScript (ES6+)** e **Canvas 2D**. Totalmente estático, responsivo, sem dependências externas obrigatórias e pronto para publicação direta no **GitHub Pages**.

---

## Visão Geral

O **AlgoritmoViz** foi projetado para facilitar o estudo visual e intuitivo de estruturas de dados e algoritmos. Cada execução gera uma sequência determinística de passos que pode ser reproduzida em qualquer velocidade, pausada, reiniciada ou avançada manualmente **passo a passo**, sempre com **destaque sincronizado do pseudocódigo** e métricas atualizadas em tempo real.

---

## Arquitetura

```mermaid
flowchart TD
    UI["index.html (Interface e Controles)"] --> CSS["styles/main.css (Temas Dark/Light e Grid Responsivo)"]
    UI --> APP["js/app.js (Controlador Principal)"]

    APP --> LOOP["Loop de Animação (requestAnimationFrame)"]
    APP --> THEME["Persistência de Tema (localStorage)"]
    APP --> CODE["Pseudocódigo Sincronizado e Métricas"]

    APP --> PF["js/pathfinding.js (MinHeap, A*, Dijkstra, BFS, DFS)"]
    APP --> SORT["js/sorting.js (QuickSort, MergeSort, HeapSort, InsertionSort)"]

    PF --> MAZE["js/maze.js (Recursive Backtracking e Pesos)"]
    PF --> CANVAS1["Canvas 2D (Grade Interativa HiDPI)"]
    SORT --> CANVAS2["Canvas 2D (Barras de Ordenação HiDPI)"]
```

---

## Funcionalidades

### Interface & Experiência
- **Alternância de modos:** abas entre **Pathfinding** e **Ordenação**.
- **Tema Dark / Light:** alternância suave com persistência automática em `localStorage` (respeitando `prefers-color-scheme` na primeira visita).
- **Layout responsivo:** adaptado para desktop, tablet e mobile com redimensionamento automático via `ResizeObserver` e suporte a telas HiDPI/Retina (`devicePixelRatio`).
- **Controle completo da simulação:** Executar, Pausar/Continuar, **Avançar 1 Passo** (ideal para estudo do pseudocódigo), Reiniciar e slider de velocidade com curva não linear.
- **Atalhos de teclado:**
  - `Espaço` — Executar / Pausar
  - `S` — Avançar um passo
  - `R` — Reiniciar execução
  - `T` — Alternar tema Dark / Light

### Módulo de Pathfinding
- **4 algoritmos completos:**
  - **A\* (A-Estrela):** heurística de Manhattan e fila de prioridade `MinHeap`.
  - **Dijkstra:** busca de custo mínimo com suporte a células ponderadas.
  - **BFS (Busca em Largura):** fila FIFO para menor número de arestas em grafos não ponderados.
  - **DFS (Busca em Profundidade):** pilha LIFO iterativa para exploração profunda.
- **Desenho interativo no Canvas:** suporte unificado a mouse, toque e stylus (Pointer Events) para criar **paredes**, aplicar **pesos (5×)**, **apagar** e arrastar os pontos de **início** e **destino**.
- **Geradores de mapa:**
  - **Labirinto** via **Recursive Backtracking** (iterativo).
  - **Obstáculos aleatórios**.
  - **Terreno pesado** (clusters de peso `5` para evidenciar a diferença entre A\*/Dijkstra e BFS).
- **Métricas ao vivo:** nós visitados, tamanho do caminho, custo total, tempo de cálculo (ms) e status.

### Módulo de Ordenação
- **4 algoritmos completos:**
  - **QuickSort** (particionamento Lomuto com destaque de pivô).
  - **MergeSort** (divisão e conquista estável com destaque da janela ativa).
  - **HeapSort** (Max-Heap in-place).
  - **InsertionSort** (adaptativo com deslocamentos visuais).
- **Distribuições iniciais:** Embaralhar (aleatório), Quase Ordenado e Reverso.
- **Controle de tamanho:** slider de **10 a 140 elementos**, exibindo valores numéricos sobre as barras quando o tamanho permite boa leitura.
- **Métricas ao vivo:** comparações, trocas/escritas, quantidade de elementos e tempo de cálculo (ms).

---

## Tabela de Complexidade

### Pathfinding (`V` = células/vértices, `E` = arestas)

| Algoritmo | Tempo (Médio) | Tempo (Pior) | Espaço | Suporta Pesos | Garante Ótimo |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **A\* (Manhattan)** | `O(E log V)` | `O(E log V)` | `O(V)` | Sim | Sim (heurística admissível) |
| **Dijkstra** | `O(E log V)` | `O(E log V)` | `O(V)` | Sim | Sim (pesos positivos) |
| **BFS** | `O(V + E)` | `O(V + E)` | `O(V)` | Não | Apenas sem pesos |
| **DFS** | `O(V + E)` | `O(V + E)` | `O(V)` | Não | Não |

### Ordenação (`n` = quantidade de elementos)

| Algoritmo | Tempo (Melhor) | Tempo (Médio) | Tempo (Pior) | Espaço | Estável |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **QuickSort** | `O(n log n)` | `O(n log n)` | `O(n²)` | `O(log n)` | Não |
| **MergeSort** | `O(n log n)` | `O(n log n)` | `O(n log n)` | `O(n)` | Sim |
| **HeapSort** | `O(n log n)` | `O(n log n)` | `O(n log n)` | `O(1)` | Não |
| **InsertionSort** | `O(n)` | `O(n²)` | `O(n²)` | `O(1)` | Sim |

---

## Como Executar Localmente

### Opção 1: Abrir diretamente no navegador
Por usar apenas scripts clássicos relativos (sem módulos ES com restrição de CORS em `file://`), basta abrir o arquivo `index.html` em qualquer navegador moderno.

### Opção 2: Servidor HTTP local com Python
```bash
cd algoritmo-viz
python3 -m http.server 8000
```
Depois acesse `http://localhost:8000`.

---

## Como Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `algoritmo-viz`) e envie os arquivos do projeto para a branch `main`.
2. Acesse **Settings → Pages** no repositório.
3. Em **Source**, selecione **Deploy from a branch**.
4. Escolha a branch `main` e a pasta `/ (root)`, depois clique em **Save**.
5. Em poucos instantes o site estará disponível em `https://<seu-usuario>.github.io/algoritmo-viz/`.

---

## Testes e Validação

O projeto inclui uma suíte de verificação estática em Python 3 (usando apenas a biblioteca padrão, e opcionalmente `node --check` caso o Node.js esteja instalado):

```bash
python3 tests/verify_assets.py
```

A suíte verifica:
- Presença e integridade de todos os arquivos obrigatórios.
- Estrutura HTML5, ausência de IDs duplicados e integridade de todos os caminhos relativos (`href`/`src`).
- Balanceamento de chaves, variáveis de tema (`dark`/`light`) e `@media` queries no CSS.
- Balanceamento de `{}`, `()`, `[]` (ignorando strings, template literals e comentários) em todos os arquivos JS.
- Consistência entre todos os IDs usados via `document.getElementById()` nos scripts e os elementos do `index.html`.
- Presença de todos os algoritmos exigidos, diagrama Mermaid válido, licença MIT e `.gitignore`.

---

## Estrutura de Pastas

```text
algoritmo-viz/
├── index.html              # Estrutura semântica e acessível da interface (PT-BR)
├── styles/
│   └── main.css            # Design system responsivo com temas Dark/Light
├── js/
│   ├── maze.js             # Recursive Backtracking, obstáculos e terrenos ponderados
│   ├── pathfinding.js      # MinHeap, A*, Dijkstra, BFS, DFS e renderizador de grade
│   ├── sorting.js          # QuickSort, MergeSort, HeapSort, InsertionSort e barras
│   └── app.js              # Controlador principal (tema, abas, animação e eventos)
├── tests/
│   └── verify_assets.py    # Suíte de validação estática (Python 3 stdlib)
├── README.md               # Documentação do projeto
├── LICENSE                 # Licença MIT
└── .gitignore              # Regras de arquivos ignorados pelo Git
```

---

## Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

Copyright (c) 2026 Carlos (C12V).
