import { Link } from "react-router-dom";

export default function InfoPage() {
  return <section className="content-card">
    <div className="eyebrow">about typeflow</div><h1>Find your rhythm.</h1>
    <p className="page-copy" style={{ marginTop: 16 }}>TypeFlow is a small, distraction-free typing practice space. No pressure, no clutter—just a little room to notice your pace and build consistency. Your results stay on this device when you use guest mode.</p>
    <div className="about-shortcuts"><span>Restart test <kbd>Tab + Enter</kbd></span><span>Command palette <kbd>Ctrl / ⌘ + K</kbd></span><span>Finish Zen <kbd>Shift + Enter</kbd></span><span>Return to test <Link to="/">Esc</Link></span></div>
  </section>;
}
