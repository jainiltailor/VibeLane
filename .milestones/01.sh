commit "chore: set up Expo web project with TypeScript and Jest" \
  .gitattributes .gitignore .milestones app.json assets/icon.png assets/favicon.png assets/fonts \
  package.json package-lock.json tsconfig.json public/index.html
commit "feat: add core types, regions, road states and theme" \
  src/types src/constants/regions.ts src/constants/road-states.ts src/constants/theme.ts \
  __tests__/regions.test.ts __tests__/road-states.test.ts
commit "feat: save driver preferences on the device" \
  src/storage src/context/preferences.tsx __tests__/preferences.test.ts
commit "feat: add welcome screen with local road signs and TV remote support" \
  src/platform/arrow-keys.ts __tests__/arrow-keys.test.ts \
  src/components/Tappable.tsx src/components/Button.tsx src/components/RoadSign.tsx \
  src/app/_layout.tsx src/app/index.tsx
