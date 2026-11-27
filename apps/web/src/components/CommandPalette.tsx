import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore, type ThemeName } from "../store/useAppStore";

const commands = [
  { label: "Go to Test", action: "page:/", keywords: "home typing" },
  { label: "Go to Leaderboard", action: "page:/leaderboard", keywords: "scores" },
  { label: "Go to Race", action: "page:/race", keywords: "multiplayer" },
  { label: "Go to Statistics", action: "page:/stats", keywords: "history progress" },
  { label: "Go to Settings", action: "page:/settings", keywords: "preferences" },
  { label: "Go to About", action: "page:/about", keywords: "help shortcuts" },
  { label: "Switch mode: time", action: "mode:time", keywords: "test timer" },
  { label: "Switch mode: words", action: "mode:words", keywords: "test count" },
  { label: "Switch mode: quote", action: "mode:quote", keywords: "test" },
  ...(["midnight", "paper-light", "nord", "dracula", "forest", "sunset", "ocean", "mono-dark", "mono-light", "cyber"] as ThemeName[]).map((theme) => ({ label: `Theme: ${theme}`, action: `theme:${theme}`, keywords: "color appearance" }))
];

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const setConfig = useAppStore((state) => state.setConfig);
  const setTheme = useAppStore((state) => state.setTheme);
  const matches = useMemo(() => commands.filter((command) => `${command.label} ${command.keywords}`.toLowerCase().includes(query.toLowerCase())), [query]);
  useEffect(() => { if (open) { setQuery(""); setSelected(0); inputRef.current?.focus(); } }, [open]);
  if (!open) return null;
  const run = (action: string) => {
    const [type, value] = action.split(":");
    if (type === "page") navigate(value);
    if (type === "mode") setConfig({ mode: value as "time" | "words" | "quote" });
    if (type === "theme") setTheme(value as ThemeName);
    onClose();
  };
  return <div className="palette-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
      <input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setSelected(0); }} placeholder="Type a command…" aria-label="Search commands" onKeyDown={(event) => {
        if (event.key === "ArrowDown") { event.preventDefault(); setSelected((value) => Math.min(value + 1, matches.length - 1)); }
        if (event.key === "ArrowUp") { event.preventDefault(); setSelected((value) => Math.max(0, value - 1)); }
        if (event.key === "Enter" && matches[selected]) run(matches[selected].action);
        if (event.key === "Escape") onClose();
      }} />
      <div className="palette-list">{matches.map((command, index) => <button className={`palette-item ${index === selected ? "active" : ""}`} key={command.action} onMouseEnter={() => setSelected(index)} onClick={() => run(command.action)}>{command.label}</button>)}</div>
      {!matches.length && <div className="page-copy" style={{ padding: 18 }}>No matching commands.</div>}
    </div>
  </div>;
}
