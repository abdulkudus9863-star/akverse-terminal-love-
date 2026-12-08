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
- Lyric reveal synchronized to the audio element's current playback time
- Audio files remain on the user's device; no upload or account is required

## Roadmap
1. Foundation and responsive terminal interface — complete
2. Typewriter animation engine — complete
3. Local audio playback and timeline synchronization — implemented; verification in progress
4. Lyrics editor, custom timestamps, and styling controls
5. Accessibility, mobile polish, and release checks

## Audio and lyric notes
Audio playback uses the browser's native HTML5 Audio API and supports formats available in the user's browser. The current audio-sync preview uses sample lyric lines with illustrative timestamps. Custom lyric text and timestamp editing are planned for Phase 4. Selected audio files are represented by temporary local object URLs and are not sent to a server.
