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
3. In Settings, test **Mandarin voice** with the speaker button. If the voice is unavailable, open **Audio help** for setup instructions. Web speech availability depends on the device. Practice remains usable with text when no local voice is exposed. To compare your speech, allow microphone access when choosing Record. Recordings disappear on leaving the exercise.
4. Choose **Find your level** on Today. Complete the 12 questions or choose a starting lesson. Start a daily session. Use **Settings → Export backup** regularly and before removing Ming, clearing website data, changing URL or switching phones. Import the JSON in **Restore backup** to replace local data. Browser storage can be evicted.

Try airplane mode after opening from the icon. Reopen Ming, search 海豚 in Library, and try the writing pad. Reconnect periodically for updates. Reopen the app after an update has downloaded. Download a backup before updating.

[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Apple Home Screen guide](https://support.apple.com/guide/iphone/iphea86e5236/ios)

## Study features

Swipe the photograph on Today to switch between daily practice, a story and a dialogue. You can also use the controls along the bottom of the photograph or the left and right arrow keys when a control has focus. The daily minute counter opens Progress. Select a date to review that day's practice.

- **Today** builds a session from due reviews, errors, new vocabulary, audio, grammar, reading and handwriting. Duration is an estimate. Only active time counts toward the daily minutes goal. Answers count toward a local-day streak.
- **Learn** has 60 lessons in six units, 17 words each, 60 grammar explanations with exercises, 20 graded readings and 30 short dialogues with two paths each. Lessons remain accessible after placement. Course estimates are informal.
- **Practice** includes separate FSRS queues for recognition, recall and handwriting. Missed questions go to the notebook. A correct retry removes the entry. Speaking uses self-assessment. Replay, compare and rate yourself. No AI or automatic pronunciation scoring.
- **Library** groups course words by topic. Searches always use the full dictionary and support simplified and traditional Chinese, English and pinyin including `ni3 hao3`. Tap a word to save it, mark it known, or build lists. Dictionary entries with the same simplified form share a card. See word details for other readings. CSV import uses UTF-8, three comma-separated columns and an optional `Chinese,Pinyin,English` header. Existing simplified forms are skipped.
- **Progress** tracks active days, skills, long review intervals, course completion and weekly goals. Self-ratings are included. No cloud sync.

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

**Automatic deployment alternative** for maintaining the app from source. Use a public repository with **Settings → Pages → GitHub Actions**. Push the source (including the hidden .github directory and package-lock.json) to main. The included workflow tests, builds and deploys dist. Do not mix the source workflow with the one-time upload instructions. No secrets are required. The workflow skips private repositories.

**Content maintenance**. Edit UTF-8 sources in content/. Each row of course.txt contains title, grammar, note, spaced sentence chunks, translation and space-separated Chinese:English terms with underscores in place of spaces. Keep lesson order stable because progress uses lesson indices. Keep corrections.txt aligned by row. Scripts generate src/generated.json and public data at test, build and dev time. Update the version and migrate stored data when changing existing IDs. See progress.md for handoff.

## Credits and redistribution

- [CC-CEDICT via MDBG](https://www.mdbg.net/chinese/dictionary?page=cedict), 25 December 2026 snapshot, contributed by the CC-CEDICT community and based on Paul Denisowski's CEDICT. The dictionary is converted to JSON, tone marks and reformatted definitions. The dictionary and its adaptations including dictionary-derived annotations remain [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original compressed data is in content/cedict.gz.
- [Hanzi Writer](https://hanziwriter.org/) and [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data), from Make Me a Hanzi and Arphic fonts. The combined course subset is freely redistributable under the Arphic Public License, © 1999 Arphic Technology Co., Ltd. No warranty. The build includes the original license in data/ARPHICPL.TXT.
- Pinyin generated with pinyin-pro and editorial overrides. DM Sans and Newsreader via Fontsource. See the [Noto Serif SC subset](src/type/README.md) and [generated photography and prompts](src/art/README.md). The build includes third-party notices under data/licenses.txt. No CDN is needed at runtime.
