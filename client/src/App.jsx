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