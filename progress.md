# Mandarin implementation log

Updated 2026-12-26. This file is the handoff for future sessions.

## Goal

Free iPhone Home Screen app for an English-speaking learner with some Mandarin. Simplified Chinese, Mainland pronunciation, balanced skills, guided 15-minute routine. Offline-first, on-device history, static GitHub Pages hosting. No paid services, analytics, external AI or accounts in the app.

## Milestones

- [x] Foundation. React, TypeScript, Vite, Tailwind, responsive tab shell, Dexie, PWA.
- [x] Learning engine. Placement, 1,020 core words, 60 lessons, FSRS, adaptive daily sessions.
- [x] Practice. Local audio, recording, handwriting, grammar, varied exercises.
- [x] Content. Dictionary, 60 grammar points, 30 dialogues, 20 graded stories, custom vocabulary.
- [x] Release. Progress, backups, accessibility basics, automated tests, desktop and mobile WebKit offline checks, GitHub Pages and installation guide.

## Resume here

**Editorial redesign**. All five tabs retain their original routes and study modes. Today opens on daily practice, with a featured story and dialogue available by touch, arrow keys and buttons. Learn highlights the current lesson and selected readings. Practice pairs large Chinese labels with English. The Library has six course collections and full dictionary search. Progress includes a selectable 28-day calendar. The scheduler, course data, backup schema, IndexedDB and hosting are unchanged.

**Published**. [GitHub Pages run 51861255653](https://github.com/tanglaoshi-gith/ming/actions/runs/51861255653) deployed [release 1f91f32](https://github.com/tanglaoshi-gith/ming/commit/1f91f32edb7b9341f2a68abfe930c6efc7fc81ff). Its offline cache d943cfdd4aabb6 matches the local production build. A temporary Chrome profile began a session on d868ab1 with cache 3dc6871ee01c5f. After the update, the new cover loaded offline and the same session resumed at question 2 of 31. Installed copies may need a second launch while online. Keep the existing installation and storage.

**Design files**. src/Features.tsx contains Today's manual carousel and reading links. src/styles.css sets shared typography, light and dark colours, controls and study sheets. src/today.css and src/study.css cover the home page and the remaining views. The [five locally cached WebP images and their prompts](src/art/README.md) include a separate phone composition. The [910-glyph Chinese display font](src/type/README.md) is a static subset of Noto Serif SC. Regenerate it when new course text needs new characters. The five photos and font total under 800 kB. No new runtime services or packages.

Node 24 and npm 12. Git remote is tanglaoshi-gith/ming on GitHub, main branch. Dependencies installed and locked. MDBG CC-CEDICT snapshot in content/cedict.gz (2026-12-25, CC BY-SA 4.0). Original sources in content/ validated by node scripts/prepare.mjs. Generated content and local stroke data are ignored by Git and regenerated on build. src/model.ts contains the scheduler and daily planner. src/store.ts handles local storage and imports.

**Site** [Ming](https://tanglaoshi-gith.github.io/ming/) via GitHub Pages. The initial design is preserved at bb337e5. The workflow at .github/workflows/pages.yml rebuilds and publishes on main. The source and study content are public. Keep personal backups out of Git. The README includes iPhone setup, the QR code and local build instructions.

**Verified** on 2026-12-26

- npm test passed all five tests for course integrity, scheduling, placement, search, backup and persistence. 236 additional translated sentences and 60 correction examples are included. The build verifies example coverage for all 1,020 words and stroke data for all 866 course characters.
- npm run build and the stricter TypeScript unused-symbol check passed. The local Ming-iPhone.zip contains only the built site, is excluded from Git, and must be rebuilt from dist if the app changes.
- npm run test:browser covers desktop Chrome and Playwright WebKit in an iPhone-sized viewport. The 14 checks include keyboard browsing, pronunciation feedback with a simulated local voice, collections, calendar, expandable help, offline photography and fonts, 320–1360px widths, dark mode, placement, offline reload and resume, offline dictionary, a drawn stroke, short session, backup restore, stories, lessons, branching dialogues and custom cards. In PowerShell, set `$env:MING_LIVE='1'` for live tests. Omit it for a local preview.
- All 14 browser checks passed locally and again on the published release. The local ZIP passed its integrity check with 26 site files. Reviewed light and dark screenshots at phone, tablet and desktop sizes. Checked the mobile featured stories and dialogues with simulated touch input. Normal and slow playback, pinyin and English fit on one row in the 320px dialogue view.
- A temporary axe-core 4.12 scan found no violations in 30 sampled views across desktop Chrome and mobile WebKit. Each browser covered all five tabs and Settings in both themes, a light flashcard, a dark story and a dark dialogue. Manual iOS checks remain below.
- Session.tsx waits for the local write before showing the next question. The completion count, answer and resume position are written together. Immediate offline reload and resume passed three consecutive runs per browser after this change.
- Fixed backup validation for FSRS computed fields and service worker cache matching with different Origin headers.

**Next checks**

1. Use a physical iPhone to check Home Screen standalone mode, airplane mode after Ready offline, local Mandarin voice availability, microphone permissions and recording playback. These depend on hardware and iOS settings. A text fallback is implemented and speech is self-rated.
2. Check teaching content with a fluent reviewer, especially generated pinyin, word boundaries in readings and alternate word orders. The build checks data consistency, not linguistic accuracy. The placement estimate is informal.
3. Before changing course indices or stored profile fields, plan compatibility for existing devices and backups. Never wipe user progress on app upgrade.
