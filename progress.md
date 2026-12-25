# Mandarin implementation log

Updated 2026-12-25. This file is the handoff for future sessions.

## Goal

Free iPhone Home Screen app for an English-speaking learner with some Mandarin. Simplified Chinese, Mainland pronunciation, balanced skills, guided 15-minute routine. Offline-first, on-device history, static GitHub Pages hosting. No paid services, analytics, external AI or accounts in the app.

## Milestones

- [x] Foundation. React, TypeScript, Vite, Tailwind, responsive tab shell, Dexie, PWA.
- [x] Learning engine. Placement, 1,020 core words, 60 lessons, FSRS, adaptive daily sessions.
- [x] Practice. Local audio, recording, handwriting, grammar, varied exercises.
- [x] Content. Dictionary, 60 grammar points, 30 dialogues, 20 graded stories, custom vocabulary.
- [ ] Release. Progress, backups, accessibility, tests, offline verification, deployment configuration and instructions.

## Resume here

Node 24 and npm 12. Git remote is tanglaoshi-gith/ming on GitHub, main branch. Dependencies installed and locked. MDBG CC-CEDICT snapshot in content/cedict.gz (2026-12-25, CC BY-SA 4.0). Original sources in content/ validated by node scripts/prepare.mjs. Generated content and local stroke data are ignored by Git and regenerated on build. src/model.ts contains the scheduler and daily planner. src/store.ts handles local storage and imports.

First production checks passed. Five automated logic tests plus four browser flows each in desktop Chrome and mobile-sized WebKit, including offline reload and actual handwriting input. Fixed backup validation for FSRS computed fields and cache matching with different Origin headers. Added 60 correction examples and 236 supplementary example sentences. Every course word has example text. Next, enable GitHub Pages with the workflow in .github/workflows/pages.yml and verify the live site. A physical iPhone check is still needed for Home Screen, voices and microphone. See README.md.
