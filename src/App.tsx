import { useEffect, useRef, useState } from 'react';
import { Heart, Music2, Pause, Play, RotateCcw, SkipBack, Terminal, Upload } from 'lucide-react';

type LyricLine = { text: string; color: string; delay: number };

const demoLines: LyricLine[] = [
  { text: 'Kabhi jo baadal barse…', color: 'mint', delay: 0 },
  { text: 'Main dekhoon tujhe aankhein bharke…', color: 'rose', delay: 2.8 },
  { text: 'Tu lage mujhe pehli baarish ki dua.', color: 'cream', delay: 6.2 },
];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return minutes + ':' + String(remainder).padStart(2, '0');
}

export default function App() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const dragDepthRef = useRef(0);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [mode, setMode] = useState<'demo' | 'audio'>('demo');
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(55);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioName, setAudioName] = useState('No audio selected');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState('');
  const previewEnd = demoLines[demoLines.length - 1].delay + Array.from(demoLines[demoLines.length - 1].text).length * typingSpeed / 1000 + 1.1;

  // Release the previous local object URL when a new file replaces it or the app unmounts.
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // While audio plays, sample its real currentTime each animation frame for smooth lyric reveal.
  useEffect(() => {
    if (!audioPlaying) return;
    let frame = 0;
    const syncFrame = () => {
      const audio = audioRef.current;
      if (!audio) return;
      setAudioTime(audio.currentTime);
      if (!audio.paused && !audio.ended) frame = window.requestAnimationFrame(syncFrame);
    };
    frame = window.requestAnimationFrame(syncFrame);
    return () => window.cancelAnimationFrame(frame);
  }, [audioPlaying]);

  // The standalone demo keeps its own monotonic-clock animation.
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
    audioRef.current?.pause();
    setAudioPlaying(false);
    setMode('demo');
    setElapsed(0);
    setStartedAt(performance.now());
    setPlaying(true);
  }

  function resetDemo() {
    setPlaying(false);
    setElapsed(0);
  }

  function chooseAudioFile(file?: File) {
    if (!file) return;
    if (file.type && !file.type.startsWith('audio/')) {
      setAudioError('That file does not appear to be an audio file. Choose an audio file and try again.');
      return;
    }
    audioRef.current?.pause();
    setAudioPlaying(false);
    setAudioTime(0);
    setAudioDuration(0);
    setAudioError('');
    setAudioLoading(true);
    setAudioName(file.name);
    setAudioUrl(URL.createObjectURL(file));
    setMode('audio');
    setPlaying(false);
  }

  function handleAudioInput(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    chooseAudioFile(file);
  }

  function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current += 1;
    if (event.dataTransfer.types.includes('Files')) setIsDraggingFile(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDraggingFile(false);
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.types.includes('Files')) event.dataTransfer.dropEffect = 'copy';
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (event.dataTransfer.files.length > 1) {
      setAudioError('Please drop one audio file at a time.');
      return;
    }
    chooseAudioFile(file);
  }

  async function toggleAudio() {
    const audio = audioRef.current;
    if (!audio || !audioUrl) {
      setAudioError('Choose a song from your device before pressing play.');
      return;
    }
    if (audio.paused) {
      setAudioError('');
      try {
        await audio.play();
      } catch {
        setAudioError('Playback could not start. Try selecting the audio file again or use a supported format.');
        setAudioPlaying(false);
      }
    } else {
      audio.pause();
    }
  }

  function restartAudio() {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    audio.currentTime = 0;
    setAudioTime(0);
  }

  function seekAudio(value: number) {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = value;
    setAudioTime(value);
  }

  const typedLines = demoLines.map((line) => {
    const characters = Array.from(line.text);
    const lineElapsed = Math.max(0, elapsed - line.delay);
    const count = Math.min(characters.length, Math.floor((lineElapsed * 1000) / typingSpeed) + (lineElapsed > 0 ? 1 : 0));
    return { ...line, visibleText: characters.slice(0, count).join(''), complete: count >= characters.length };
  });

  // Audio lyrics are derived from audio.currentTime, so pause and seeking never drift.
  const audioTypedLines = demoLines.map((line) => {
    const characters = Array.from(line.text);
    const lineElapsed = Math.max(0, audioTime - line.delay);
    const count = Math.min(characters.length, Math.floor((lineElapsed * 1000) / typingSpeed) + (lineElapsed > 0 ? 1 : 0));
    return { ...line, visibleText: characters.slice(0, count).join(''), complete: count >= characters.length };
  });

  const displayLines = mode === 'demo' ? typedLines : audioTypedLines;
  const visibleCount = displayLines.filter((line) => line.visibleText.length > 0).length;
  const finished = mode === 'demo' && !playing && elapsed >= previewEnd;
  const audioFinished = mode === 'audio' && audioDuration > 0 && audioTime >= audioDuration && !audioPlaying;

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
          <span className="window-tag">{mode === 'audio' ? 'AUDIO SYNC' : 'LIVE PREVIEW'}</span>
        </div>
        <div className="terminal">
          <div className="terminal-meta"><span><Terminal size={14} /> terminal — zsh</span><span>UTF-8&nbsp; • &nbsp;LOVE MODE</span></div>
          <div className="prompt"><span>➜</span> <strong>~</strong> {mode === 'audio' ? 'play love.audio' : 'run love.exe'}</div>
          <div className="output" aria-live="polite" aria-label="Animated lyric preview">
            <p className="comment"># some feelings deserve their own soundtrack</p>
            {displayLines.map((line, index) => line.visibleText.length > 0 && (
              <p className={`lyric ${line.color}`} key={line.text}>
                <span className="line-number">0{index + 1}</span>{line.visibleText}
                {!line.complete && ((mode === 'demo' && playing) || (mode === 'audio' && audioPlaying)) && <span className="inline-cursor" />}
              </p>
            ))}
            {mode === 'demo' && playing && <span className="cursor" />}
            {mode === 'demo' && !playing && elapsed === 0 && <p className="waiting">Waiting for your first line<span className="blink">_</span></p>}
            {mode === 'audio' && !audioUrl && <p className="waiting">Choose a local audio file to begin<span className="blink">_</span></p>}
            {mode === 'audio' && audioUrl && audioTime === 0 && !audioPlaying && <p className="waiting">Audio loaded — press play when ready<span className="blink">_</span></p>}
            {finished && <p className="complete">✓ end of preview — still thinking of you.</p>}
            {audioFinished && <p className="complete">✓ playback complete — thanks for listening.</p>}
          </div>
          <div className="terminal-footer"><span><i /> {mode === 'demo' ? (playing ? 'TYPING' : finished ? 'COMPLETE' : 'READY') : (audioLoading ? 'LOADING AUDIO' : audioPlaying ? 'PLAYING' : audioFinished ? 'COMPLETE' : audioUrl ? 'PAUSED' : 'READY')}</span><span>Ln {visibleCount + 1}, Col 1</span></div>
        </div>

        <div className="mode-switch" role="group" aria-label="Preview mode">
          <button className={mode === 'demo' ? 'mode-active' : ''} onClick={() => { audioRef.current?.pause(); setAudioPlaying(false); setMode('demo'); }}>Typewriter demo</button>
          <button className={mode === 'audio' ? 'mode-active' : ''} onClick={() => { setPlaying(false); setMode('audio'); }}>Audio sync</button>
        </div>

        {mode === 'demo' ? (
          <div className="controls">
            <button className="primary" onClick={startDemo}><Play size={15} fill="currentColor" /> {elapsed > 0 && !playing ? 'Replay animation' : 'Run preview'}</button>
            <button className="icon-button" onClick={resetDemo} aria-label="Reset preview"><RotateCcw size={16} /></button>
          </div>
        ) : (
          <div className="audio-controls">
            <div className="audio-buttons">
              <button className="icon-button" onClick={restartAudio} aria-label="Restart song" disabled={!audioUrl}><SkipBack size={16} /></button>
              <button className="primary" onClick={toggleAudio} disabled={!audioUrl || audioLoading}>
                {audioPlaying ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                {audioPlaying ? 'Pause' : 'Play song'}
              </button>
              <button className="icon-button" onClick={() => { if (audioRef.current) audioRef.current.pause(); }} aria-label="Pause song" disabled={!audioPlaying}><Pause size={16} /></button>
            </div>
            <div className="timeline">
              <input aria-label="Seek through song" type="range" min="0" max={audioDuration || 0} step="0.1" value={Math.min(audioTime, audioDuration || 0)} onChange={(event) => seekAudio(Number(event.target.value))} disabled={!audioUrl || audioDuration <= 0} />
              <div className="time-labels"><span>{formatTime(audioTime)}</span><span>{formatTime(audioDuration)}</span></div>
            </div>
          </div>
        )}

        <div
          className={`audio-dropzone${isDraggingFile ? ' is-dragging' : ''}${audioUrl ? ' has-audio' : ''}`}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="dropzone-main">
            <span className="dropzone-icon"><Upload size={18} /></span>
            <div className="dropzone-copy">
              <strong>{isDraggingFile ? 'Drop your song here' : audioUrl ? 'Song ready to play' : 'Drop an audio file here'}</strong>
              <span>{audioUrl ? audioName : 'Drag and drop, or choose a file from your device'}</span>
            </div>
            <label className="upload">{audioUrl ? 'Change song' : 'Browse files'}<input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac" onChange={handleAudioInput} /></label>
          </div>
          <p className="dropzone-hint">AUDIO FILES · MP3, WAV, M4A, OGG AND OTHER BROWSER-SUPPORTED FORMATS</p>
        </div>
        {audioError && <p className="audio-error" role="alert">{audioError}</p>}
        {mode === 'audio' && <p className="timestamp-note">Sample lyric timestamps are built into this preview. Custom lyrics and timestamp editing are planned for Phase 4.</p>}

        <div className="speed-control">
          <label htmlFor="typing-speed">TYPE SPEED</label>
          <span className="speed-hint">SLOWER</span>
          <input id="typing-speed" type="range" min="20" max="120" step="5" value={140 - typingSpeed} onChange={(event) => setTypingSpeed(140 - Number(event.target.value))} aria-label="Typing speed, move right for faster typing" />
          <span className="speed-hint">FASTER</span>
          <output>{typingSpeed} ms / char</output>
        </div>
        <audio
          ref={audioRef}
          src={audioUrl || undefined}
          preload="metadata"
          onLoadStart={() => setAudioLoading(true)}
          onLoadedMetadata={(event) => {
            const duration = event.currentTarget.duration;
            setAudioDuration(Number.isFinite(duration) ? duration : 0);
            setAudioLoading(false);
            setAudioError('');
          }}
          onDurationChange={(event) => {
            const duration = event.currentTarget.duration;
            if (Number.isFinite(duration)) setAudioDuration(duration);
          }}
          onTimeUpdate={(event) => setAudioTime(event.currentTarget.currentTime)}
          onPlay={() => { setAudioPlaying(true); setAudioError(''); }}
          onPause={() => setAudioPlaying(false)}
          onEnded={() => { setAudioPlaying(false); setAudioTime(audioRef.current?.duration || audioTime); }}
          onError={() => {
            setAudioLoading(false);
            setAudioPlaying(false);
            setAudioError('This audio file could not be played by your browser. Try MP3, WAV, or another supported audio format.');
          }}
        />
      </section>

      <footer className="footer"><span><Heart size={13} /> Made with feeling by AKVERSE</span><span>v0.3.0 · AUDIO ENGINE</span></footer>
    </main>
  );
}