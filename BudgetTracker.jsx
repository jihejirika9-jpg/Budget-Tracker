import { useState, useEffect } from "react";

const STORAGE_KEY = "jesse-budget-data";

const defaultData = {
  goal: 1000,
  entries: [
    { id: 1, type: "income", label: "Walmart paycheck", amount: 420, date: "2025-05-01" },
    { id: 2, type: "expense", label: "Groceries", amount: 65, date: "2025-05-03" },
    { id: 3, type: "expense", label: "Phone bill", amount: 45, date: "2025-05-05" },
    { id: 4, type: "income", label: "Bonus", amount: 80, date: "2025-05-10" },
  ]
};

const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function BudgetTracker() {
  const [data, setData] = useState(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      return s ? JSON.parse(s) : defaultData;
    } catch { return defaultData; }
  });
  const [form, setForm] = useState({ type: "income", label: "", amount: "" });
  const [goalInput, setGoalInput] = useState(data.goal.toString());
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
  }, [data]);

  const income = data.entries.filter(e => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const expenses = data.entries.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0);
  const balance = income - expenses;
  const goalPct = Math.min(100, (balance / data.goal) * 100);

  const addEntry = () => {
    if (!form.label.trim() || !form.amount || isNaN(parseFloat(form.amount))) return;
    const today = new Date().toISOString().slice(0, 10);
    setData(d => ({ ...d, entries: [...d.entries, { id: Date.now(), type: form.type, label: form.label.trim(), amount: parseFloat(form.amount), date: today }] }));
    setForm(f => ({ ...f, label: "", amount: "" }));
  };

  const deleteEntry = (id) => setData(d => ({ ...d, entries: d.entries.filter(e => e.id !== id) }));

  const saveGoal = () => {
    const g = parseFloat(goalInput);
    if (!isNaN(g) && g > 0) setData(d => ({ ...d, goal: g }));
  };

  // Monthly summary for chart
  const monthlyData = {};
  data.entries.forEach(e => {
    const m = e.date?.slice(0, 7) || "2025-05";
    if (!monthlyData[m]) monthlyData[m] = { income: 0, expenses: 0 };
    if (e.type === "income") monthlyData[m].income += e.amount;
    else monthlyData[m].expenses += e.amount;
  });
  const monthKeys = Object.keys(monthlyData).sort().slice(-5);
  const maxBar = Math.max(...monthKeys.map(m => Math.max(monthlyData[m].income, monthlyData[m].expenses)), 1);

  const sorted = [...data.entries].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  return (
    <div style={{
      minHeight: "100vh",
      background: "#f7f5f0",
      fontFamily: "'Georgia', serif",
      padding: "32px 16px",
    }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: 0, fontSize: 38, fontWeight: 900, color: "#1a1a1a", letterSpacing: "-2px" }}>
            budget<span style={{ color: "#16a34a" }}>_</span>
          </h1>
          <p style={{ margin: "4px 0 0", color: "#888", fontSize: 12, fontFamily: "monospace" }}>Jesse's financial tracker</p>
        </div>

        {/* Stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Income", value: income, color: "#16a34a", prefix: "+" },
            { label: "Expenses", value: expenses, color: "#dc2626", prefix: "-" },
            { label: "Balance", value: balance, color: balance >= 0 ? "#1d4ed8" : "#dc2626", prefix: "" },
          ].map(({ label, value, color, prefix }) => (
            <div key={label} style={{
              background: "#fff", borderRadius: 14, padding: "16px 14px",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              borderTop: `3px solid ${color}`,
            }}>
              <div style={{ fontSize: 11, color: "#888", fontFamily: "monospace", marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color, fontFamily: "monospace" }}>
                {prefix}${Math.abs(value).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        {/* Goal */}
        <div style={{ background: "#fff", borderRadius: 14, padding: 18, marginBottom: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontFamily: "monospace", color: "#444" }}>Monthly Goal</span>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input
                value={goalInput}
                onChange={e => setGoalInput(e.target.value)}
                onBlur={saveGoal}
                onKeyDown={e => e.key === "Enter" && saveGoal()}
                style={{ width: 70, background: "#f7f5f0", border: "1px solid #e0ddd6", borderRadius: 6, padding: "4px 8px", fontFamily: "monospace", fontSize: 13, textAlign: "right", outline: "none" }}
              />
              <span style={{ fontFamily: "monospace", fontSize: 12, color: "#888" }}>{goalPct.toFixed(0)}%</span>
            </div>
          </div>
          <div style={{ height: 8, background: "#f0ede6", borderRadius: 99, overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: 99,
              background: goalPct >= 100 ? "#16a34a" : goalPct >= 60 ? "#ca8a04" : "#dc2626",
              width: `${goalPct}%`, transition: "width 0.5s ease",
            }} />
          </div>
          <div style={{ marginTop: 6, fontSize: 11, color: "#aaa", fontFamily: "monospace", textAlign: "right" }}>
            ${balance.toFixed(2)} of ${data.goal.toFixed(2)} saved
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
          {["overview", "add", "history"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: "8px 16px", borderRadius: 8, border: "none",
              background: tab === t ? "#1a1a1a" : "transparent",
              color: tab === t ? "#fff" : "#888",
              fontFamily: "monospace", fontSize: 12, cursor: "pointer",
              transition: "all 0.15s",
            }}>{t}</button>
          ))}
        </div>

        {/* Overview — mini bar chart */}
        {tab === "overview" && (
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: 12, fontFamily: "monospace", color: "#888", marginBottom: 16 }}>Monthly Overview</div>
            {monthKeys.length === 0 ? (
              <div style={{ color: "#bbb", textAlign: "center", fontFamily: "monospace", fontSize: 12, padding: 20 }}>No data yet</div>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 120 }}>
                {monthKeys.map(m => {
                  const mData = monthlyData[m];
                  const [yr, mo] = m.split("-");
                  return (
                    <div key={m} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, height: "100%", justifyContent: "flex-end" }}>
                      <div style={{ display: "flex", gap: 3, alignItems: "flex-end", width: "100%" }}>
                        <div style={{ flex: 1, background: "#16a34a", borderRadius: "3px 3px 0 0", height: `${(mData.income / maxBar) * 90}px`, transition: "height 0.3s", minHeight: 2 }} />
                        <div style={{ flex: 1, background: "#dc2626", borderRadius: "3px 3px 0 0", height: `${(mData.expenses / maxBar) * 90}px`, transition: "height 0.3s", minHeight: 2 }} />
                      </div>
                      <span style={{ fontSize: 9, fontFamily: "monospace", color: "#aaa" }}>{months[parseInt(mo) - 1]}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ display: "flex", gap: 16, marginTop: 12, justifyContent: "center" }}>
              {[["#16a34a", "Income"], ["#dc2626", "Expenses"]].map(([c, l]) => (
                <div key={l} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 8, height: 8, background: c, borderRadius: 2 }} />
                  <span style={{ fontSize: 10, fontFamily: "monospace", color: "#888" }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add entry */}
        {tab === "add" && (
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 8 }}>
              {["income", "expense"].map(t => (
                <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))} style={{
                  flex: 1, padding: "10px", borderRadius: 8, border: "2px solid",
                  borderColor: form.type === t ? (t === "income" ? "#16a34a" : "#dc2626") : "#e0ddd6",
                  background: form.type === t ? (t === "income" ? "#f0fdf4" : "#fef2f2") : "#fff",
                  color: form.type === t ? (t === "income" ? "#16a34a" : "#dc2626") : "#aaa",
                  fontFamily: "monospace", fontSize: 13, cursor: "pointer", fontWeight: 600,
                  transition: "all 0.15s",
                }}>{t === "income" ? "+ Income" : "- Expense"}</button>
              ))}
            </div>
            <input
              value={form.label}
              onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
              placeholder="Description"
              style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #e0ddd6", fontFamily: "monospace", fontSize: 13, outline: "none", background: "#fafaf8" }}
            />
            <input
              value={form.amount}
              onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && addEntry()}
              placeholder="Amount (e.g. 50.00)"
              type="number"
              style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #e0ddd6", fontFamily: "monospace", fontSize: 13, outline: "none", background: "#fafaf8" }}
            />
            <button onClick={addEntry} style={{
              padding: "12px", borderRadius: 8, border: "none",
              background: "#1a1a1a", color: "#fff",
              fontFamily: "monospace", fontSize: 13, cursor: "pointer", fontWeight: 600,
            }}>Add Entry</button>
          </div>
        )}

        {/* History */}
        {tab === "history" && (
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            {sorted.length === 0 ? (
              <div style={{ color: "#bbb", textAlign: "center", fontFamily: "monospace", fontSize: 12, padding: 20 }}>No entries yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {sorted.map(e => (
                  <div key={e.id} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 0", borderBottom: "1px solid #f0ede6",
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                      background: e.type === "income" ? "#f0fdf4" : "#fef2f2",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 14,
                    }}>{e.type === "income" ? "↑" : "↓"}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: "#333", fontFamily: "monospace" }}>{e.label}</div>
                      <div style={{ fontSize: 10, color: "#aaa", fontFamily: "monospace" }}>{e.date}</div>
                    </div>
                    <div style={{ fontFamily: "monospace", fontWeight: 700, fontSize: 14, color: e.type === "income" ? "#16a34a" : "#dc2626" }}>
                      {e.type === "income" ? "+" : "-"}${e.amount.toFixed(2)}
                    </div>
                    <button onClick={() => deleteEntry(e.id)} style={{
                      background: "none", border: "none", color: "#ddd", cursor: "pointer", fontSize: 16,
                      transition: "color 0.15s",
                    }}
                      onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                      onMouseLeave={e => e.currentTarget.style.color = "#ddd"}
                    >×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
