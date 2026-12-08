import { useEffect, useState } from 'react';
import { Heart, Music2, Play, RotateCcw, Terminal, Upload } from 'lucide-react';

const demoLines = [
  { text: 'Kabhi jo baadal barse…', color: 'mint', delay: 0 },
  { text: 'Main dekhoon tujhe aankhein bharke…', color: 'rose', delay: 2.8 },
  { text: 'Tu lage mujhe pehli baarish ki dua.', color: 'cream', delay: 6.2 },
];

export default function App() {
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(0);
  const [audioName, setAudioName] = useState('No audio selected');
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      setVisible(demoLines.filter((line) => elapsed >= line.delay).length);
      if (elapsed > 10) setPlaying(false);
    }, 80);
    return () => window.clearInterval(timer);
  }, [playing, startedAt]);

  function startDemo() {
    setVisible(0);
    setStartedAt(Date.now());
    setPlaying(true);
  }

  function chooseAudio(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) setAudioName(file.name);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="AKVERSE Terminal Love home">
          <span className="brand-mark"><Terminal size={17} /></span>
          <span>AKVERSE<span className="brand-soft"> / TERMINAL LOVE</span></span>
        </a>
        <span className="status"><i /> SYSTEM ONLINE</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> A LITTLE CODE. A LOT OF FEELING.</div>
        <h1>Love, written<br /><em>line by line.</em></h1>
        <p className="intro">Turn your favourite lyrics into a living terminal experience. Add a song, set the rhythm, and let every word appear in its own time.</p>
      </section>

      <section className="workspace">
        <div className="window-bar">
          <div className="window-dots"><b /><b /><b /></div>
          <span>~/akverse/terminal-love</span>
          <span className="window-tag">LIVE PREVIEW</span>
        </div>
        <div className="terminal">
          <div className="terminal-meta"><span><Terminal size={14} /> terminal — zsh</span><span>UTF-8&nbsp; • &nbsp;LOVE MODE</span></div>
          <div className="prompt"><span>➜</span> <strong>~</strong> run love.exe</div>
          <div className="output">
            <p className="comment"># some feelings deserve their own soundtrack</p>
            {demoLines.slice(0, visible).map((line, index) => (
              <p className={`lyric ${line.color}`} key={line.text}><span className="line-number">0{index + 1}</span>{line.text}</p>
            ))}
            {playing && <span className="cursor" />}
            {!playing && visible === 0 && <p className="waiting">Waiting for your first line<span className="blink">_</span></p>}
            {!playing && visible === demoLines.length && <p className="complete">✓ end of preview — still thinking of you.</p>}
          </div>
          <div className="terminal-footer"><span><i /> READY</span><span>Ln {visible + 1}, Col 1</span></div>
        </div>

        <div className="controls">
          <button className="primary" onClick={startDemo}><Play size={15} fill="currentColor" /> {visible > 0 && !playing ? 'Replay animation' : 'Run preview'}</button>
          <label className="upload"><Upload size={15} /> Add your song<input type="file" accept="audio/*" onChange={chooseAudio} /></label>
          <button className="icon-button" onClick={() => { setPlaying(false); setVisible(0); }} aria-label="Reset preview"><RotateCcw size={16} /></button>
        </div>
        <div className="audio-row"><Music2 size={15} /><span>{audioName}</span><span className="audio-note">Audio engine — Phase 3</span></div>
      </section>

      <footer className="footer"><span><Heart size={13} /> Made with feeling by AKVERSE</span><span>v0.1.0 · FOUNDATION</span></footer>
    </main>
  );
}