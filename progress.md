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

**Session refinements** · 26 December 2026. Built on aaf348c. The new session flow preserves lesson destinations and original scores through multiple retries. The app still runs locally with the existing database and GitHub Pages setup.

**Published**. [GitHub Pages run 52005649412](https://github.com/tanglaoshi-gith/ming/actions/runs/52005649412) deployed [2ffd464](https://github.com/tanglaoshi-gith/ming/commit/2ffd4642199ca7a9e1edf36df338e6fe6b943d63) to [Ming](https://tanglaoshi-gith.github.io/ming/). The live worker and Settings both report build 1fa9895a1b5497. Reopen an existing installation while online to receive the new copy. Keep the installation and its storage.

**Upgrade test**. A temporary Chrome profile on cache 5d4551d92eac05 saved a word and note from Two cups, completed the story and answered one card. After the new worker took over, the profile resumed offline at the same character on question 2 of 31. One additional answer persisted through an offline reload at question 3 of 31. Earlier graded responses, the saved word and its note remained available offline.

- Finished sessions reuse a single history entry for retries. Continue lesson returns to the original page and keeps its named exit, hints and scroll position. Ordinary browser navigation still works for words and lessons.
- Profile v1 adds optional attempts, introduction and alignPinyin. Only new graded responses populate first and retry counts. Earlier graded totals and older mixed records remain separate. Day totals still include self-ratings. Reading replacements use reading scores, never listening scores.
- The plan can switch remaining audio tasks to reading while preserving the original questions. A successful playback is needed to switch back. Settings reports the active page build ID. Compare it with the version in the published sw.js after reopening online.
- Lesson 1 ends with a spoken or typed self-check. Completing it, marking it complete or finishing its grammar drill schedules recall on Today the following local day. A successful response schedules a third-person question three days later. A missed recall is offered the next day. Typed answers and recordings stay in the exercise.
- content/lesson-readings.txt contains paired readings for all 60 patterns and their applications. Spaces mark word boundaries, hyphens separate syllables within a word for tone colouring and optional alignment. content/accepted-orders.txt lists additional tile permutations. content/story-senses.txt supplies 36 contextual definitions and matching passages. Review both ways from the story and Practise saved words after a story keep the contextual reading. The library and scheduled reviews still share one card per word and direction.

**Release verification**. The production build ID is 1fa9895a1b5497. The strict TypeScript check and all 12 engine tests pass. The local ZIP passed its integrity check with 27 files. An immediate reload could race an audio mode change on WebKit. Both plan and exercise switches now wait for the local write before advancing. Six consecutive reload tests passed across both engines. A temporary axe-core scan found no violations in 56 sampled views across Chrome and mobile WebKit, including dark mode, the reading fallback, contextual definitions and aligned pinyin. Reviewed the lesson, results, Progress, flashcards and plan at phone and desktop widths. The extra-large character layout keeps pinyin and word boundaries together at 320px.

**Offline and speech**. Closed the study tab, opened a fresh page offline and confirmed the same next character, lesson and dictionary lookup in local Chrome and mobile WebKit. A connected, silent synthetic stream recorded and replayed in Chrome. This Windows WebKit build lacks AudioContext and MediaRecorder. Microphone denial and an unavailable voice were tested separately. The [iPhone checklist](review.md) remains open for real-device playback, microphone, standalone and VoiceOver checks.

**Review materials**. The [device and language review guide](review.md) includes a physical iPhone test log and learner observation tasks. The private working CSV in tmp.local/lesson-review.csv has 122 rows pending fluent review. Use node scripts/prepare.mjs --review for a fresh copy if no worksheet exists. No recordings have been added.

**Local and live checks**. All 44 Playwright cases passed locally and all 44 passed again against the published site in desktop Chrome and mobile WebKit. Coverage includes opening Lesson 1 from Today, Learn and a pasted link, reloading the retry and returning to the named destination, no misses, two retries, both card directions and pinyin settings, denied microphone access, the three recall prompts, story card context and backup recovery. The 29 additional accepted word orders pass tile consistency checks. Local Chrome smoke samples at 1366, 390 and 844 pixels measured largest contentful paint between 0.25 and 0.92 seconds and layout shift below 0.001. Actual device and network speeds will vary.

**Next checks**. Use [review.md](review.md) to record physical iPhone and VoiceOver results and observe a beginner the following day. Have a fluent editor check the worksheet before starting any optional recording pilot. Browser simulations cannot verify microphone quality or real learner recall.

## Previous guided release

**Guided study update**. Today offers First introductions or a level check to a new learner. The daily plan previews new words, reviews and exercises with selectable duration and focus. Learn includes a Mandarin essentials guide, objectives and 60 new application examples in content/applications.txt. The five tabs, learning content, local IndexedDB database and free hosting remain. The previous editorial release was 1f91f32, cache d943cfdd4aabb6.

**Prior deployment**. [GitHub Pages run 51951271016](https://github.com/tanglaoshi-gith/ming/actions/runs/51951271016) published [aaf348c](https://github.com/tanglaoshi-gith/ming/commit/aaf348c9f34a308d5fe9f1f7708b974a35746721). The live cache 5d4551d92eac05 matches the production build. A temporary Chrome profile began daily practice on 1f91f32. After the update, it resumed offline at 2 of 31, saved another answer and reloaded offline at 3 of 31. Installed copies may need a second launch while online. Keep the existing installation and storage.

**Implementation notes**

- src/routes.ts manages GitHub Pages hash navigation, history, scroll and view state. Lessons, drills and readings open in a dedicated view. Settings, quick definitions and plan setup use one native dialog. Temporary runs are attached to a browser history entry. The daily plan is also saved to IndexedDB.
- src/Session.tsx gates listening, dictation and tone pairs on a successful local playback. Switching to reading scores meaning choices under Reading. FSRS supplies the rating intervals. Undo reverses the last flashcard, and the results view can retry just the missed tasks. Successful retries clear corresponding notebook entries.
- src/model.ts records graded performance and confidence separately. Existing version 1 profiles remain compatible. Older combined scores stay in the original history. src/store.ts validates the new optional fields, replaces a profile transactionally and retains one local recovery point. Clearing site data removes both copies. Last export records initiation of the download.
- Library supports course filters, status, clearable recent searches, related words, components, lessons, personal notes and suspending reviews. Story vocabulary links into practice. The stroke-count alternative has separate scores. The writing renderer loads on demand and is cached offline.

**Design files**. src/Features.tsx contains Today's manual carousel and reading links. src/styles.css sets shared typography, light and dark colours, controls and study sheets. src/today.css, src/study.css and src/guide.css cover the homepage, course, study and accessibility adjustments. The [five locally cached WebP images and their prompts](src/art/README.md) include a separate phone composition. The [910-glyph Chinese display font](src/type/README.md) is a static subset of Noto Serif SC. Regenerate it when new course text needs new characters. The five photos and font total under 800 kB. No new runtime services or packages.

Node 24 and npm 12. Git remote is tanglaoshi-gith/ming on GitHub, main branch. Dependencies installed and locked. MDBG CC-CEDICT snapshot in content/cedict.gz (2026-12-25, CC BY-SA 4.0). Original sources in content/ validated by node scripts/prepare.mjs. Generated content and local stroke data are ignored by Git and regenerated on build. src/model.ts contains the scheduler and daily planner. src/store.ts handles local storage and imports.

**Site** [Ming](https://tanglaoshi-gith.github.io/ming/) via GitHub Pages. The initial design is preserved at bb337e5. The workflow at .github/workflows/pages.yml rebuilds and publishes on main. The source and study content are public. Keep personal backups out of Git. The README includes iPhone setup, the QR code and local build instructions.

**Earlier baseline checks** on 2026-12-26

- npm test passed all eight tests for course integrity, scheduling, placement, search, backup and persistence. 236 additional translated sentences and 60 correction examples are included. The build verifies example coverage for all 1,020 words and stroke data for all 866 course characters.
- npm run build and the stricter TypeScript unused-symbol check passed. The local Ming-iPhone.zip contains only the built site, is excluded from Git, and must be rebuilt from dist if the app changes.
- npm run test:browser covers desktop Chrome and Playwright WebKit in an iPhone-sized viewport. The 26 checks include keyboard browsing, pronunciation feedback with a simulated local voice, collections, calendar, expandable help, offline photography and fonts, 320–1920px widths, dark mode, placement, offline reload and resume, offline dictionary, a drawn stroke, short session, backup restore, stories, lessons, branching dialogues and custom cards. In PowerShell, set `$env:MING_LIVE='1'` for live tests. Omit it for a local preview.
- All 26 checks passed locally and again on the live site. The browser suite and engine tests covered the first lesson, specific feedback, retry, return to lesson, playback failure and recovery, keyboard undo, deep links, filter restoration, saved reading vocabulary, stroke counts, older profiles and recovery after restore. The local ZIP passed its integrity check with 27 site files. Reviewed light and dark screenshots at phone, tablet and desktop sizes. Checked the mobile featured stories and dialogues with simulated touch input. Normal and slow playback, pinyin and English fit on one row in the 320px dialogue view.
- A temporary axe-core 4.12 scan found no violations in 44 sampled views across desktop Chrome and mobile WebKit, including both themes and the audio gate. Manual iOS and screen-reader checks remain. Local Chrome smoke checks in portrait, desktop and landscape recorded Largest Contentful Paint in 0.24–1.43 seconds, with no reported unexpected layout shifts during initial load. This is a local sample without throttling or a Lighthouse score.
- Session.tsx waits for the local write before showing the next question. The completion count, answer and resume position are written together. The browser suite checks reload and resume offline on both engines.
- Fixed backup validation for FSRS computed fields and service worker cache matching with different Origin headers.

**Next checks**

Future proposals include quality-reviewed native recordings, wider vocabulary coverage for traditional characters and calibrated proficiency tags. Device speech is synthesised. Cloud sync and classroom tools remain outside this free, account-free release.

1. Use a physical iPhone to check Home Screen standalone mode, airplane mode after Ready offline, local Mandarin voice availability, microphone permissions and recording playback. These depend on hardware and iOS settings. A text fallback is implemented and speech is self-rated.
2. Check teaching content with a fluent reviewer, especially generated pinyin, word boundaries in readings and alternate word orders. The build checks data consistency. A fluent reviewer should assess linguistic accuracy. The placement estimate is informal.
3. Before changing course indices or stored profile fields, plan compatibility for existing devices and backups. Never wipe user progress on app upgrade.
