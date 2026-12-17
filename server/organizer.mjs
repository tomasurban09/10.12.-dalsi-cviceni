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