# Ming

An English-language Mandarin study app for iPhone or desktop. The public site contains the app, course, dictionary, fonts and handwriting data. Study history and your own cards live in IndexedDB on your device. The app doesn't require an account, paid API, domain, subscription or always-on computer.

## Put Ming on your iPhone

For the deployed edition, open [Ming](https://tanglaoshi-gith.github.io/ming/) and skip directly to **On iPhone**.

![Scan to open Ming on your phone](Ming-QR.png)

**Optional one-time setup for a separate installation**

1. Sign in to [GitHub](https://github.com/new) and create an empty **public** repository named `ming` on GitHub Free.
2. On the new repository page, choose **uploading an existing file**. Drag in all files and folders **inside** this project's `dist` folder, or extract `Ming-iPhone.zip` first and upload its contents. Keep the directory structure. Check that `index.html`, `sw.js`, `assets`, `data` and `icons` are at the repository root. Commit to `main`. Never upload your progress backup.
3. In the repository's **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/ (root)**, then **Save**. Use the site link shown there once deployment finishes. Its usual form is `https://YOUR-USERNAME.github.io/ming/`. Do not enable a paid plan or custom domain.

**On iPhone**

1. Open that HTTPS link in Safari. Tap **Share → Add to Home Screen**, turn on **Open as Web App** if shown, then tap **Add**.
2. Launch **Ming from the new icon** while online. Open the gear and wait for **Ready offline**. The first download includes around 14 MB of uncompressed files. Start studying in this installation, since Safari tabs and standalone installations can have separate storage.
3. Test **Mandarin voice** in Settings. Listening, dictation and tone pairs require playback to finish. If audio is unavailable, choose **Retry audio**, **Audio help** or **Switch to reading**. Reading practice asks you to choose the meaning and counts toward reading. **Try audio again** checks playback on the same question. You can also switch the remaining audio questions in **View plan**. Recordings disappear when you leave the exercise.
4. Choose **Start first lesson** on Today or **Level check** for a placement estimate. The daily plan button lets you choose today's duration and a practice focus. Use **Settings → Export backup** regularly and before removing Ming, clearing website data, changing URL or switching phones. Check the summary in **Restore backup** before replacing local data. One previous copy is kept on the same device. Clearing website data or losing browser storage also removes the recovery copy. Last export records a download request. Confirm the file is in Files.

Try airplane mode after opening from the icon. Reopen Ming, search 海豚 in Library, and try the writing pad. Reconnect periodically for updates. Reopen the app after an update has downloaded. Check **Settings → Storage** for the build ID and offline status. Keep the installation and its website data to retain progress.

[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Apple Home Screen guide](https://support.apple.com/guide/iphone/iphea86e5236/ios)

## Study features

- **[First introductions](https://tanglaoshi-gith.github.io/ming/#/learn/lesson/1)** teaches greetings and asking someone's name. Choose **See the reply** for a short exchange and **Introduce yourself** to speak or type a name before checking the pattern. Today offers a follow-up the next day and a third-person question three days after a successful self-check. Lesson hints apply to both examples. Settings offers character-aligned pinyin. The word count uses reviewed or known words.
- **[Mandarin essentials](https://tanglaoshi-gith.github.io/ming/#/learn/essentials)** introduces pronunciation, typing and the components of 明.
- **Keyboard**. Tab between controls. Space reveals an answer. Use 1–4 to select an option or rate a card, P for playback and U to undo the most recent flashcard rating. Escape exits a study page or dismisses a dialog. Stroke counting is a keyboard alternative to drawing and has its own score.
- **Navigation**. Each main tab, lesson, story, dialogue, practice mode and dictionary entry has a hash URL. Browser Back and Forward restore the view. Daily progress is saved on the device. Temporary quiz contents stay in the current browser's history. A shared URL doesn't contain your answers or notes.

Swipe the photograph on Today to switch between daily practice, a story and a dialogue. You can also use the controls along the bottom of the photograph or the left and right arrow keys when a control has focus. The daily minute counter opens Progress. Select a date to review that day's practice.

- **Today** builds a session from due reviews, errors, new vocabulary, audio, grammar, reading and handwriting. Duration is an estimate. Only active time counts toward the daily minutes goal. Answers count toward a local-day streak.
- **Learn** has 60 lessons in six units, 17 words each, 60 grammar explanations with exercises, 20 graded readings and 30 short dialogues with two paths each. Lessons remain accessible after placement. Course estimates are informal.
- **Practice** includes separate FSRS queues for recognition, recall and handwriting. The rating buttons show intervals from the scheduler. Missed questions go to the notebook. Retry misses directly from results to clear them while keeping your initial score. Speaking uses self-assessment. Replay, compare and rate yourself. No AI or automatic pronunciation scoring.
- **Library** groups course words by topic. Searches always use the full dictionary and support simplified and traditional Chinese, English and pinyin including `ni3 hao3`. Tap a word to save it, mark it known, or build lists. Dictionary entries with the same simplified form share a card. See word details for other readings. CSV import uses UTF-8, three comma-separated columns and an optional `Chinese,Pinyin,English` header. Existing simplified forms are skipped.
- **Progress** tracks active days, skills, long review intervals, course completion and weekly goals. Graded accuracy includes every graded response, including retries. First attempts and retry responses are also shown separately for new sessions. Each retry adds one to the retry denominator. Self-ratings have their own section. Older graded answers remain in the overall total and earlier mixed records remain in study history. After seven study days without an export, Progress includes a backup reminder. No cloud sync.

## Development

Use Node.js 24 and npm. In PowerShell, use `npm.cmd` if script execution is restricted.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the URL Vite prints. The service worker is enabled only on the built site under localhost or HTTPS. Opening the HTML file directly does not install a PWA. For browser tests, install Google Chrome, run `npx playwright install webkit`, build, then `npm run test:browser`. The tests serve the app under a repository subpath.

See [Review and device checks](review.md) for the language worksheet, iPhone test log and learner observation guide.

**Automatic deployment alternative** for maintaining the app from source. Use a public repository with **Settings → Pages → GitHub Actions**. Push the source (including the hidden .github directory and package-lock.json) to main. The included workflow tests, builds and deploys dist. Do not mix the source workflow with the one-time upload instructions. No secrets are required. The workflow skips private repositories.

**Content maintenance**. Edit UTF-8 sources in content/. Each row of course.txt contains title, grammar, note, spaced sentence chunks, translation and space-separated Chinese:English terms with underscores in place of spaces. Keep lesson order stable because progress uses lesson indices. Keep corrections.txt and applications.txt aligned by row. The three fields in applications.txt are the learning objective, a second sentence with spaced chunks and its English meaning. Scripts generate src/generated.json and public data at test, build and dev time. Update the version and migrate stored data when changing existing IDs. See progress.md for handoff.

## Credits and redistribution

- [CC-CEDICT via MDBG](https://www.mdbg.net/chinese/dictionary?page=cedict), 25 December 2026 snapshot, contributed by the CC-CEDICT community and based on Paul Denisowski's CEDICT. The dictionary is converted to JSON, tone marks and reformatted definitions. The dictionary and its adaptations including dictionary-derived annotations remain [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original compressed data is in content/cedict.gz.
- [Hanzi Writer](https://hanziwriter.org/) and [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data), from Make Me a Hanzi and Arphic fonts. The combined course subset is freely redistributable under the Arphic Public License, © 1999 Arphic Technology Co., Ltd. No warranty. The build includes the original license in data/ARPHICPL.TXT.
- Pinyin generated with pinyin-pro and editorial overrides. DM Sans and Newsreader via Fontsource. See the [Noto Serif SC subset](src/type/README.md) and [generated photography and prompts](src/art/README.md). The build includes third-party notices under data/licenses.txt. No CDN is needed at runtime.
