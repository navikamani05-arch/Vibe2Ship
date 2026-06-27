import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "lifesaver_tasks";

const CATEGORIES = ["Work", "Study", "Personal", "Finance", "Health"];

function calcPressure(task) {
  const now = Date.now();
  const hoursLeft = Math.max(0, (new Date(task.deadline).getTime() - now) / 36e5);
  const urgency = hoursLeft === 0 ? 100 : Math.min(100, Math.round(10000 / (hoursLeft + 1)));
  const consequence = task.consequence || 3;
  const effort = task.effort || 3;
  return Math.min(100, Math.round((urgency * 0.5) + (consequence * 10 * 0.3) + ((6 - effort) * 10 * 0.2)));
}

function pressureLabel(score) {
  if (score >= 80) return { label: "Critical", color: "#E24B4A", bg: "#FCEBEB", text: "#A32D2D" };
  if (score >= 55) return { label: "High", color: "#EF9F27", bg: "#FAEEDA", text: "#633806" };
  if (score >= 30) return { label: "Medium", color: "#378ADD", bg: "#E6F1FB", text: "#0C447C" };
  return { label: "Low", color: "#1D9E75", bg: "#E1F5EE", text: "#085041" };
}

function hoursLeftLabel(deadline) {
  const h = (new Date(deadline).getTime() - Date.now()) / 36e5;
  if (h < 0) return "Overdue";
  if (h < 1) return `${Math.round(h * 60)}m left`;
  if (h < 24) return `${Math.round(h)}h left`;
  return `${Math.round(h / 24)}d left`;
}

