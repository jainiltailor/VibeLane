commit "feat: work out the road state from speed" \
  src/engine/traffic.ts __tests__/traffic.test.ts
commit "feat: read speed from GPS" \
  src/engine/gps-speed.ts src/platform/gps.ts __tests__/gps-speed.test.ts
commit "feat: add traffic engine hook with speed simulator and Vibe Lock" \
  src/hooks/useFreeTrafficEngine.ts src/context/traffic.tsx
