import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RotateCcw, Share2, Sparkles } from "lucide-react";
import { calculateMetrics, type ResultRecord, type TestConfig } from "@typeflow/shared";
import { makeWords, quotes } from "../data/content";
import { useAppStore } from "../store/useAppStore";
import { apiRequest } from "../api/client";

type Session = { words: string[]; typed: string[]; current: string; startedAt: number | null; endedAt: number | null; keystrokes: Array<{ key: string; at: number; correct: boolean }> };
const modeOptions = ["time", "words", "quote", "zen", "custom"] as const;
const timeAmounts = [15, 30, 60, 120];
const wordAmounts = [10, 25, 50, 100];

function buildWords(config: TestConfig) {
  if (config.mode === "quote") return quotes[Math.floor(Math.random() * quotes.length)].split(" ");
  if (config.mode === "custom") return (localStorage.getItem("typeflow-custom") ?? "Your words, your rhythm.").trim().split(/\s+/);
  if (config.mode === "zen") return makeWords(150, { list: config.language, punctuation: config.punctuation, numbers: config.numbers, capitalization: config.capitalization });
  return makeWords(config.mode === "time" ? Math.max(100, config.amount * 8) : config.amount, {
    list: config.language,
    punctuation: config.punctuation,
    numbers: config.numbers,
    capitalization: config.capitalization
  });
}

function initialSession(config: TestConfig): Session {
  return { words: buildWords(config), typed: [], current: "", startedAt: null, endedAt: null, keystrokes: [] };
}