function PressureBar({ score }) {
  const { color } = pressureLabel(score);
  return (
    <div style={{ height: 6, background: "#f0ede8", borderRadius: 999, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${score}%`, background: color, borderRadius: 999, transition: "width 0.6s ease" }} />
    </div>
  );
}

function ScoreBadge({ score }) {
  const { label, bg, text } = pressureLabel(score);
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: bg, color: text, letterSpacing: "0.04em" }}>
      {label}
    </span>
  );
}

const defaultForm = { title: "", deadline: "", category: "Work", consequence: 3, effort: 3, notes: "" };

function TaskForm({ onAdd, aiLoading, onAIParse }) {
  const [form, setForm] = useState(defaultForm);
  const [naturalInput, setNaturalInput] = useState("");
  const [tab, setTab] = useState("manual");

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  function submit(e) {
    e.preventDefault();
    if (!form.title || !form.deadline) return;
    onAdd({ ...form, id: Date.now(), done: false });
    setForm(defaultForm);
  }

  function handleAI(e) {
    e.preventDefault();
    if (!naturalInput.trim()) return;
    onAIParse(naturalInput, (parsed) => {
      setForm(f => ({ ...f, ...parsed }));
      setTab("manual");
      setNaturalInput("");
    });
  }

  const tabStyle = (active) => ({
    padding: "6px 16px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500,
    background: active ? "#7F77DD" : "transparent", color: active ? "#fff" : "#888780", transition: "all 0.15s"
  });

  return (
    <div style={{ background: "#fff", border: "0.5px solid #e0ddd6", borderRadius: 14, padding: "20px 24px", marginBottom: 24 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 18, background: "#f7f5f0", borderRadius: 8, padding: 4, width: "fit-content" }}>
        <button style={tabStyle(tab === "manual")} onClick={() => setTab("manual")}>Manual</button>
        <button style={tabStyle(tab === "ai")} onClick={() => setTab("ai")}>✦ AI input</button>
      </div>

      {tab === "ai" ? (
        <form onSubmit={handleAI}>
          <p style={{ fontSize: 13, color: "#888780", marginBottom: 10 }}>Type your task in plain English and AI will fill the form.</p>
          <textarea
            value={naturalInput}
            onChange={e => setNaturalInput(e.target.value)}
            placeholder={`e.g. "Submit project report by Friday noon, it's very important and will take 2 hours"`}
            rows={3}
            style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "0.5px solid #d3d1c7", fontSize: 14, resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }}
          />
          <button type="submit" disabled={aiLoading} style={{ marginTop: 10, padding: "9px 20px", borderRadius: 8, background: "#7F77DD", color: "#fff", border: "none", fontSize: 14, fontWeight: 500, cursor: aiLoading ? "not-allowed" : "pointer", opacity: aiLoading ? 0.7 : 1 }}>
            {aiLoading ? "Parsing…" : "✦ Parse with AI"}
          </button>
        </form>
      ) : (
        <form onSubmit={submit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>Task name</label>
              <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="What needs to be done?" required style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Deadline</label>
              <input type="datetime-local" value={form.deadline} onChange={e => set("deadline", e.target.value)} required style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Category</label>
              <select value={form.category} onChange={e => set("category", e.target.value)} style={inputStyle}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Consequence if missed <span style={{ color: "#7F77DD", fontWeight: 600 }}>{form.consequence}/5</span></label>
              <input type="range" min={1} max={5} value={form.consequence} onChange={e => set("consequence", +e.target.value)} style={{ width: "100%" }} />
            </div>
            <div>
              <label style={labelStyle}>Effort required <span style={{ color: "#7F77DD", fontWeight: 600 }}>{form.effort}/5</span></label>
              <input type="range" min={1} max={5} value={form.effort} onChange={e => set("effort", +e.target.value)} style={{ width: "100%" }} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>Notes (optional)</label>
              <input value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Any extra context…" style={inputStyle} />
            </div>
          </div>
          <button type="submit" style={{ padding: "9px 22px", borderRadius: 8, background: "#7F77DD", color: "#fff", border: "none", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
            Add task
          </button>
        </form>
      )}
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 12, color: "#888780", fontWeight: 500, marginBottom: 4 };
const inputStyle = { width: "100%", padding: "8px 12px", borderRadius: 8, border: "0.5px solid #d3d1c7", fontSize: 14, fontFamily: "inherit", boxSizing: "border-box", background: "#fafaf8" };

function TaskCard({ task, onDone, onDelete, aiPlan }) {
  const score = calcPressure(task);
  const { color } = pressureLabel(score);
  const timeLabel = hoursLeftLabel(task.deadline);
  const overdue = timeLabel === "Overdue";

  return (
    <div style={{ background: "#fff", border: `0.5px solid ${overdue ? "#F09595" : "#e0ddd6"}`, borderLeft: `3px solid ${color}`, borderRadius: 12, padding: "16px 18px", opacity: task.done ? 0.5 : 1, transition: "opacity 0.2s" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <ScoreBadge score={score} />
            <span style={{ fontSize: 11, color: "#888780" }}>{task.category}</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: overdue ? "#A32D2D" : "#5F5E5A" }}>{timeLabel}</span>
          </div>
          <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 500, color: "#2C2C2A", textDecoration: task.done ? "line-through" : "none" }}>{task.title}</p>
          {task.notes && <p style={{ margin: "0 0 8px", fontSize: 12, color: "#888780" }}>{task.notes}</p>}
          <PressureBar score={score} />
          <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 11, color: "#888780" }}>
            <span>Consequence: {task.consequence}/5</span>
            <span>Effort: {task.effort}/5</span>
            <span>Pressure: {score}/100</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
          <button onClick={() => onDone(task.id)} style={iconBtn(task.done ? "#1D9E75" : "#d3d1c7")} title={task.done ? "Mark undone" : "Mark done"}>
            {task.done ? "✓" : "○"}
          </button>
          <button onClick={() => onDelete(task.id)} style={iconBtn("#F09595")} title="Delete">×</button>
        </div>
      </div>
      {aiPlan && (
        <div style={{ marginTop: 12, padding: "10px 14px", background: "#EEEDFE", borderRadius: 8, fontSize: 13, color: "#3C3489", borderLeft: "3px solid #7F77DD" }}>
          <strong style={{ fontSize: 11, display: "block", marginBottom: 4, color: "#534AB7" }}>✦ AI recommendation</strong>
          {aiPlan}
        </div>
      )}
    </div>
  );
}

const iconBtn = (color) => ({ width: 28, height: 28, borderRadius: 6, border: `1px solid ${color}`, background: "transparent", color, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600 });

function AIPanel({ tasks, plans, onPrioritize, onSchedule, loading }) {
  return (
    <div style={{ background: "#EEEDFE", border: "0.5px solid #AFA9EC", borderRadius: 14, padding: "20px 24px", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 18 }}>✦</span>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#26215C" }}>AI assistant</h2>
      </div>
      <p style={{ fontSize: 13, color: "#534AB7", marginBottom: 14 }}>Let AI analyse your tasks and tell you what to do right now.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button onClick={onPrioritize} disabled={loading || tasks.length === 0} style={aiBtn}>
          {loading === "priority" ? "Thinking…" : "Prioritize my tasks"}
        </button>
        <button onClick={onSchedule} disabled={loading || tasks.length === 0} style={aiBtn}>
          {loading === "schedule" ? "Thinking…" : "Build today's plan"}
        </button>
      </div>
      {plans.priority && (
        <div style={{ marginTop: 16, background: "#fff", borderRadius: 10, padding: "14px 16px", fontSize: 13, color: "#26215C", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
          <strong style={{ fontSize: 11, color: "#534AB7", display: "block", marginBottom: 6 }}>PRIORITY ANALYSIS</strong>
          {plans.priority}
        </div>
      )}
      {plans.schedule && (
        <div style={{ marginTop: 12, background: "#fff", borderRadius: 10, padding: "14px 16px", fontSize: 13, color: "#26215C", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
          <strong style={{ fontSize: 11, color: "#534AB7", display: "block", marginBottom: 6 }}>TODAY'S PLAN</strong>
          {plans.schedule}
        </div>
      )}
    </div>
  );
}

const aiBtn = { padding: "8px 18px", borderRadius: 8, background: "#7F77DD", color: "#fff", border: "none", fontSize: 13, fontWeight: 500, cursor: "pointer" };

function StatsBar({ tasks }) {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const critical = tasks.filter(t => !t.done && calcPressure(t) >= 80).length;
  const overdue = tasks.filter(t => !t.done && hoursLeftLabel(t.deadline) === "Overdue").length;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 24 }}>
      {[
        { label: "Total tasks", value: total, color: "#7F77DD" },
        { label: "Completed", value: done, color: "#1D9E75" },
        { label: "Critical", value: critical, color: "#E24B4A" },
        { label: "Overdue", value: overdue, color: "#D85A30" },
      ].map(s => (
        <div key={s.label} style={{ background: "#fff", border: "0.5px solid #e0ddd6", borderRadius: 10, padding: "12px 14px" }}>
          <p style={{ margin: 0, fontSize: 11, color: "#888780", fontWeight: 500 }}>{s.label}</p>
          <p style={{ margin: "4px 0 0", fontSize: 26, fontWeight: 600, color: s.color }}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}

async function callClaude(messages, system) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
   headers: {
  "Content-Type": "application/json",
  "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-direct-browser-access": "true"
},
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, system, messages })
  });
  const data = await res.json();
  return data.content?.map(b => b.text || "").join("") || "";
}

export default function App() {
  const [tasks, setTasks] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
  });
  const [aiLoading, setAiLoading] = useState(false);
  const [panelLoading, setPanelLoading] = useState(null);
  const [plans, setPlans] = useState({});
  const [taskPlans, setTaskPlans] = useState({});
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("pressure");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const addTask = useCallback((task) => setTasks(ts => [task, ...ts]), []);
  const toggleDone = useCallback((id) => setTasks(ts => ts.map(t => t.id === id ? { ...t, done: !t.done } : t)), []);
  const deleteTask = useCallback((id) => setTasks(ts => ts.filter(t => t.id !== id)), []);

  async function handleAIParse(text, callback) {
    setAiLoading(true);
    try {
      const now = new Date();
      const result = await callClaude(
        [{ role: "user", content: text }],
        `You parse natural language task descriptions into structured data. Today is ${now.toISOString()}. Reply ONLY with a JSON object with these keys: title (string), deadline (ISO datetime string, infer from text), category (one of: Work, Study, Personal, Finance, Health), consequence (1-5 integer, how bad if missed), effort (1-5 integer, how hard the task is), notes (string, any extra context). No markdown, no explanation.`
      );
      const parsed = JSON.parse(result.replace(/```json|```/g, "").trim());
      callback(parsed);
    } catch (e) {
      alert("AI parse failed — try manual entry.");
    }
    setAiLoading(false);
  }

  async function handlePrioritize() {
    setPanelLoading("priority");
    const active = tasks.filter(t => !t.done).map(t => ({ ...t, pressure: calcPressure(t), timeLeft: hoursLeftLabel(t.deadline) }));
    const result = await callClaude(
      [{ role: "user", content: JSON.stringify(active) }],
      `You are a productivity coach. Given a list of tasks with pressure scores, deadlines, consequence ratings, and effort ratings, write a clear, direct priority analysis. Rank the top 3 tasks to do NOW and briefly explain why each one is urgent. Keep it under 200 words. Use plain text, no markdown symbols.`
    );
    setPlans(p => ({ ...p, priority: result }));
    setPanelLoading(null);
  }

  async function handleSchedule() {
    setPanelLoading("schedule");
    const active = tasks.filter(t => !t.done).map(t => ({ ...t, pressure: calcPressure(t), timeLeft: hoursLeftLabel(t.deadline) }));
    const now = new Date();
    const result = await callClaude(
      [{ role: "user", content: `Current time: ${now.toLocaleTimeString()}. Tasks: ${JSON.stringify(active)}` }],
      `You are a productivity coach. Create a practical hour-by-hour schedule for today based on the tasks provided. Consider deadlines, effort, and pressure scores. Format as a simple time-blocked plan. Be concise and actionable. Under 200 words. Plain text only.`
    );
    setPlans(p => ({ ...p, schedule: result }));
    setPanelLoading(null);
  }

  const sorted = [...tasks]
    .filter(t => {
      if (filter === "active") return !t.done;
      if (filter === "done") return t.done;
      if (filter === "critical") return !t.done && calcPressure(t) >= 80;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "pressure") return calcPressure(b) - calcPressure(a);
      if (sortBy === "deadline") return new Date(a.deadline) - new Date(b.deadline);
      return 0;
    });

  const filterStyle = (active) => ({
    padding: "5px 14px", borderRadius: 6, border: "0.5px solid #d3d1c7", background: active ? "#2C2C2A" : "transparent",
    color: active ? "#fff" : "#888780", fontSize: 12, fontWeight: 500, cursor: "pointer"
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f7f5f0", fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div style={{ background: "#2C2C2A", padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 20 }}>⚡</span>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: "#fff", letterSpacing: "-0.02em" }}>Last-Minute Life Saver</h1>
        </div>
        <span style={{ fontSize: 12, color: "#888780" }}>AI-powered deadline companion</span>
      </div>

      <div style={{ maxWidth: 780, margin: "0 auto", padding: "28px 20px" }}>
        <StatsBar tasks={tasks} />
        <AIPanel tasks={tasks} plans={plans} onPrioritize={handlePrioritize} onSchedule={handleSchedule} loading={panelLoading} />
        <TaskForm onAdd={addTask} aiLoading={aiLoading} onAIParse={handleAIParse} />

        {/* Filter + Sort bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {["all", "active", "critical", "done"].map(f => (
              <button key={f} style={filterStyle(filter === f)} onClick={() => setFilter(f)}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 6, border: "0.5px solid #d3d1c7", background: "#fff", color: "#5F5E5A" }}>
            <option value="pressure">Sort: Pressure</option>
            <option value="deadline">Sort: Deadline</option>
          </select>
        </div>

        {/* Task list */}
        {sorted.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 0", color: "#888780" }}>
            <p style={{ fontSize: 32, marginBottom: 8 }}>⚡</p>
            <p style={{ fontSize: 15, fontWeight: 500, color: "#5F5E5A" }}>No tasks yet</p>
            <p style={{ fontSize: 13 }}>Add your first task above — try the AI input.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {sorted.map(t => (
              <TaskCard key={t.id} task={t} onDone={toggleDone} onDelete={deleteTask} aiPlan={taskPlans[t.id]} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
