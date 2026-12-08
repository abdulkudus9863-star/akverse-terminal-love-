import { useEffect, useState } from 'react';
import { Heart, Music2, Play, RotateCcw, Terminal, Upload } from 'lucide-react';

const demoLines = [
  { text: 'Kabhi jo baadal barse…', color: 'mint', delay: 0 },
  { text: 'Main dekhoon tujhe aankhein bharke…', color: 'rose', delay: 2.8 },
  { text: 'Tu lage mujhe pehli baarish ki dua.', color: 'cream', delay: 6.2 },
];

export default function App() {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(55);
  const [audioName, setAudioName] = useState('No audio selected');
  const previewEnd = demoLines[demoLines.length - 1].delay + Array.from(demoLines[demoLines.length - 1].text).length * typingSpeed / 1000 + 1.1;

  // One animation frame loop drives every line from the same monotonic clock.
  useEffect(() => {
    if (!playing) return;

    let frame = 0;
    const tick = (now: number) => {
      const nextElapsed = Math.max(0, (now - startedAt) / 1000);
      setElapsed(nextElapsed);

      if (nextElapsed >= previewEnd) {
        setElapsed(previewEnd);
        setPlaying(false);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [playing, startedAt, previewEnd]);

  function startDemo() {
    setElapsed(0);
    setStartedAt(performance.now());
    setPlaying(true);
  }

  function resetDemo() {
    setPlaying(false);
    setElapsed(0);
  }

  function chooseAudio(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) setAudioName(file.name);
  }

  const typedLines = demoLines.map((line) => {
    const characters = Array.from(line.text);
    const lineElapsed = Math.max(0, elapsed - line.delay);
    const count = Math.min(characters.length, Math.floor((lineElapsed * 1000) / typingSpeed) + (lineElapsed > 0 ? 1 : 0));
    return { ...line, visibleText: characters.slice(0, count).join(''), complete: count >= characters.length };
  });

  const visibleCount = typedLines.filter((line) => line.visibleText.length > 0).length;
  const finished = !playing && elapsed >= previewEnd;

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
          <div className="output" aria-live="polite" aria-label="Animated lyric preview">
            <p className="comment"># some feelings deserve their own soundtrack</p>
            {typedLines.map((line, index) => line.visibleText.length > 0 && (
              <p className={`lyric ${line.color}`} key={line.text}>
                <span className="line-number">0{index + 1}</span>{line.visibleText}
                {!line.complete && playing && <span className="inline-cursor" />}
              </p>
            ))}
            {playing && <span className="cursor" />}
            {!playing && elapsed === 0 && <p className="waiting">Waiting for your first line<span className="blink">_</span></p>}
            {finished && <p className="complete">✓ end of preview — still thinking of you.</p>}
          </div>
          <div className="terminal-footer"><span><i /> {playing ? 'TYPING' : finished ? 'COMPLETE' : 'READY'}</span><span>Ln {visibleCount + 1}, Col 1</span></div>
        </div>

        <div className="controls">
          <button className="primary" onClick={startDemo}><Play size={15} fill="currentColor" /> {elapsed > 0 && !playing ? 'Replay animation' : 'Run preview'}</button>
          <label className="upload"><Upload size={15} /> Add your song<input type="file" accept="audio/*" onChange={chooseAudio} /></label>
          <button className="icon-button" onClick={resetDemo} aria-label="Reset preview"><RotateCcw size={16} /></button>
        </div>
        <div className="speed-control">
          <label htmlFor="typing-speed">TYPE SPEED</label>
          <span className="speed-hint">SLOWER</span>
          <input id="typing-speed" type="range" min="20" max="120" step="5" value={140 - typingSpeed} onChange={(event) => setTypingSpeed(140 - Number(event.target.value))} aria-label="Typing speed, move right for faster typing" />
          <span className="speed-hint">FASTER</span>
          <output>{typingSpeed} ms / char</output>
        </div>
        <div className="audio-row"><Music2 size={15} /><span>{audioName}</span><span className="audio-note">Audio engine — Phase 3</span></div>
      </section>

      <footer className="footer"><span><Heart size={13} /> Made with feeling by AKVERSE</span><span>v0.2.0 · TYPEWRITER ENGINE</span></footer>
    </main>
  );
}