# Mandarin implementation log

Updated 2026-12-25. This file is the handoff for future sessions.

## Goal

Free iPhone Home Screen app for an English-speaking learner with some Mandarin. Simplified Chinese, Mainland pronunciation, balanced skills, guided 15-minute routine. Offline-first, on-device history, static GitHub Pages hosting. No paid services, analytics, external AI or accounts in the app.

## Milestones

- [x] Foundation. React, TypeScript, Vite, Tailwind, responsive tab shell, Dexie, PWA.
- [x] Learning engine. Placement, 1,020 core words, 60 lessons, FSRS, adaptive daily sessions.
- [x] Practice. Local audio, recording, handwriting, grammar, varied exercises.
- [x] Content. Dictionary, 60 grammar points, 30 dialogues, 20 graded stories, custom vocabulary.
- [x] Release. Progress, backups, accessibility basics, automated tests, desktop and mobile WebKit offline checks, GitHub Pages and installation guide.

## Resume here

**Minimal interface d868ab1 is live.** Today pairs muted alpine artwork with bundled Newsreader headings, a single session action, text tabs and four labelled, monochrome SVG shortcuts. The flame counter and glossy shortcut sheet are gone. Streaks remain in Progress. Setup help and credits expand in Settings. Copy was shortened across all tabs and study sheets. The course, review engine, storage format, URL and free hosting are unchanged. The previous alpine release was eaf6971.

**Published** [GitHub Pages run 51797044284](https://github.com/tanglaoshi-gith/ming/actions/runs/51797044284) succeeded. All five logic tests passed. All ten browser checks passed locally and again on the live site. In a separate temporary Chrome profile, a session started on the previous release resumed offline at question 2 of 31 after the live update. The new offline cache version is 3dc6871ee01c5f. The local site ZIP was rebuilt and verified. Installed copies may need a second launch while online. Keep the existing installation and storage. The next verification is the physical iPhone check below.

Node 24 and npm 12. Git remote is tanglaoshi-gith/ming on GitHub, main branch. Dependencies installed and locked. MDBG CC-CEDICT snapshot in content/cedict.gz (2026-12-25, CC BY-SA 4.0). Original sources in content/ validated by node scripts/prepare.mjs. Generated content and local stroke data are ignored by Git and regenerated on build. src/model.ts contains the scheduler and daily planner. src/store.ts handles local storage and imports.

**Site** [Ming](https://tanglaoshi-gith.github.io/ming/) via GitHub Pages. The initial design is preserved at bb337e5. The workflow at .github/workflows/pages.yml rebuilds and publishes on main. The source and study content are public. Keep personal backups out of Git. The README includes iPhone setup, the QR code and local build instructions.

**Verified** on 2026-12-25

- npm test passed all five tests for course integrity, scheduling, placement, search, backup and persistence. 236 additional translated sentences and 60 correction examples are included. The build verifies example coverage for all 1,020 words and stroke data for all 866 course characters.
- npm run build and the stricter TypeScript unused-symbol check passed. The local Ming-iPhone.zip contains only the built site, is excluded from Git, and must be rebuilt from dist if the app changes.
- npm run test:browser covers Chrome and Playwright WebKit in an iPhone-sized viewport. Includes text labels, expandable help, offline scenery and fonts, 320–1360px widths, dark mode, placement, offline reload and resume, offline dictionary, a drawn stroke, short session, backup restore, stories, lessons, branching dialogues and custom cards. In PowerShell, set `$env:MING_LIVE='1'` for live tests. Omit it for a local preview.
- Reviewed light and dark screenshots at phone and desktop sizes. The first flashcard's Mandarin word kept its position when the translation appeared at widths of 320px, 390px and 1280px.
- Session.tsx waits for the local write before showing the next question. The completion count, answer and resume position are written together. Immediate offline reload and resume passed three consecutive runs per browser after this change.
- Fixed backup validation for FSRS computed fields and service worker cache matching with different Origin headers.

**Next checks**

1. Use a physical iPhone to check Home Screen standalone mode, airplane mode after Ready offline, local Mandarin voice availability, microphone permissions and recording playback. These depend on hardware and iOS settings. A text fallback is implemented and speech is self-rated.
2. Check teaching content with a fluent reviewer, especially generated pinyin, word boundaries in readings and alternate word orders. The build checks data consistency, not linguistic accuracy. The placement estimate is informal.
3. Before changing course indices or stored profile fields, plan compatibility for existing devices and backups. Never wipe user progress on app upgrade.
