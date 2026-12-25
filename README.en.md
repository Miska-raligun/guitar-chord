# Guitar Chord Practice

**🎸 Live demo: [guitar.anonfs.site](https://guitar.anonfs.site)** — open and play, nothing to install.

[中文](README.md) · Sister tool: [gp-maker](https://github.com/Miska-raligun/gp-maker) (audio → Guitar Pro tab)

A guitar toolkit that runs entirely in your browser. No install, no backend, works offline (PWA).
Strum into your microphone and it tells you the chord; practice chord changes, explore the fretboard, and arrange progressions — all on one page.

![Chord browser](docs/screenshots/guitar-browse.png)

## Features

- **Chord recognition**: microphone → FFT chroma → cosine matching, top-3 candidates with confidence. All local, no audio service.
- **Chord browser**: search `Am7`, `F#m7b5`, `G/B`… 12 roots × 60+ chord types, standard fingerings, multiple positions, rhythm patterns with playback.
- **Change trainer**: metronome-driven random chord switching with best-score tracking.
- **Fretboard explorer**: 6 strings × 25 frets, scale highlighting by key, tap any cell to hear it.
- **Arranger**: up to 64 bars, melody track, strumming patterns, capo, A–B loop, gradual tempo-up; export WAV / MIDI / text tab / JSON; share a whole arrangement as a URL.
- **AI compose**: generate a progression from a style prompt via any OpenAI-compatible or Anthropic API (your own key).

## Run locally

```bash
npm install
npm run dev
```

## Tech

React + TypeScript + Vite, Web Audio API, Karplus-Strong string synthesis, PWA offline support.
