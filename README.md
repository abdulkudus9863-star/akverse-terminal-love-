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
- AI-powered lyric transcription with timestamped segments via Vercel AI Gateway
- LRC lyric import and export
- Browser-local lyric saving per selected audio file identity
- Lyric reveal synchronized to the audio element's actual playback time
- Manual playback keeps audio local to the browser; optional AI transcription securely sends the selected audio to the Vercel AI Gateway transcription service
- Automatic timestamped transcription using Microsoft MAI-Transcribe 2.5 through Vercel AI Gateway

## Roadmap
1. Foundation and responsive terminal interface — complete
2. Typewriter animation engine — complete
3. Local audio playback and timeline synchronization — complete
4. Custom lyrics, timestamps, and LRC import/export — implemented
5. AI transcription endpoint and Lyrics Studio integration — implemented; provider/audio testing in progress
6. Accessibility, mobile polish, and release checks

## Audio and lyric notes
The app offers optional automatic transcription from Lyrics Studio. The selected audio is sent to a same-origin Vercel serverless function, which calls Microsoft MAI-Transcribe 2.5 through Vercel AI Gateway; the app receives transcript text and timestamped segments. The model is speech-to-text, not a dedicated singing/lyrics recogniser, so users should review and correct sung words and timings. Automatic transcription currently accepts files up to 2.8 MB. Manual playback uses the browser's HTML5 Audio API. Lyrics remain saved in browser storage per selected file identity.
