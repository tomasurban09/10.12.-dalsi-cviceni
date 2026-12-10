
import {
  LayoutDashboard,
  CheckSquare,
  CalendarDays,
  NotebookPen,
  Target,
  Wallet,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Flame,
  Zap,
  MoreHorizontal
} from "lucide-react";

import "./App.css";

const tasks = [
  { title: "Dokončit školní projekt", category: "Škola", time: "09:30", priority: "High" },
  { title: "Trénink v posilovně", category: "Fitness", time: "16:00", priority: "Medium" },
  { title: "Naplánovat další týden", category: "Osobní", time: "19:00", priority: "Low" }
];

function App() {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">N</div>
          <span>NEXORA<span className="brand-dot">.</span></span>
        </div>

        <div className="side-label">WORKSPACE</div>

        <nav>
          <a className="nav-item active"><LayoutDashboard /> Overview</a>
          <a className="nav-item"><CheckSquare /> My Tasks</a>
          <a className="nav-item"><CalendarDays /> Calendar</a>
          <a className="nav-item"><NotebookPen /> Notes</a>
          <a className="nav-item"><Target /> Habits</a>
          <a className="nav-item"><Wallet /> Finance</a>
        </nav>

        <div className="sidebar-bottom">
          <a className="nav-item"><Settings /> Settings</a>
          <div className="profile">
            <div className="avatar">TU</div>
            <div>
              <strong>My Workspace</strong>
              <small>Personal account</small>
            </div>
            <MoreHorizontal size={19} />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">Workspace / <span>Overview</span></div>
          <div className="top-actions">
            <button className="icon-btn"><Search /></button>
            <button className="icon-btn"><Bell /></button>
            <div className="avatar">TU</div>
          </div>
        </header>

        <section className="welcome">
          <div>
            <div className="eyebrow"><span className="live-dot"></span> YOUR PERSONAL SPACE</div>
            <h1>Make today <span>count.</span></h1>
            <p>Everything you need. All in one place.</p>
          </div>
          <button className="primary-btn"><Plus size={18} /> New task</button>
        </section>

        <section className="stats">
          <div className="stat-card">
            <div className="stat-top"><span>Tasks completed</span><CheckCircle2 /></div>
            <h2>12<span>/18</span></h2>
            <div className="progress"><div style={{width:"67%"}}></div></div>
            <small>67% of weekly tasks</small>
          </div>

          <div className="stat-card">
            <div className="stat-top"><span>Active projects</span><Zap /></div>
            <h2>04</h2>
            <small className="positive">Projects in progress</small>
          </div>

          <div className="stat-card">
            <div className="stat-top"><span>Daily streak</span><Flame /></div>
            <h2>07 <span>days</span></h2>
            <small className="positive">Keep the momentum!</small>
          </div>

          <div className="stat-card accent-card">
            <div className="stat-top"><span>Focus score</span><ArrowUpRight /></div>
            <h2>86<span>%</span></h2>
            <small>You're doing great today.</small>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel tasks-panel">
            <div className="panel-heading">
              <div><h3>Today's priorities</h3><p>Your schedule, your pace.</p></div>
              <button className="text-btn">View all <ArrowUpRight size={15}/></button>
            </div>

            <div className="task-list">
              {tasks.map((task, index) => (
                <div className="task-row" key={index}>
                  <button className="task-check"><CheckCircle2 /></button>
                  <div className="task-info">
                    <strong>{task.title}</strong>
                    <small>{task.category}</small>
                  </div>
                  <span className="task-time"><Clock size={14}/>{task.time}</span>
                  <span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span>
                </div>
              ))}
            </div>

            <button className="add-task"><Plus size={17}/> Add another task</button>
          </div>

          <div className="panel focus-panel">
            <div className="panel-heading">
              <div><h3>Focus mode</h3><p>Time to get things done.</p></div>
              <Zap size={19} className="purple-icon"/>
            </div>
            <div className="focus-circle">
              <div className="focus-inner">
                <span>25:00</span>
                <small>MINUTES</small>
              </div>
            </div>
            <button className="focus-btn">Start focusing</button>
            <small className="focus-caption">One thing at a time.</small>
          </div>
        </section>

        <footer>© 2026 NEXORA. Designed for your next level.</footer>
      </main>
    </div>
  );
}

export default App;
