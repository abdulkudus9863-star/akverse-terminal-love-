# AKVERSE TERMINAL LOVE

A browser-based lyric animation studio with a terminal-inspired interface. The app runs locally in the browser and does not upload selected audio files to a server.

## Stack
- React + TypeScript + Vite
- Tailwind CSS
- HTML5 Audio API for local playback and timeline synchronization

## Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Current features
- Responsive terminal-inspired lyric preview
- Character-by-character typewriter demo with adjustable speed
- Local audio file selection using drag-and-drop or the browser's file picker
- Play, pause, restart, and seek controls for selected audio
- Lyrics Studio for pasting and editing custom lyric lines
- Per-line timestamps in seconds, with a Set action to capture the current playback time
- LRC lyric import and export
- Browser-local lyric saving per selected audio file identity
- Lyric reveal synchronized to the audio element's actual playback time
- Audio files remain on the user's device; no upload or account is required

## Roadmap
1. Foundation and responsive terminal interface — complete
2. Typewriter animation engine — complete
3. Local audio playback and timeline synchronization — complete
4. Custom lyrics, timestamps, and LRC import/export — implemented; user testing in progress
5. Accessibility, mobile polish, and release checks

## Audio and lyric notes
The app does not automatically transcribe or identify song lyrics from an audio upload. Add the correct lyrics in Lyrics Studio, set each line's timestamp, or import an LRC file. Audio playback uses the browser's native HTML5 Audio API and supports formats available in the user's browser. Selected audio files are represented by temporary local object URLs and are not sent to a server. Lyrics are saved in browser storage, associated with the selected file's name, size, and last-modified time.
