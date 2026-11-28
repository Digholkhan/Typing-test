import { useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { useAppStore } from "../store/useAppStore";
import { apiRequest, type AccountUser } from "../api/client";
import type { FormEvent } from "react";

export function LeaderboardPage() {
  const [period, setPeriod] = useState("daily");
  return <section><div className="page-heading"><div><div className="eyebrow">the community</div><h1>Leaderboard</h1></div><select aria-label="Leaderboard period" value={period} onChange={(event) => setPeriod(event.target.value)} className="button"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="alltime">All time</option></select></div>
    <div className="config-bar" style={{ marginLeft: 0 }}><button className="selected">time · 15</button><button>time · 60</button><button>words · 10</button><button>words · 50</button></div>
    <div className="content-card"><p className="page-copy">Leaderboard entries are available when connected to a TypeFlow server.</p><table className="table"><thead><tr><th>rank</th><th>typist</th><th>wpm</th><th>accuracy</th></tr></thead><tbody><tr><td>—</td><td>Be the first</td><td>—</td><td>—</td></tr></tbody></table></div>
  </section>;
}

export function RacePage() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  return <section className="content-card"><div className="eyebrow">real-time · up to 4 players</div><h1>Race mode</h1><p className="page-copy" style={{ margin: "15px 0 25px" }}>Challenge a friend to a short typing sprint. The race server is an optional companion service.</p>
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}><button className="button primary" onClick={() => setMessage("Connect the TypeFlow server to create a live room.")}>Create room</button><input aria-label="Room code" placeholder="enter room code" value={code} onChange={(event) => setCode(event.target.value)} /><button className="button" onClick={() => setMessage(code ? "Room not found. Check the code and try again." : "Enter a room code first.")}>Join room</button></div>
    <div className="toast" role="status">{message}</div>
  </section>;
}

export function StatsPage() {
  const results = useAppStore((state) => state.results);
  const average = results.length ? results.reduce((sum, item) => sum + item.wpm, 0) / results.length : 0;
  const best = Math.max(0, ...results.map((item) => item.wpm));
  const chart = results.slice(0, 20).reverse().map((result, index) => ({ test: index + 1, wpm: result.wpm }));
  return <section><div className="page-heading"><div><div className="eyebrow">your progress</div><h1>Statistics</h1></div></div>
    <div className="stats-cards"><div className="stat-card"><strong>{results.length}</strong><span>tests completed</span></div><div className="stat-card"><strong>{best}</strong><span>personal best WPM</span></div><div className="stat-card"><strong>{average.toFixed(1)}</strong><span>average WPM</span></div></div>
    <div className="content-card"><div className="eyebrow">recent pace</div>{chart.length ? <div style={{ height: 190, marginTop: 15 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><XAxis dataKey="test" tick={{ fill: "var(--sub)", fontSize: 10 }} /><Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)" }} /><Bar dataKey="wpm" fill="var(--caret)" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="page-copy" style={{ marginTop: 14 }}>Complete a test to begin your local history.</p>}
      <table className="table"><thead><tr><th>date</th><th>mode</th><th>wpm</th><th>accuracy</th></tr></thead><tbody>{results.slice(0, 10).map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleDateString()}</td><td>{item.config.mode} {item.config.amount}</td><td>{item.wpm}</td><td>{item.accuracy}%</td></tr>)}</tbody></table>
    </div>
  </section>;
}

export function AccountPage() {
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    try {
      const path = registering ? "/auth/register" : "/auth/login";
      const data = await apiRequest<{ user: AccountUser }>(path, { method: "POST", body: JSON.stringify({ ...(registering ? { name } : {}), email, password }) });
      setUser(data.user);
      setMessage(`Welcome, ${data.user.name}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Account request failed");
    }
  };
  const logout = async () => {
    try { await apiRequest("/auth/logout", { method: "POST" }); setUser(null); setMessage("Signed out"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Sign out failed"); }
  };
  return <section className="content-card"><div className="eyebrow">account</div><h1>{user ? user.name : "Guest mode"}</h1>
    <p className="page-copy" style={{ marginTop: 14 }}>{user ? user.email : "Practice locally or sign in to sync results to your account. Guest tests remain available when the server is offline."}</p>
    {user ? <button className="button" style={{ marginTop: 22 }} onClick={() => void logout()}>Sign out</button> : <form onSubmit={(event) => void submit(event)} className="account-form">
      {registering && <input aria-label="Name" autoComplete="name" required maxLength={40} placeholder="display name" value={name} onChange={(event) => setName(event.target.value)} />}
      <input aria-label="Email" type="email" autoComplete="email" required placeholder="email address" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input aria-label="Password" type="password" autoComplete={registering ? "new-password" : "current-password"} required minLength={registering ? 8 : 1} maxLength={128} placeholder="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <div style={{ display: "flex", gap: 9, alignItems: "center" }}><button className="button primary" type="submit">{registering ? "Create account" : "Sign in"}</button><button className="button" type="button" onClick={() => setRegistering((value) => !value)}>{registering ? "I have an account" : "Create account"}</button></div>
    </form>}
    <div className="toast" role="status">{message}</div>
    <Link className="button" style={{ display: "inline-block", marginTop: 12 }} to="/settings">Manage local data</Link></section>;
}

export function NotFoundPage() {
  return <section className="content-card"><div className="eyebrow">404 · lost your place?</div><h1>This page wandered off.</h1><p className="page-copy" style={{ margin: "14px 0 22px" }}>Let's get you back to your rhythm.</p><Link className="button primary" to="/">Back to test</Link></section>;
}
