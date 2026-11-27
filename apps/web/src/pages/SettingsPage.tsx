import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { useAppStore, type ThemeName } from "../store/useAppStore";

const themes: Array<{ name: ThemeName; colors: string[] }> = [
  { name: "midnight", colors: ["#111318", "#e2b714"] }, { name: "paper-light", colors: ["#f5f2e9", "#d59b00"] },
  { name: "nord", colors: ["#2e3440", "#88c0d0"] }, { name: "dracula", colors: ["#282a36", "#f1fa8c"] },
  { name: "forest", colors: ["#15201b", "#a8cc7a"] }, { name: "sunset", colors: ["#211a23", "#f5b86b"] },
  { name: "ocean", colors: ["#101d29", "#61c5cf"] }, { name: "mono-dark", colors: ["#101010", "#fff"] },
  { name: "mono-light", colors: ["#f3f3f3", "#222"] }, { name: "cyber", colors: ["#10101d", "#5ee7e7"] }
];

export default function SettingsPage() {
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const font = useAppStore((state) => state.font);
  const setFont = useAppStore((state) => state.setFont);
  const config = useAppStore((state) => state.config);
  const setConfig = useAppStore((state) => state.setConfig);
  const results = useAppStore((state) => state.results);
  const [notice, setNotice] = useState("");
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, results, config, theme, font }, null, 2)], { type: "application/json" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "typeflow-data.json"; link.click(); URL.revokeObjectURL(link.href);
  };
  const importData = async (file?: File) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text()) as { results?: unknown; config?: typeof config; theme?: ThemeName; font?: string };
      if (Array.isArray(data.results)) { localStorage.setItem("typeflow-results", JSON.stringify(data.results)); window.location.reload(); }
      if (data.config) setConfig(data.config);
      if (data.theme) setTheme(data.theme);
      if (data.font) setFont(data.font);
      setNotice("Settings imported");
    } catch { setNotice("Could not read that TypeFlow data file"); }
  };
  return <section className="settings-layout">
    <div className="page-heading"><div><div className="eyebrow">your space</div><h1>Settings</h1></div></div>
    <div className="settings-section"><div><h3>Theme</h3><p>Choose a calm palette for your sessions.</p></div><div className="theme-grid">{themes.map((item) => <button key={item.name} title={item.name} aria-label={`${item.name} theme`} className={`theme-swatch ${theme === item.name ? "active" : ""}`} style={{ background: `linear-gradient(135deg,${item.colors[0]} 55%,${item.colors[1]} 55%)` }} onClick={() => setTheme(item.name)} />)}</div></div>
    <div className="settings-section"><div><h3>Typing font</h3><p>Pick a monospace font for the test.</p></div><select aria-label="Typing font" value={font} onChange={(event) => setFont(event.target.value)}><option>JetBrains Mono</option><option>Roboto Mono</option><option>Fira Code</option><option>monospace</option></select></div>
    <div className="settings-section"><div><h3>Word list</h3><p>Choose your practice language.</p></div><select aria-label="Practice language" value={config.language} onChange={(event) => setConfig({ language: event.target.value as typeof config.language })}><option value="english">English</option><option value="english1000">English 1000</option><option value="bangla">Bangla</option></select></div>
    <div className="settings-section"><div><h3>Difficulty</h3><p>Choose how strict the test should be.</p></div><select aria-label="Difficulty" value={config.difficulty} onChange={(event) => setConfig({ difficulty: event.target.value as typeof config.difficulty })}><option value="normal">Normal</option><option value="expert">Expert · fail wrong word</option><option value="master">Master · fail wrong key</option></select></div>
    <div className="settings-section"><div><h3>Stop on error</h3><p>Pause input when an error is made.</p></div><select aria-label="Stop on error" value={config.stopOnError} onChange={(event) => setConfig({ stopOnError: event.target.value as typeof config.stopOnError })}><option value="off">Off</option><option value="letter">Letter</option><option value="word">Word</option></select></div>
    <div className="settings-section"><div><h3>Local data</h3><p>Export or restore your guest-mode results.</p></div><div style={{ display: "flex", gap: 8 }}><button className="button" onClick={exportData}><Download size={13} /> Export</button><label className="button" style={{ cursor: "pointer" }}><Upload size={13} /> Import<input type="file" accept="application/json" hidden onChange={(event) => void importData(event.target.files?.[0])} /></label></div></div>
    <div className="toast" role="status">{notice}</div>
  </section>;
}
