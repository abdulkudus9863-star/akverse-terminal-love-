import { useEffect, useRef, useState } from 'react';
import { Heart, Pause, Play, RotateCcw, SkipBack, Terminal, Upload } from 'lucide-react';
import CodeStudio from './CodeStudio';

type LyricLine = { text: string; color: string; delay: number };
type TimedLyric = { id: string; text: string; time: number; color: string };
const LYRIC_STORAGE_KEY = 'akverse-terminal-love-lyrics-v1';
const lyricColors = ['mint', 'rose', 'cream'];
function readSavedLyrics(trackKey: string): TimedLyric[] {
  try {
    const saved = JSON.parse(localStorage.getItem(LYRIC_STORAGE_KEY) || '{}') as Record<string, TimedLyric[]>;
    return Array.isArray(saved[trackKey]) ? saved[trackKey] : [];
  } catch { return []; }
}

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
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const transcriptionAbortRef = useRef<AbortController | null>(null);
  const [audioName, setAudioName] = useState('No audio selected');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [audioTrackKey, setAudioTrackKey] = useState(() => localStorage.getItem('akverse-terminal-love-current-track') || '');
  const [customLyrics, setCustomLyrics] = useState<TimedLyric[]>(() => {
    const key = localStorage.getItem('akverse-terminal-love-current-track') || '';
    return key ? readSavedLyrics(key) : [];
  });
  const [lyricsDraft, setLyricsDraft] = useState('');
  const [lyricsMessage, setLyricsMessage] = useState('');
  const [showLyricsEditor, setShowLyricsEditor] = useState(true);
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

  useEffect(() => {
    if (!audioTrackKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(LYRIC_STORAGE_KEY) || '{}') as Record<string, TimedLyric[]>;
      saved[audioTrackKey] = customLyrics;
      localStorage.setItem(LYRIC_STORAGE_KEY, JSON.stringify(saved));
      localStorage.setItem('akverse-terminal-love-current-track', audioTrackKey);
    } catch {
      setLyricsMessage('Could not save lyrics in this browser. Export an LRC backup instead.');
    }
  }, [customLyrics, audioTrackKey]);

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
    transcriptionAbortRef.current?.abort();
    transcriptionAbortRef.current = null;
    setIsTranscribing(false);
    setAudioFile(file);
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
    const trackKey = [file.name, file.size, file.lastModified].join(':');
    setAudioTrackKey(trackKey);
    setCustomLyrics(readSavedLyrics(trackKey));
    setLyricsMessage('');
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

  function createLyricsFromDraft() {
    const lines = lyricsDraft.split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
    if (!lines.length) {
      setLyricsMessage('Paste or type at least one lyric line first.');
      return;
    }
    setCustomLyrics(lines.map((text, index) => ({
      id: 'lyric-' + Date.now() + '-' + index + '-' + Math.random().toString(36).slice(2, 7),
      text,
      time: index * 3,
      color: lyricColors[index % lyricColors.length],
    })));
    setLyricsMessage(lines.length + ' lyric lines added. Adjust their timestamps to match your song.');
    setLyricsDraft('');
  }

  function updateLyric(id: string, changes: Partial<TimedLyric>) {
    setCustomLyrics((current) => current.map((line) => line.id === id ? { ...line, ...changes } : line));
  }

  function addLyricLine() {
    const lastTime = customLyrics.reduce((max, line) => Math.max(max, line.time), 0);
    setCustomLyrics((current) => [...current, {
      id: 'lyric-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      text: '',
      time: current.length ? lastTime + 3 : 0,
      color: lyricColors[current.length % lyricColors.length],
    }]);
  }

  function importLrc(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed: TimedLyric[] = [];
      String(reader.result || '').split(/\r?\n/).forEach((row, index) => {
        const match = row.match(/^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\](.*)$/);
        if (!match || !match[3].trim()) return;
        const time = Number(match[1]) * 60 + Number(match[2]);
        parsed.push({
          id: 'lrc-' + Date.now() + '-' + index,
          text: match[3].trim(),
          time,
          color: lyricColors[parsed.length % lyricColors.length],
        });
      });
      if (!parsed.length) {
        setLyricsMessage('No timestamped lyric lines found. Check that the file uses standard LRC format.');
        return;
      }
      setCustomLyrics(parsed.sort((a, b) => a.time - b.time));
      setLyricsMessage('Imported ' + parsed.length + ' timestamped lines.');
    };
    reader.onerror = () => setLyricsMessage('Could not read that LRC file.');
    reader.readAsText(file);
  }

  function exportLrc() {
    if (!customLyrics.length) {
      setLyricsMessage('Add lyrics before exporting an LRC file.');
      return;
    }
    const content = [...customLyrics].sort((a, b) => a.time - b.time).map((line) => {
      const minutes = Math.floor(line.time / 60);
      const seconds = (line.time % 60).toFixed(2).padStart(5, '0');
      return '[' + String(minutes).padStart(2, '0') + ':' + seconds + ']' + line.text;
    }).join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = (audioName.replace(/\.[^.]+$/, '') || 'lyrics') + '.lrc';
    anchor.click();
    URL.revokeObjectURL(url);
    setLyricsMessage('LRC lyrics exported.');
  }

  async function transcribeAudio() {
    if (!audioFile) {
      setLyricsMessage('Choose a song before starting automatic transcription.');
      return;
    }
    if (audioFile.size > 2_800_000) {
      setLyricsMessage('This version supports audio files up to 2.8 MB for automatic transcription. Your song can still play normally.');
      return;
    }
    if (customLyrics.length && !window.confirm('Replace the current lyric lines with the automatic transcript? You can export your current lyrics first.')) return;

    const controller = new AbortController();
    transcriptionAbortRef.current?.abort();
    transcriptionAbortRef.current = controller;
    setIsTranscribing(true);
    setLyricsMessage('Preparing audio for automatic recognition…');
    try {
      const bytes = new Uint8Array(await audioFile.arrayBuffer());
      let binary = '';
      const chunkSize = 0x8000;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
      }
      const audioBase64 = btoa(binary);
      setLyricsMessage('Recognising vocals and generating timestamps…');
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: audioFile.type || 'audio/mpeg',
          fileName: audioFile.name,
        }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Automatic transcription failed. Please try again.');
      const segments = Array.isArray(result.segments) ? result.segments : [];
      const parsed: TimedLyric[] = segments
        .filter((segment: { text?: unknown; startSecond?: unknown }) => typeof segment.text === 'string' && segment.text.trim() && Number.isFinite(Number(segment.startSecond)))
        .map((segment: { text: string; startSecond: number }, index: number) => ({
          id: 'auto-' + Date.now() + '-' + index,
          text: segment.text.trim(),
          time: Math.max(0, Number(segment.startSecond)),
          color: lyricColors[index % lyricColors.length],
        }))
        .sort((a: TimedLyric, b: TimedLyric) => a.time - b.time);
      if (!parsed.length) {
        if (typeof result.text === 'string' && result.text.trim()) setLyricsDraft(result.text.trim());
        setLyricsMessage('Transcript received, but timestamped segments were unavailable. The recognised text is in the draft box; add line timings before playback.');
        return;
      }
      setCustomLyrics(parsed);
      setLyricsDraft('');
      const language = typeof result.language === 'string' ? ' · language: ' + result.language.toUpperCase() : '';
      setLyricsMessage('Recognised ' + parsed.length + ' timestamped segments' + language + '. Review the words and timings before exporting.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setLyricsMessage(error instanceof Error ? error.message : 'Automatic transcription failed. Please try again.');
    } finally {
      if (transcriptionAbortRef.current === controller) {
        transcriptionAbortRef.current = null;
        setIsTranscribing(false);
      }
    }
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

  // Custom lyrics are driven by the real audio clock. Seeking recalculates visible lines immediately.
  const audioTypedLines = customLyrics
    .filter((line) => audioTime >= line.time)
    .map((line) => {
      const characters = Array.from(line.text);
      const lineElapsed = Math.max(0, audioTime - line.time);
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
            {mode === 'audio' && audioUrl && customLyrics.length === 0 && <p className="waiting">Add your song lyrics in Lyrics Studio below<span className="blink">_</span></p>}
            {mode === 'audio' && audioUrl && customLyrics.length > 0 && audioTime === 0 && !audioPlaying && <p className="waiting">Lyrics ready — press play when ready<span className="blink">_</span></p>}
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
        {mode === 'audio' && (
          <section className="lyrics-studio" aria-label="Lyrics Studio">
            <div className="lyrics-studio-head">
              <div>
                <span className="studio-kicker">AUDIO-LINKED LYRICS</span>
                <h2>Lyrics Studio</h2>
                <p>Paste your lyrics, then set each line to the correct moment in your song.</p>
              </div>
              <button className="editor-toggle" onClick={() => setShowLyricsEditor((value) => !value)}>{showLyricsEditor ? 'Collapse' : 'Open editor'}</button>
            </div>
            {showLyricsEditor && (
              <>
                <label className="lyrics-draft-label" htmlFor="lyrics-draft">PASTE LYRICS · ONE LINE PER ROW</label>
                <textarea id="lyrics-draft" className="lyrics-draft" value={lyricsDraft} onChange={(event) => setLyricsDraft(event.target.value)} placeholder={'Paste your song lyrics here...\nPut each lyric line on a new row.'} rows={4} />
                <div className="lyrics-toolbar">
                  <button className="studio-action primary-action" onClick={createLyricsFromDraft}>Create lyric lines</button>
                  <button className="studio-action" onClick={transcribeAudio} disabled={!audioFile || isTranscribing}>{isTranscribing ? 'Recognising…' : 'Transcribe song with AI'}</button>
                  <label className="studio-action">Import .LRC<input type="file" accept=".lrc,text/plain" onChange={importLrc} /></label>
                  <button className="studio-action" onClick={exportLrc}>Export .LRC</button>
                </div>
                <p className="transcription-note">AI transcription sends this audio file securely to the transcription service. Sung words may need correction. Maximum file size: 2.8 MB.</p>
                <div className="lyrics-list-head"><span>LYRIC LINE</span><span>TIME (SEC)</span><span>ACTION</span></div>
                <div className="lyrics-list">
                  {customLyrics.map((line, index) => (
                    <div className="lyrics-row" key={line.id}>
                      <div className="lyrics-row-text">
                        <span className="lyrics-index">{String(index + 1).padStart(2, '0')}</span>
                        <input aria-label={'Lyric line ' + (index + 1)} value={line.text} onChange={(event) => updateLyric(line.id, { text: event.target.value })} placeholder="Enter lyric line" />
                      </div>
                      <input className="lyric-time-input" aria-label={'Timestamp for line ' + (index + 1) + ' in seconds'} type="number" min="0" step="0.01" value={line.time} onChange={(event) => updateLyric(line.id, { time: Math.max(0, Number(event.target.value) || 0) })} />
                      <div className="lyrics-row-actions">
                        <button title="Set to current song time" aria-label={'Set timestamp for line ' + (index + 1) + ' to current song time'} onClick={() => updateLyric(line.id, { time: Number(audioRef.current?.currentTime || 0) })}>Set</button>
                        <button title="Delete lyric line" aria-label={'Delete lyric line ' + (index + 1)} onClick={() => setCustomLyrics((current) => current.filter((item) => item.id !== line.id))}>×</button>
                      </div>
                    </div>
                  ))}
                  {customLyrics.length === 0 && <p className="lyrics-empty">No custom lyrics yet. Paste lyrics above or import an LRC file.</p>}
                </div>
                <button className="add-lyric-button" onClick={addLyricLine}>+ Add lyric line</button>
                {lyricsMessage && <p className="lyrics-message" role="status">{lyricsMessage}</p>}
              </>
            )}
            {!showLyricsEditor && <p className="lyrics-collapsed">{customLyrics.length} lyric lines saved for this audio file.</p>}
          </section>
        )}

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

      <CodeStudio />
      <footer className="footer"><span><Heart size={13} /> Made with feeling by AKVERSE</span><span>v0.3.0 · AUDIO ENGINE</span></footer>
    </main>
  );
}