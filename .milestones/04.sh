commit "feat: choose songs by road, language and mood" \
  src/engine/select-track.ts __tests__/select-track.test.ts
commit "feat: add music engine with crossfade and song-finish rule" \
  src/engine/music-engine.ts src/platform/audio-deck.ts src/platform/media-session.ts \
  src/hooks/useAdaptiveMusicEngine.ts __tests__/music-engine.test.ts
commit "feat: add nine original built-in tracks" \
  tools assets/music src/constants/free-tracks.ts
