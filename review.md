# Ming release checks

## Course review

Run `node scripts/prepare.mjs --review` with dependencies installed. This writes a UTF-8 worksheet to `tmp.local/lesson-review.csv`. The command leaves an existing worksheet untouched. Keep reviewer names, working notes and test profiles outside Git.

The worksheet pairs the main example (A) with the application (B) for lessons 1–60. It also includes the third-person model in Lesson 1 and the context for 我喝茶 in the coffee dialogue. IDs, lesson objectives, accepted orders and related flashcards accompany the Chinese, pinyin and English.

1. Begin with L01A, L01B, L01C and D04. Check the names, spoken register and difference between a habitual statement and a drink order.
2. Check each line in context. Read the syllables aloud, including neutral tones, polyphonic characters and 儿 endings. Verify word divisions, capitals, punctuation and natural English. Compare the grouped line to the character-aligned view with tone colours on.
3. Build the sentence with the tiles. Record extra acceptable answers, and try a deliberately wrong order. Check that the grammar cue explains the target. For a personal introduction, assess the sentence pattern and accept a name chosen by the learner.
4. Check the same example on the listed cards. In stories, tap ambiguous words and compare the entry with the sentence. For example, 只 is pronounced zhī in 一只小猫. Report mismatches by story and word.
5. Record reviewer, date and decision for each item. Check revised material again in the app before approval. Corrections belong in the source files in `content/`. Rebuild and rerun the tests after edits.

Leave the optional recording pilot pending until the script has fluent approval. A pilot should cover greetings, contrasting tones and the first dialogue, with permission to redistribute, a size preview before any optional download, and the existing device voice fallback.

## iPhone checks

Use a disposable profile and backup. Run these checks separately in Safari and from the Home Screen. Copy this log for each run. Record failures and the exact step where they occurred.

| Field | Observation |
| --- | --- |
| Date and tester | |
| Device and iOS | |
| Safari or Home Screen | |
| Settings → Storage → Build | |
| Installed Mainland Mandarin voice | |
| Network, text size and VoiceOver | |

| Task | Expected outcome | Result |
| --- | --- | --- |
| Launch online, install, reopen | Settings shows the intended build and Ready offline | Pending |
| Close completely, enable airplane mode and launch | Today, Lesson 1, dictionary lookup and a resumed session work | Pending |
| Rate one card, background, terminate and reopen | Exactly one saved rating and the correct next item | Pending |
| Try a working voice and a missing voice | Normal and slow playback finish, or the choice is gated. Try audio again preserves the question | Pending |
| Allow microphone access, then repeat with access denied | Recording replays when allowed. Practice still works without recording and no automatic grade appears | Pending |
| Use VoiceOver and the software keyboard in portrait and landscape with larger text | Focus moves to the prompt, Chinese is pronounced appropriately and the hidden side stays hidden. Actions remain reachable | Pending |
| Restore a backup, try invalid data, then recover | Notes, saved words, history and schedules survive. Invalid data leaves current progress intact | Pending |

## Learner observation

Use a separate local profile for each participant. Record actions and obstacles without collecting names or recordings.

- Give a new learner the start screen without coaching. Record the first tap, time to the first answer and any pauses.
- Ask a returning learner to shorten a new plan, explain the difference between words seen and correct answers, and find the next review.
- Ask the learner to save a word from a story, study it in both directions, find it again in Library and return to the same part of the story.
- The next day, ask for a personal introduction without hints before opening the model. Then try the classmate question on Today. Record independent production, prompts needed and any confusion about the speaker. Repeat with the third-person question on its scheduled day.
