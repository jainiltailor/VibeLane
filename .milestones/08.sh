commit "fix: make playback and song import reliable on iPhone" \
  src/engine/music-engine.ts src/platform/audio-deck.ts src/platform/pick-files.ts src/platform/read-song.ts \
  src/platform/song-store.ts
commit "feat: suggest adding to the Home Screen before importing on iPhone" \
  .milestones/08.sh src/platform/home-screen.ts "src/app/(main)/library.tsx"
