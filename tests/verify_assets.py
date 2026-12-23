#!/usr/bin/env python3
"""
Suíte de verificação estática do projeto AlgoritmoViz.
Usa apenas a biblioteca padrão do Python 3 (e opcionalmente `node --check` se disponível).
"""

from __future__ import annotations

import re
import shutil
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = [
    "index.html",
    "styles/main.css",
    "js/maze.js",
    "js/pathfinding.js",
    "js/sorting.js",
    "js/app.js",
    "README.md",
    "LICENSE",
    ".gitignore",
]

JS_FILES = [
    "js/maze.js",
    "js/pathfinding.js",
    "js/sorting.js",
    "js/app.js",
]


class HTMLInspector(HTMLParser):
    """Extrai IDs, referências locais (href/src) e tags estruturais de um arquivo HTML."""

    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.refs: list[tuple[str, str]] = []
        self.tags: set[str] = set()
        self.html_lang: str | None = None
        self.has_viewport: bool = False
        self.has_doctype: bool = False

    def handle_decl(self, decl: str) -> None:
        if decl.strip().lower().startswith("doctype html"):
            self.has_doctype = True

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.tags.add(tag.lower())
        attr_map = {k.lower(): (v or "") for k, v in attrs}

        if tag.lower() == "html":
            self.html_lang = attr_map.get("lang")

        if tag.lower() == "meta" and attr_map.get("name", "").lower() == "viewport":
            self.has_viewport = True

        elem_id = attr_map.get("id")
        if elem_id:
            self.ids.append(elem_id)

        if tag.lower() == "link" and "href" in attr_map:
            self.refs.append(("href", attr_map["href"]))
        if tag.lower() in ("script", "img") and "src" in attr_map:
            self.refs.append(("src", attr_map["src"]))


def strip_css_comments_and_strings(css: str) -> str:
    """Remove comentários /* ... */ e strings CSS preservando o restante da estrutura."""
    result: list[str] = []
    i = 0
    n = len(css)
    while i < n:
        ch = css[i]
        nxt = css[i + 1] if i + 1 < n else ""
        if ch == "/" and nxt == "*":
            end = css.find("*/", i + 2)
            if end == -1:
                raise ValueError("Comentário CSS /* não fechado.")
            i = end + 2
            continue
        if ch in ("'", '"'):
            quote = ch
            i += 1
            while i < n:
                if css[i] == "\\":
                    i += 2
                    continue
                if css[i] == quote:
                    i += 1
                    break
                i += 1
            continue
        result.append(ch)
        i += 1
    return "".join(result)


def check_js_delimiters(source: str, filename: str) -> None:
    """
    Verifica balanceamento de {}, () e [] em JavaScript,
    ignorando comentários, strings simples/duplas e template literals (incluindo ${...}).
    """
    pairs = {")": "(", "]": "[", "}": "{"}
    openers = set(pairs.values())
    stack: list[tuple[str, int, int]] = []
    template_expr_depths: list[int] = []

    i = 0
    n = len(source)
    line = 1
    col = 1
    in_template = False

    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""

        if in_template:
            if ch == "\\":
                if nxt == "\n":
                    line += 1
                    col = 1
                else:
                    col += 2
                i += 2
                continue
            if ch == "`":
                in_template = False
                i += 1
                col += 1
                continue
            if ch == "$" and nxt == "{":
                template_expr_depths.append(len(stack))
                stack.append(("{", line, col))
                i += 2
                col += 2
                in_template = False
                continue
            if ch == "\n":
                line += 1
                col = 1
            else:
                col += 1
            i += 1
            continue

        # Comentários de linha
        if ch == "/" and nxt == "/":
            end = source.find("\n", i + 2)
            if end == -1:
                break
            i = end + 1
            line += 1
            col = 1
            continue

        # Comentários de bloco
        if ch == "/" and nxt == "*":
            end = source.find("*/", i + 2)
            if end == -1:
                raise AssertionError(f"{filename}:{line}:{col}: comentário /* não fechado.")
            chunk = source[i : end + 2]
            newlines = chunk.count("\n")
            if newlines:
                line += newlines
                col = len(chunk.rsplit("\n", 1)[1]) + 1
            else:
                col += len(chunk)
            i = end + 2
            continue

        # Strings '...' e "..."
        if ch in ("'", '"'):
            quote = ch
            start_line, start_col = line, col
            i += 1
            col += 1
            closed = False
            while i < n:
                sc = source[i]
                if sc == "\\":
                    if i + 1 < n and source[i + 1] == "\n":
                        line += 1
                        col = 1
                    else:
                        col += 2
                    i += 2
                    continue
                if sc == quote:
                    closed = True
                    i += 1
                    col += 1
                    break
                if sc == "\n":
                    raise AssertionError(f"{filename}:{start_line}:{start_col}: string {quote} não fechada na linha.")
                i += 1
                col += 1
            if not closed:
                raise AssertionError(f"{filename}:{start_line}:{start_col}: string {quote} não fechada.")
            continue

        # Template literal `...`
        if ch == "`":
            in_template = True
            i += 1
            col += 1
            continue

        if ch in openers:
            stack.append((ch, line, col))
        elif ch in pairs:
            if not stack:
                raise AssertionError(f"{filename}:{line}:{col}: '{ch}' sem abertura correspondente.")
            top, top_line, top_col = stack.pop()
            if top != pairs[ch]:
                raise AssertionError(
                    f"{filename}:{line}:{col}: '{ch}' incompatível com '{top}' aberto em {top_line}:{top_col}."
                )
            if ch == "}" and template_expr_depths and len(stack) == template_expr_depths[-1]:
                template_expr_depths.pop()
                in_template = True

        if ch == "\n":
            line += 1
            col = 1
        else:
            col += 1
        i += 1

    if in_template:
        raise AssertionError(f"{filename}: template literal ` não fechado até o final do arquivo.")
    if stack:
        top, top_line, top_col = stack[-1]
        raise AssertionError(f"{filename}:{top_line}:{top_col}: delimitador '{top}' não fechado.")


