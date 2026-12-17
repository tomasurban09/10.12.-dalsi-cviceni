$ErrorActionPreference = "Stop"
if (!(Test-Path "client/src") -or !(Test-Path "server")) { throw "Spust skript ve slozce projektu (tam, kde jsou client a server)." }
node -e "require('node:sqlite')"
if ($LASTEXITCODE -ne 0) { throw "Je potreba Node.js 22.13 nebo novejsi." }
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
function Save($path, $text) {
  $full = Join-Path (Get-Location).Path $path
  if (Test-Path $full) { Copy-Item $full "$full.$stamp.bak" }
  [IO.File]::WriteAllText($full, $text, (New-Object Text.UTF8Encoding $false))
}
Save 'server/organizer.mjs' @'
import express from "express";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const db = new DatabaseSync(fileURLToPath(new URL("./organizer.db", import.meta.url)));
db.exec(`CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY, type TEXT, data TEXT);
CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY)`);
const app = express();
app.use(express.json());
const types = ["tasks", "events", "notes", "goals", "money"];
const mail = (req) => String(req.body?.email ?? "").trim().toLowerCase();
const valid = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

app.post("/api/subscribe", (req, res) => {
  const e = mail(req);
  if (!valid(e)) return res.status(400).json({ message: "Zadej platný e-mail." });
  const r = db.prepare("INSERT OR IGNORE INTO subscribers VALUES(?)").run(e);
  res.json({ message: r.changes ? "Přihlášeno k odběru." : "Tento e-mail už odebírá." });
});
app.delete("/api/subscribe", (req, res) => {
  const e = mail(req);
  if (!valid(e)) return res.status(400).json({ message: "Zadej platný e-mail." });
  const r = db.prepare("DELETE FROM subscribers WHERE email=?").run(e);
  res.json({ message: r.changes ? "Odběr zrušen." : "Tento e-mail v odběru není." });
});

app.param("type", (req, res, next, t) => (types.includes(t) ? next() : res.sendStatus(404)));
app.get("/api/:type", (req, res) => {
  const rows = db.prepare("SELECT * FROM items WHERE type=? ORDER BY id DESC").all(req.params.type);
  res.json(rows.map((r) => ({ ...JSON.parse(r.data), id: r.id })));
});
app.post("/api/:type", (req, res) => {
  if (!String(req.body?.title ?? "").trim()) return res.status(400).json({ message: "Vyplň název." });
  const r = db.prepare("INSERT INTO items(type,data) VALUES(?,?)").run(req.params.type, JSON.stringify(req.body));
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});
app.put("/api/:type/:id", (req, res) => {
  db.prepare("UPDATE items SET data=? WHERE id=? AND type=?").run(JSON.stringify(req.body ?? {}), Number(req.params.id), req.params.type);
  res.sendStatus(204);
});
app.delete("/api/:type/:id", (req, res) => {
  db.prepare("DELETE FROM items WHERE id=? AND type=?").run(Number(req.params.id), req.params.type);
  res.sendStatus(204);
});
app.listen(3001, "127.0.0.1", () => console.log("Server běží na http://localhost:3001"));
'@
Save 'client/vite.config.js' @'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:3001" } }
});
'@
Save 'client/src/App.jsx' @'
import { useEffect, useState } from "react";
import { LayoutDashboard, CheckSquare, CalendarDays, NotebookPen, Target, Wallet, Mail, Trash2, Pencil } from "lucide-react";
import "./App.css";

const sections = {
  tasks: { name: "Úkoly", icon: CheckSquare, add: "Přidat úkol", fields: [["title", "Úkol"], ["date", "Termín", "date"]], check: true },
  events: { name: "Kalendář", icon: CalendarDays, add: "Přidat událost", fields: [["title", "Událost"], ["date", "Datum", "date"], ["time", "Čas", "time"]] },
  notes: { name: "Poznámky", icon: NotebookPen, add: "Přidat poznámku", fields: [["title", "Nadpis"], ["text", "Text"]] },
  goals: { name: "Cíle", icon: Target, add: "Přidat cíl", fields: [["title", "Cíl"], ["progress", "Splněno v %", "number"]] },
  money: { name: "Finance", icon: Wallet, add: "Přidat položku", fields: [["title", "Položka"], ["amount", "Částka v Kč (výdaj s minusem)", "number"]] }
};

async function api(url, method = "GET", body) {
  const res = await fetch("/api/" + url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok || (res.status !== 204 && !data)) throw new Error(data?.message || "Server neodpovídá. Zkontroluj, že běží.");
  return data;
}

