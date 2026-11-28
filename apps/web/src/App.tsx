import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { Activity, CircleHelp, Crown, Keyboard, Settings2, UserRound, Waves } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import TestPage from "./pages/TestPage";
import { useAppStore } from "./store/useAppStore";
import SettingsPage from "./pages/SettingsPage";
import InfoPage from "./pages/InfoPage";
import { LeaderboardPage, RacePage, StatsPage, AccountPage, NotFoundPage } from "./pages/OtherPages";
import CommandPalette from "./components/CommandPalette";
import { apiRequest } from "./api/client";

const themeValues: Record<string, string[]> = {
  midnight: ["#111318", "#e7e9ed", "#626b7a", "#d9dce2", "#e06c75", "#ba5860", "#e2b714"],
  "paper-light": ["#f5f2e9", "#454545", "#a09b8c", "#30302e", "#c64d46", "#ab302c", "#d59b00"],
  nord: ["#2e3440", "#eceff4", "#7b88a1", "#e5e9f0", "#bf616a", "#a34d55", "#88c0d0"],
  dracula: ["#282a36", "#f8f8f2", "#9294a5", "#f8f8f2", "#ff5555", "#c54141", "#f1fa8c"],
  forest: ["#15201b", "#dce9df", "#758d7c", "#e0e9e2", "#e47d67", "#b85e4d", "#a8cc7a"],
  sunset: ["#211a23", "#f3e7df", "#a18a90", "#fff1e8", "#ff7777", "#d45961", "#f5b86b"],
  ocean: ["#101d29", "#d5e9f1", "#6e8d9c", "#deedf2", "#ec767d", "#bd525b", "#61c5cf"],
  "mono-dark": ["#101010", "#eeeeee", "#666666", "#eeeeee", "#e5e5e5", "#aaaaaa", "#ffffff"],
  "mono-light": ["#f3f3f3", "#333333", "#999999", "#333333", "#d44d4d", "#a73333", "#222222"],
  cyber: ["#10101d", "#e1def7", "#75708e", "#f2efff", "#ff5ea8", "#cf4384", "#5ee7e7"]
};

export default function App() {
  const theme = useAppStore((state) => state.theme);
  const font = useAppStore((state) => state.font);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const navigate = useNavigate();
  const setUser = useAppStore((state) => state.setUser);
  useEffect(() => {
    const names = ["--bg", "--main", "--sub", "--text", "--error", "--error-extra", "--caret"];
    names.forEach((name, index) => document.documentElement.style.setProperty(name, themeValues[theme]?.[index] ?? themeValues.midnight[index]));
    document.documentElement.style.setProperty("--typing-font", `"${font}", "Courier New", monospace`);
  }, [theme, font]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen(true); }
      if (event.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    apiRequest<{ user: ReturnType<typeof useAppStore.getState>["user"] }>("/auth/me")
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null));
  }, [setUser]);

  return <div className="app-shell">
    <header className="topbar">
      <Link to="/" className="brand" aria-label="TypeFlow home"><span className="brand-mark"><Waves size={18} /></span><span>typeflow</span></Link>
      <nav className="nav-links" aria-label="Main navigation">
        <NavLink to="/" end title="Test"><Keyboard /><span>Test</span></NavLink>
        <NavLink to="/leaderboard" title="Leaderboard"><Crown /><span>Leaderboard</span></NavLink>
        <NavLink to="/race" title="Race"><Activity /><span>Race</span></NavLink>
        <NavLink to="/about" title="About"><CircleHelp /><span>About</span></NavLink>
        <NavLink to="/settings" title="Settings"><Settings2 /><span>Settings</span></NavLink>
        <NavLink to="/account" title="Account"><UserRound /><span>Account</span></NavLink>
      </nav>
      <button className="palette-hint" onClick={() => setPaletteOpen(true)} aria-label="Open command palette"><kbd>⌘ K</kbd></button>
    </header>
    <main className="main-content"><AnimatePresence mode="wait"><motion.div key={window.location.pathname} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
      <Routes>
        <Route path="/" element={<TestPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/about" element={<InfoPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/race" element={<RacePage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </motion.div></AnimatePresence></main>
    <footer className="footer"><span>made for your flow</span><button onClick={() => navigate("/about")}>shortcuts <kbd>?</kbd></button></footer>
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
  </div>;
}