class TestAlgoritmoVizAssets(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html_text = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.inspector = HTMLInspector()
        cls.inspector.feed(cls.html_text)
        cls.css_text = (ROOT / "styles/main.css").read_text(encoding="utf-8")
        cls.js_sources = {
            rel: (ROOT / rel).read_text(encoding="utf-8") for rel in JS_FILES
        }

    def test_01_required_files_exist_and_non_empty(self) -> None:
        for rel in REQUIRED_FILES:
            path = ROOT / rel
            self.assertTrue(path.is_file(), f"Arquivo obrigatório ausente: {rel}")
            self.assertGreater(path.stat().st_size, 0, f"Arquivo obrigatório vazio: {rel}")

    def test_02_html_structure_and_metadata(self) -> None:
        self.assertTrue(self.inspector.has_doctype, "index.html deve declarar <!DOCTYPE html>.")
        self.assertEqual(self.inspector.html_lang, "pt-BR", "index.html deve usar lang='pt-BR'.")
        self.assertTrue(self.inspector.has_viewport, "index.html deve ter meta viewport.")
        for required_tag in ("header", "main", "aside", "footer", "canvas", "select", "script"):
            self.assertIn(required_tag, self.inspector.tags, f"Tag essencial ausente: <{required_tag}>")

    def test_03_html_no_duplicate_ids(self) -> None:
        seen: set[str] = set()
        duplicates: list[str] = []
        for elem_id in self.inspector.ids:
            if elem_id in seen:
                duplicates.append(elem_id)
            seen.add(elem_id)
        self.assertEqual(duplicates, [], f"IDs duplicados em index.html: {duplicates}")

    def test_04_html_local_references_exist(self) -> None:
        self.assertGreaterEqual(len(self.inspector.refs), 5, "Poucas referências locais encontradas.")
        for attr, target in self.inspector.refs:
            if target.startswith(("http://", "https://", "data:", "#")):
                continue
            self.assertFalse(
                target.startswith("/"),
                f"Referência '{target}' ({attr}) deve ser relativa para funcionar no GitHub Pages.",
            )
            resolved = (ROOT / target).resolve()
            self.assertTrue(resolved.is_file(), f"Referência local quebrada ({attr}): {target}")

    def test_05_css_validity_themes_and_responsiveness(self) -> None:
        cleaned = strip_css_comments_and_strings(self.css_text)
        open_count = cleaned.count("{")
        close_count = cleaned.count("}")
        self.assertEqual(open_count, close_count, f"Chaves desbalanceadas no CSS: {open_count} != {close_count}")
        self.assertGreater(open_count, 20, "CSS parece incompleto.")
        self.assertIn(":root", cleaned, "CSS deve definir variáveis em :root.")
        self.assertIn('[data-theme="dark"]', self.css_text, "CSS deve suportar tema dark.")
        self.assertIn('[data-theme="light"]', self.css_text, "CSS deve suportar tema light.")
        self.assertIn("@media", cleaned, "CSS deve conter media queries responsivas.")

    def test_06_js_delimiter_balance(self) -> None:
        for rel, source in self.js_sources.items():
            with self.subTest(file=rel):
                check_js_delimiters(source, rel)

    def test_07_js_optional_node_syntax_check(self) -> None:
        node = shutil.which("node")
        if not node:
            self.skipTest("node não instalado no ambiente; checagem opcional ignorada.")
        for rel in JS_FILES:
            with self.subTest(file=rel):
                proc = subprocess.run(
                    [node, "--check", str(ROOT / rel)],
                    capture_output=True,
                    text=True,
                    check=False,
                )
                self.assertEqual(proc.returncode, 0, f"Erro de sintaxe em {rel}: {proc.stderr}")

    def test_08_dom_ids_referenced_in_js_exist_in_html(self) -> None:
        html_ids = set(self.inspector.ids)
        pattern = re.compile(r"document\.getElementById\(\s*['\"]([^'\"]+)['\"]\s*\)")
        missing: list[str] = []
        referenced_count = 0

        for rel, source in self.js_sources.items():
            for match in pattern.finditer(source):
                referenced_count += 1
                dom_id = match.group(1)
                if dom_id not in html_ids:
                    missing.append(f"{rel}: #{dom_id}")

        self.assertGreater(referenced_count, 10, "Esperava múltiplos IDs referenciados em js/*.js.")
        self.assertEqual(missing, [], f"IDs referenciados no JS ausentes no index.html: {missing}")

    def test_09_required_algorithms_present(self) -> None:
        maze_src = self.js_sources["js/maze.js"]
        self.assertIn("generateRecursiveBacktracking", maze_src)
        self.assertIn("generateRandomObstacles", maze_src)
        self.assertIn("generateWeightedTerrain", maze_src)

        path_src = self.js_sources["js/pathfinding.js"]
        for symbol in ("class MinHeap", "runAStar", "runDijkstra", "runBFS", "runDFS", "manhattan", "class PathfindingBoard"):
            self.assertIn(symbol, path_src, f"Símbolo ausente em js/pathfinding.js: {symbol}")

        sort_src = self.js_sources["js/sorting.js"]
        for symbol in ("runQuickSort", "runMergeSort", "runHeapSort", "runInsertionSort", "class SortingVisualizer"):
            self.assertIn(symbol, sort_src, f"Símbolo ausente em js/sorting.js: {symbol}")

        app_src = self.js_sources["js/app.js"]
        for symbol in ("localStorage", "requestAnimationFrame", "applyTheme", "switchMode", "toggleRun", "stepOnce"):
            self.assertIn(symbol, app_src, f"Símbolo ausente em js/app.js: {symbol}")

    def test_10_readme_license_and_gitignore(self) -> None:
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("shields.io", readme, "README.md deve incluir badges shields.io.")
        self.assertIn("```mermaid", readme, "README.md deve incluir diagrama Mermaid.")
        self.assertIn("GitHub Pages", readme, "README.md deve conter instruções para GitHub Pages.")
        self.assertIn("verify_assets.py", readme, "README.md deve documentar como rodar os testes.")

        # Verifica labels Mermaid com parênteses não escapados por aspas
        mermaid_blocks = re.findall(r"```mermaid\s*(.*?)```", readme, flags=re.DOTALL)
        self.assertGreaterEqual(len(mermaid_blocks), 1)
        for block in mermaid_blocks:
            for line in block.splitlines():
                unquoted_brackets = re.findall(r"\[([^\"\]\n]+)\]", line)
                for content in unquoted_brackets:
                    self.assertNotIn(
                        "(",
                        content,
                        f"Label Mermaid com parênteses deve estar entre aspas: [{content}]",
                    )

        license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
        self.assertIn("MIT License", license_text)
        self.assertIn("Copyright (c) 2026 Carlos (C12V)", license_text)

        gitignore_text = (ROOT / ".gitignore").read_text(encoding="utf-8")
        for pattern in (".DS_Store", "__pycache__/", "*.pyc"):
            self.assertIn(pattern, gitignore_text, f"Padrão ausente no .gitignore: {pattern}")


if __name__ == "__main__":
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestAlgoritmoVizAssets)
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    raise SystemExit(0 if result.wasSuccessful() else 1)