export default function App() {
  const [page, setPage] = useState("home");
  const [all, setAll] = useState({});
  const [error, setError] = useState("");

  const load = async () => {
    const keys = Object.keys(sections);
    const lists = await Promise.all(keys.map((k) => api(k)));
    setAll(Object.fromEntries(keys.map((k, i) => [k, lists[i]])));
  };
  const run = async (action) => {
    try { setError(""); await action?.(); await load(); return true; }
    catch (e) { setError(e.message); return false; }
  };
  useEffect(() => { run(); }, []);

  const nav = [["home", "Přehled", LayoutDashboard], ...Object.entries(sections).map(([k, s]) => [k, s.name, s.icon]), ["sub", "Odběr", Mail]];
  const tasks = all.tasks || [];
  const balance = (all.money || []).reduce((sum, m) => sum + Number(m.amount || 0), 0);

  return (
    <div className="app">
      <nav>
        <strong>Nexora</strong>
        {nav.map(([key, name, Icon]) => (
          <button key={key} className={page === key ? "active" : ""} onClick={() => { setPage(key); setError(""); }}>
            <Icon size={18} />{name}
          </button>
        ))}
      </nav>
      <main>
        <h1>{nav.find((n) => n[0] === page)[1]}</h1>
        {error && <p className="error" role="alert">{error}</p>}
        {page === "home" && (
          <div className="stats">
            <button onClick={() => setPage("tasks")}><b>{tasks.filter((t) => !t.done).length}</b>nesplněných úkolů</button>
            <button onClick={() => setPage("events")}><b>{(all.events || []).length}</b>událostí</button>
            <button onClick={() => setPage("notes")}><b>{(all.notes || []).length}</b>poznámek</button>
            <button onClick={() => setPage("money")}><b>{balance.toLocaleString("cs-CZ")} Kč</b>zůstatek</button>
          </div>
        )}
        {sections[page] && <Section key={page} type={page} config={sections[page]} items={all[page] || []} run={run} />}
        {page === "sub" && <Subscribe />}
      </main>
    </div>
  );
}

function Section({ type, config, items, run }) {
  const [form, setForm] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    const ok = await run(() => api(form.id ? `${type}/${form.id}` : type, form.id ? "PUT" : "POST", form));
    if (ok) setForm({});
  };
  return (
    <>
      <form onSubmit={submit}>
        {config.fields.map(([key, label, kind = "text"]) => (
          <label key={key}>{label}
            <input type={kind} step="any" required={key === "title" || key === "amount"} value={form[key] ?? ""}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </label>
        ))}
        <button className="primary">{form.id ? "Uložit změny" : config.add}</button>
        {form.id && <button type="button" onClick={() => setForm({})}>Zrušit</button>}
      </form>
      {!items.length && <p className="empty">Zatím tu nic není. Přidej první záznam nahoře.</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.done ? "done" : ""}>
            {config.check && <input type="checkbox" aria-label="Splněno" checked={!!item.done}
              onChange={() => run(() => api(`${type}/${item.id}`, "PUT", { ...item, done: !item.done }))} />}
            <div>
              <span>{item.title}</span>
              <small>{config.fields.slice(1).map(([k]) => item[k]).filter(Boolean).join(", ")}</small>
              {type === "goals" && <progress max="100" value={item.progress || 0} />}
            </div>
            <button aria-label="Upravit" onClick={() => setForm(item)}><Pencil size={16} /></button>
            <button aria-label="Smazat" onClick={() => window.confirm("Opravdu smazat?") && run(() => api(`${type}/${item.id}`, "DELETE"))}><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Subscribe() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const send = async (method) => {
    try { setMessage((await api("subscribe", method, { email })).message); }
    catch (e) { setMessage(e.message); }
  };
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); send("POST"); }}>
        <label>E-mail<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="primary">Přihlásit k odběru</button>
        <button type="button" onClick={() => send("DELETE")}>Odhlásit odběr</button>
      </form>
      <p role="status">{message}</p>
    </>
  );
}
'@
Save 'client/src/App.css' @'
:root { color-scheme: light; }
body { margin: 0; display: block; background: #eef2f6; color: #172536; font-family: "Segoe UI", system-ui, sans-serif; }
#root { width: 100%; max-width: none; margin: 0; padding: 0; border: 0; text-align: left; display: block; }
.app { display: flex; min-height: 100vh; }
nav { width: 200px; background: #16324f; padding: 20px 12px; display: flex; flex-direction: column; gap: 4px; }
nav strong { color: #fff; font-size: 24px; margin: 0 10px 20px; }
button { font: inherit; cursor: pointer; border: 1px solid #c5d0dc; background: #fff; color: #172536; border-radius: 8px; padding: 9px 14px; }
nav button { display: flex; gap: 10px; align-items: center; background: none; border: 0; color: #c9d8e8; }
nav button.active { background: #ffd166; color: #16324f; font-weight: 600; }
.primary { background: #1f6f78; border-color: #1f6f78; color: #fff; }
main { flex: 1; padding: 32px; max-width: 800px; }
h1 { margin: 0 0 24px; font-size: 32px; color: #16324f; }
form { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; margin-bottom: 24px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; flex: 1 1 160px; }
label input { font: inherit; padding: 9px; border: 1px solid #c5d0dc; border-radius: 8px; background: #fff; color: #172536; }
ul { list-style: none; padding: 0; }
li { display: flex; gap: 10px; align-items: center; background: #fff; padding: 12px 14px; border-bottom: 1px solid #e1e7ee; }
li div { flex: 1; display: flex; flex-direction: column; overflow-wrap: anywhere; }
li small, .empty { color: #5b6b7d; }
.done span { text-decoration: line-through; color: #5b6b7d; }
.error { background: #fde8e8; color: #9b1c1c; padding: 10px; border-radius: 8px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.stats button { text-align: left; padding: 20px; }
.stats b { display: block; font-size: 28px; color: #1f6f78; }
@media (max-width: 640px) { .app { flex-direction: column; } nav { width: auto; flex-direction: row; flex-wrap: wrap; } nav strong { width: 100%; margin-bottom: 8px; } main { padding: 20px; } }
'@
npm.cmd install express --prefix server
if ($LASTEXITCODE -ne 0) { throw "Instalace serveru selhala." }
npm.cmd install lucide-react --prefix client
if ($LASTEXITCODE -ne 0) { throw "Instalace klienta selhala." }
Start-Process powershell -ArgumentList "-NoExit", "-Command", "node server/organizer.mjs"
npm.cmd run dev --prefix client
