import { basicSetup, EditorView } from "codemirror";
import { keymap, Decoration } from "@codemirror/view";
import { StateEffect, StateField, EditorState } from "@codemirror/state";
import {
  StreamLanguage,
  HighlightStyle,
  syntaxHighlighting,
} from "@codemirror/language";
import { indentWithTab } from "@codemirror/commands";
import { tags as t } from "@lezer/highlight";
import { lua } from "@codemirror/legacy-modes/mode/lua";

const $ = (id) => document.getElementById(id);

const example =
  '--!strict\n\n-- Award experience after a quest\ntype Player = {\n    name: string,\n    level: number,\n    xp: number,\n}\n\nlocal BONUS_XP = 25\nlocal MAX_LEVEL = 50\n\nlocal function reward(player: Player, amount: number)\n    player.xp += amount + BONUS_XP\n\n    if player.xp >= 100 then\n        player.level += 1\n        player.xp -= 100\n    end\n\n    print(player.name, player.level)\nend\n\nlocal hero: Player = {\n    name = "Nova",\n    level = "5",\n    xp = 80,\n}\n\nreward(hero, 20)';
const marks = StateEffect.define();
const field = StateField.define({
  create: () => Decoration.none,
  update(value, tr) {
    for (const e of tr.effects) if (e.is(marks)) return e.value;
    return tr.docChanged ? Decoration.none : value;
  },
  provide: (f) => EditorView.decorations.from(f),
});
const colors = HighlightStyle.define([
  { tag: t.keyword, color: "#ffa46b" },
  { tag: t.number, color: "#e9cb90" },
  { tag: t.string, color: "#bfd597" },
  { tag: t.comment, color: "#92a09e" },
  { tag: [t.typeName, t.standard(t.variableName)], color: "#95c8cd" },
  { tag: t.function(t.variableName), color: "#f4d6a4" },
]);
const language = StreamLanguage.define({
  ...lua,
  token(s, state) {
    const kind = lua.token(s, state);
    if (kind === "variable" || kind === "variable-2") {
      if (/^(type|export|continue)$/.test(s.current())) return "keyword";
      if (
        /^(number|string|boolean|any|unknown|[A-Z][a-z]\w*)$/.test(s.current())
      )
        return "typeName";
      if (s.match(/^\s*\(/, false)) return "variableName.function";
    }
    return kind;
  },
});
let issues = [],
  filter = "all",
  timer,
  worker,
  watchdog,
  dirty = false,
  busy = false,
  started = 0;
const view = new EditorView({
  doc: example,
  parent: $("editor"),
  extensions: [
    basicSetup,
    language,
    syntaxHighlighting(colors),
    field,
    EditorState.tabSize.of(4),
    EditorView.darkTheme.of(true),
    keymap.of([indentWithTab]),
    EditorView.updateListener.of((u) => {
      if (u.selectionSet || u.docChanged) position();
      if (u.docChanged) {
        dirty = true;
        stop();
        $("elapsed").textContent = "";
        issues = [];
        drawMap();
        $("list").textContent = $("auto").checked
          ? "Waiting for typing to pause…"
          : "Run analysis to check your changes.";
        $("status").textContent = "Edited";
        $("total").textContent = "–";
        $("report").disabled = true;
        document.querySelector("nav").replaceChildren();
        if ($("auto").checked) timer = setTimeout(run, 480);
      }
    }),
  ],
});
function position() {
  const { doc, selection } = view.state,
    p = selection.main.head,
    l = doc.lineAt(p);
  $("pos").textContent = "Ln " + l.number + ", Col " + (p - l.from + 1);
  $("lines").textContent = doc.lines + " lines";
}
const map = $("map");
function drawMap() {
  const width = map.clientWidth;
  if (!width) return;
  const ctx = map.getContext("2d");
  map.width = width * 2;
  map.height = 76;
  ctx.scale(2, 2);
  const n = view.state.doc.lines;
  $("range").textContent = "1 – " + n;
  const bins = Math.max(1, Math.min(n, Math.floor(width / 5)));
  const levels = new Uint8Array(bins);
  for (const i of issues) {
    const idx = Math.floor(((i.line - 1) * bins) / n);
    levels[idx] = Math.max(
      levels[idx],
      { info: 1, warning: 2, error: 3 }[i.level],
    );
  }
  for (let j = 0; j < bins; j++) {
    const level = levels[j],
      h = level ? 26 : j % 5 === 0 ? 15 : 9;
    ctx.fillStyle = ["#6c6c6c", "#85bddf", "#efb753", "#ff806c"][level];
    ctx.fillRect(
      Math.round(((j + 0.5) * width) / bins) - 1,
      32 - h,
      level ? 4 : 2,
      h,
    );
  }
}
new ResizeObserver(drawMap).observe(map);
function render(limit = 60) {
  const nav = document.querySelector("nav"),
    list = $("list");
  nav.replaceChildren();
  list.replaceChildren();
  $("total").textContent = issues.length;
  for (const [key, label] of Object.entries({
    all: "All",
    error: "Errors",
    warning: "Warnings",
    info: "Info",
  })) {
    const b = document.createElement("button");
    b.className = key + (key === filter ? " active" : "");
    b.setAttribute("aria-pressed", key === filter);
    b.append(
      label +
        " " +
        issues.filter((i) => key === "all" || i.level === key).length,
    );
    b.onclick = () => {
      filter = key;
      render();
    };
    nav.append(b);
  }
  const matched =
    filter === "all" ? issues : issues.filter((i) => filter === i.level);
  for (const item of matched.slice(0, limit)) {
    const b = document.createElement("button");
    b.className = "issue " + item.level;
    const body = document.createElement("div"),
      title = document.createElement("strong"),
      msg = document.createElement("p"),
      loc = document.createElement("small");
    title.textContent = item.title;
    msg.textContent = item.message;
    loc.textContent = "Line " + item.line;
    body.append(title, msg);
    const symbol = document.createElement("span");
    symbol.className = "symbol";
    symbol.textContent = { error: "×", warning: "!", info: "i" }[item.level];
    symbol.setAttribute("aria-label", item.level);
    b.append(symbol, body, loc);
    b.onclick = () => {
      const l = view.state.doc.line(item.line);
      view.dispatch({
        selection: { anchor: l.from, head: l.to },
        effects: EditorView.scrollIntoView(l.from, { y: "center" }),
      });
      view.focus();
    };
    list.append(b);
  }
  if (matched.length > limit) {
    const more = document.createElement("button");
    more.textContent = "Show more (" + (matched.length - limit) + " remaining)";
    more.onclick = () => render(limit + 60);
    list.append(more);
  }
  if (!list.children.length)
    list.append(issues.length ? "No matching diagnostics" : "No issues found");
}
import { unzipSync } from "fflate";
const bundle = Uint8Array.from(atob($("bundle").textContent), (c) =>
  c.charCodeAt(0),
);
$("bundle").remove();
function checkerURL() {
  const files = unzipSync(bundle);
  return URL.createObjectURL(
    new Blob(
      [
        files["luau-refactor/assets/luau.js"],
        "\n;",
        files["luau-refactor/assets/worker.js"],
      ],
      { type: "text/javascript" },
    ),
  );
}
const url = checkerURL();
$("skill").onclick = () => $("skillDialog").showModal();
$("saveSkill").onclick = () => download("luau-refactor.zip", bundle);
function stop() {
  $("status").className = "";
  clearTimeout(timer);
  clearTimeout(watchdog);
  if (busy) {
    worker?.terminate();
    worker = null;
    busy = false;
  }
}
function fail(message) {
  stop();
  $("status").textContent = "Analysis stopped";
  $("list").textContent = message;
  $("report").disabled = true;
}
function run() {
  stop();
  const doc = view.state.doc,
    source = doc.toString();
  if (source.length > 300000 || source.includes("\0"))
    return fail(
      "Use a text file of up to 300,000 characters without null bytes.",
    );
  $("status").textContent = "Analyzing…";
  $("report").disabled = true;
  const cold = !worker;
  const w = (worker ??= new Worker(url));
  started = performance.now();
  busy = true;
  watchdog = setTimeout(
    () => fail("Analysis timed out. Try a smaller file."),
    12000,
  );
  w.onerror = () =>
    w === worker &&
    fail("Could not start Luau. Open this file in a modern browser.");
  w.onmessage = ({ data }) => {
    if (w !== worker) return;
    if (data.ready) return w.postMessage(source);
    if (data.error) return fail(data.error);
    clearTimeout(watchdog);
    busy = false;
    issues = data.issues;
    const lines = new Map();
    for (const i of issues) {
      i.line = Math.min(doc.lines, Math.max(1, i.line));
      if (!lines.has(i.line) || i.level === "error") lines.set(i.line, i.level);
    }
    view.dispatch({
      effects: marks.of(
        Decoration.set(
          [...lines].map(([n, k]) =>
            Decoration.line({ class: "marked " + k }).range(doc.line(n).from),
          ),
          true,
        ),
      ),
    });
    $("status").textContent = "Analysis complete";
    $("report").disabled = false;
    render();
    drawMap();
    $("status").className = "done";
    $("elapsed").textContent = Math.round(performance.now() - started) + " ms";
  };
  if (!cold) w.postMessage(source);
}
function load(name, doc) {
  if (dirty && !confirm("Replace your edited code?")) return;
  $("name").textContent = name;
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: doc },
    selection: { anchor: 0 },
  });
  filter = "all";
  dirty = false;
  run();
}
function download(name, text) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([text], { type: "application/octet-stream" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("name").textContent = "QuestRewards.luau";
$("run").onclick = () => {
  filter = "all";
  run();
};
$("auto").onchange = () => {
  clearTimeout(timer);
  if ($("auto").checked) run();
};
$("openFile").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (file.size > 1200000) return alert("File too large.");
  const doc = await file.text();
  if (doc.length > 300000 || doc.includes("\0"))
    return alert("Choose a UTF-8 file under 300,000 characters.");
  load(file.name, doc);
};
$("sample").onclick = () => load("QuestRewards.luau", example);
$("clear").onclick = () => load("Untitled.luau", "");
$("save").onclick = () =>
  download(
    $("name").textContent.replace(/(?<!\.lua)(?<!\.luau)$/i, ".luau"),
    view.state.doc.toString(),
  );
$("report").onclick = () =>
  download(
    "diagnostics.json",
    JSON.stringify({ file: $("name").textContent, issues }, null, 2),
  );
window.addEventListener(
  "keydown",
  (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      $("run").click();
    }
  },
  true,
);
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
if (/Mac/.test(navigator.platform))
  document.querySelector("kbd").textContent = "⌘ ↵";
position();
run();