export default function TestPage() {
  const config = useAppStore((state) => state.config);
  const setConfig = useAppStore((state) => state.setConfig);
  const addResult = useAppStore((state) => state.addResult);
  const results = useAppStore((state) => state.results);
  const user = useAppStore((state) => state.user);
  const [session, setSession] = useState<Session>(() => initialSession(config));
  const [active, setActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [notice, setNotice] = useState("");
  const [replayOpen, setReplayOpen] = useState(false);
  const [customText, setCustomText] = useState(localStorage.getItem("typeflow-custom") ?? "");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const reset = useCallback((nextConfig = config) => {
    setSession(initialSession(nextConfig));
    setSeconds(0);
    setActive(false);
    setNotice("");
  }, [config]);

  useEffect(() => { reset(config);   }, [config, reset]);
  useEffect(() => {
    if (!active || session.endedAt) return;
    const timer = window.setInterval(() => {
      if (!session.startedAt) return;
      const elapsed = Math.floor((Date.now() - session.startedAt) / 1000);
      setSeconds(elapsed);
      if (config.mode === "time" && elapsed >= config.amount) {
        setSession((current) => ({ ...current, endedAt: Date.now() }));
        setActive(false);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [active, config.amount, config.mode, session.endedAt, session.startedAt]);

  const elapsedMs = session.startedAt ? Math.max(1000, (session.endedAt ?? Date.now()) - session.startedAt) : 0;
  const allTyped = session.typed.join(" ") + (session.typed.length < session.words.length ? session.current : "");
  const flatTarget = session.words.join(" ");
  const correctCount = [...allTyped].reduce((count, char, index) => count + (char === flatTarget[index] ? 1 : 0), 0);
  const wrongCount = Math.max(0, allTyped.length - correctCount);
  const metrics = useMemo(() => {
    const total = session.keystrokes.length;
    const correctKeys = session.keystrokes.filter((key) => key.correct).length;
    const sampleCount = Math.max(1, Math.ceil(elapsedMs / 1000));
    const rawSamples = Array.from({ length: sampleCount }, (_, second) => {
      const previous = session.keystrokes.filter((key) => key.at - (session.startedAt ?? key.at) <= second * 1000).length;
      const upto = session.keystrokes.filter((key) => key.at - (session.startedAt ?? key.at) <= (second + 1) * 1000).length;
      return Math.max(0, (upto - previous) / 5 * 60);
    });
    const errorSamples = rawSamples.map((_, second) => session.keystrokes.filter((key) => !key.correct && key.at - (session.startedAt ?? key.at) < (second + 1) * 1000 && key.at - (session.startedAt ?? key.at) >= second * 1000).length);
    return calculateMetrics({
      correctChars: correctCount,
      typedChars: allTyped.length,
      elapsedMs,
      correctKeys,
      totalKeys: total,
      correct: correctCount,
      incorrect: wrongCount,
      extra: Math.max(0, allTyped.length - flatTarget.length),
      missed: Math.max(0, flatTarget.length - allTyped.length),
      perSecondRawWpm: rawSamples,
      errorsBySecond: errorSamples
    });
  }, [allTyped.length, correctCount, elapsedMs, flatTarget.length, session.keystrokes, session.startedAt, wrongCount]);
  const complete = Boolean(session.endedAt);
  const targetCount = config.mode === "words" ? config.amount : session.words.length;

  useEffect(() => {
    if (!complete) return;
    const record: ResultRecord = { ...metrics, id: crypto.randomUUID(), config, createdAt: new Date().toISOString() };
    const key = `${config.mode}-${config.amount}-${config.language}`;
    const best = Math.max(0, ...results.filter((result) => `${result.config.mode}-${result.config.amount}-${result.config.language}` === key).map((result) => result.wpm));
    record.best = record.wpm > best;
    addResult(record);
    if (user && session.startedAt) {
      void apiRequest<{ id: string }>("/results", {
        method: "POST",
        body: JSON.stringify({
          config,
          wpm: metrics.wpm,
          rawWpm: metrics.rawWpm,
          accuracy: metrics.accuracy,
          consistency: metrics.consistency,
          elapsedMs: metrics.elapsedMs,
          samples: metrics.samples,
          keystrokeTimes: session.keystrokes.map((key) => Math.max(0, key.at - session.startedAt!))
        })
      }).then(() => setNotice("Result saved to your account"))
        .catch(() => setNotice("Result kept locally; server sync failed"));
    }
    // A completed session is persisted exactly once because ending is a one-way state transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  // Session completion is one-way; per-result data is intentionally captured at the transition.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);

  const handleChange = (value: string) => {
    if (complete) return;
    const currentWordIndex = session.typed.length;
    const expected = session.words[currentWordIndex] ?? "";
    const now = Date.now();
    const startedAt = session.startedAt ?? now;
    if (value.length > session.current.length && value.length > expected.length) {
      value = value.slice(0, expected.length);
    }
    const newKeys = value.length > session.current.length
      ? value.slice(session.current.length).split("").map((key, index) => ({
          key, at: now + index, correct: key === expected[session.current.length + index]
        }))
      : [];
    if (config.stopOnError === "letter" && newKeys.some((key) => !key.correct)) return;
    setSession((current) => ({ ...current, current: value, startedAt, keystrokes: [...current.keystrokes, ...newKeys] }));
    setActive(true);
    if (config.difficulty === "master" && newKeys.some((key) => !key.correct)) {
      setSession((current) => ({ ...current, current: value, startedAt, endedAt: Date.now(), keystrokes: [...current.keystrokes, ...newKeys] }));
      setActive(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Tab") { event.preventDefault(); reset(); return; }
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); reset(); return; }
    if (event.key === " ") {
      event.preventDefault();
      const index = session.typed.length;
      const value = session.current;
      const expected = session.words[index] ?? "";
      const stamped = value.trimEnd();
      if ((!stamped && config.difficulty !== "normal") || (config.stopOnError === "word" && stamped !== expected)) return;
      const now = Date.now();
      const next = [...session.typed, stamped];
      const keys = [
        ...session.keystrokes,
        { key: " ", at: now, correct: true },
        ...(stamped.length < expected.length && config.difficulty !== "normal"
          ? expected.slice(stamped.length).split("").map((key) => ({ key, at: now, correct: false }))
          : [])
      ];
      if (config.difficulty === "expert" && stamped !== expected) {
        setSession((current) => ({ ...current, typed: next, current: "", startedAt: current.startedAt ?? now, endedAt: now, keystrokes: keys }));
        setActive(false);
        return;
      }
      if (index + 1 >= targetCount && config.mode !== "time" && config.mode !== "zen") {
        setSession((current) => ({ ...current, typed: next, current: "", startedAt: current.startedAt ?? now, endedAt: now, keystrokes: keys }));
        setActive(false);
      } else {
        const nextWords = config.mode === "zen" && index + 12 >= session.words.length ? [...session.words, ...makeWords(60)] : session.words;
        setSession((current) => ({ ...current, words: nextWords, typed: next, current: "", startedAt: current.startedAt ?? now, keystrokes: keys }));
      }
      inputRef.current?.focus();
    }
    if (event.key === "Enter" && config.mode === "zen" && event.shiftKey) {
      event.preventDefault();
      setSession((current) => ({ ...current, startedAt: current.startedAt ?? Date.now(), endedAt: Date.now() }));
      setActive(false);
    }
    if (event.key === "Backspace" && event.ctrlKey) {
      event.preventDefault();
      handleChange("");
    }
  };

  const start = () => { setNotice(""); setSession((current) => ({ ...current, startedAt: current.startedAt ?? Date.now() })); setActive(true); inputRef.current?.focus(); };
  const share = async () => {
    try { await navigator.clipboard.writeText(`TypeFlow: ${metrics.wpm} WPM · ${metrics.accuracy}% accuracy`); setNotice("Result copied to clipboard"); }
    catch { setNotice("Clipboard unavailable in this browser"); }
  };
  const switchMode = (mode: TestConfig["mode"]) => setConfig({ mode, amount: mode === "time" ? 15 : mode === "words" ? 25 : config.amount });

  return <section className="test-wrap">
    {!complete && <div className="config-bar" aria-label="Test configuration">
      <div className="mode-tabs">{modeOptions.map((mode) => <button key={mode} className={config.mode === mode ? "selected" : ""} onClick={() => switchMode(mode)}>{mode}</button>)}</div>
      <i className="config-divider" />
      {config.mode === "time" && <div className="amount-tabs">{timeAmounts.map((amount) => <button key={amount} className={config.amount === amount ? "selected" : ""} onClick={() => setConfig({ amount })}>{amount}</button>)}</div>}
      {config.mode === "words" && <div className="amount-tabs">{wordAmounts.map((amount) => <button key={amount} className={config.amount === amount ? "selected" : ""} onClick={() => setConfig({ amount })}>{amount}</button>)}</div>}
      <i className="config-divider" />
      <div className="toggles"><button aria-label="Toggle punctuation" className={config.punctuation ? "selected" : ""} onClick={() => setConfig({ punctuation: !config.punctuation })}>,.</button><button aria-label="Toggle numbers" className={config.numbers ? "selected" : ""} onClick={() => setConfig({ numbers: !config.numbers })}>123</button></div>
      <select aria-label="Word list" value={config.language} onChange={(event) => setConfig({ language: event.target.value as TestConfig["language"] })}><option value="english">EN</option><option value="english1000">EN 1K</option><option value="bangla">বাংলা</option></select>
    </div>}
    {config.mode === "custom" && !complete && <textarea className="custom-input" aria-label="Custom text" value={customText} onChange={(event) => { setCustomText(event.target.value); localStorage.setItem("typeflow-custom", event.target.value); reset({ ...config, mode: "custom" }); }} placeholder="Paste or type your own text here…" />}
    {!complete ? <>
      <div className="live-stats">
        <div>WPM<strong>{metrics.wpm}</strong></div><div>accuracy<strong>{metrics.accuracy}%</strong></div>
        <div>{config.mode === "time" ? "time" : "progress"}<strong>{config.mode === "time" ? Math.max(0, config.amount - seconds) : `${Math.min(session.typed.length, targetCount)} / ${targetCount}`}</strong></div>
      </div>
      <div className={`typing-box ${active ? "focused" : ""}`} onClick={start} role="application" aria-label="Typing test text">
        <textarea ref={inputRef} className="hidden-input" value={session.current} onChange={(event) => handleChange(event.target.value)} onKeyDown={handleKeyDown} onBlur={() => setActive(false)} aria-label="Type the displayed text here" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoFocus />
        <div aria-hidden="true">{session.words.slice(Math.max(0, session.typed.length - 2), session.typed.length + 36).map((word, visibleIndex) => {
          const index = Math.max(0, session.typed.length - 2) + visibleIndex;
          const typed = session.typed[index] ?? "";
          if (index < session.typed.length) {
            return <span className="word" key={`${index}-${word}`}>{[...word].map((char, charIndex) => {
              const state = charIndex < typed.length ? (typed[charIndex] === char ? "correct" : "incorrect") : "missed";
              return <span key={charIndex} className={`char ${state}`}>{char}</span>;
            })}</span>;
          }
          if (index === session.typed.length) {
            const totalChars = Math.max(word.length, session.current.length);
            return <span className="word" key={`${index}-${word}`}>{Array.from({ length: totalChars }, (_, charIndex) => {
              const targetChar = word[charIndex];
              const typedChar = session.current[charIndex];
              let state = "";
              if (charIndex < session.current.length) {
                state = charIndex >= word.length ? "extra" : typedChar === targetChar ? "correct" : "incorrect";
              }
              return <span key={charIndex} className={`char ${state}`}>
                {charIndex === session.current.length && <span className="caret" />}
                {charIndex >= word.length ? typedChar : targetChar}
              </span>;
            })}{session.current.length >= totalChars && <span className="caret caret-end" />}</span>;
          }
          return <span className="word" key={`${index}-${word}`}>{[...word].map((char, charIndex) => <span key={charIndex} className="char">{char}</span>)}</span>;
        })}</div>
        {!active && <div className="focus-overlay"><span>click here or press any key to focus</span></div>}
      </div>
      <div className="hint-row"><span><kbd>tab</kbd> + <kbd>enter</kbd> restart</span><span><kbd>esc</kbd> command menu</span>{config.mode === "zen" && <span><kbd>shift</kbd> + <kbd>enter</kbd> finish</span>}</div>
    </> : <div className="result">
      {results[0]?.best && <div className="eyebrow"><Sparkles size={13} style={{ verticalAlign: "middle" }} /> new personal best</div>}
      <div className="primary-metric">{metrics.wpm}<small> wpm</small></div>
      <div className="result-grid">
        <div><span className="metric-label">accuracy</span><strong>{metrics.accuracy}%</strong></div>
        <div><span className="metric-label">raw</span><strong>{metrics.rawWpm}</strong></div>
        <div><span className="metric-label">consistency</span><strong>{metrics.consistency}%</strong></div>
        <div><span className="metric-label">time</span><strong>{Math.round(elapsedMs / 1000)}s</strong></div>
      </div>
      <div className="metric-label">correct {metrics.correct} <span style={{ color: "var(--error)" }}>· incorrect {metrics.incorrect} · missed {metrics.missed}</span> · extra {metrics.extra}</div>
      {metrics.samples.length > 1 && <div className="result-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={metrics.samples}><CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="second" tick={{ fill: "var(--sub)", fontSize: 10 }} /><YAxis tick={{ fill: "var(--sub)", fontSize: 10 }} width={30} /><Tooltip contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 6 }} /><Line type="monotone" dataKey="wpm" stroke="var(--caret)" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="rawWpm" stroke="var(--sub)" strokeWidth={1} dot={false} /></LineChart></ResponsiveContainer></div>}
      <div className="result-actions"><button className="button primary" onClick={() => reset()}>Next test</button><button className="button" onClick={() => reset()}>Repeat <RotateCcw size={12} /></button><button className="button" onClick={() => setReplayOpen((value) => !value)}>Watch replay</button><button className="button" onClick={share}>Share <Share2 size={12} /></button></div>
      {replayOpen && <p className="page-copy" aria-label="Keystroke replay" style={{ marginTop: 16 }}>{session.keystrokes.map((key) => key.key).join("")}</p>}
      <div className="toast" role="status">{notice}</div>
    </div>}
  </section>;
}
