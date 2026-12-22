# Offline and automatic sync

## Principle
The device's own database is the working copy. Supabase is the meeting point between devices. The app must feel identical with or without internet.

## On the device (Dexie)
- `events`: id (UUID made on the device), deviceId, type, itemId, payload, happenedAt, synced (0 or 1), serverSeq
- `settings`: key, value, updatedAt, synced
- `lessonFiles`: lesson JSON and audio blobs, with version and size
- `meta`: device id, last pulled `server_seq`, signed-in user id

Event types to start with: `vocab.sorted`, `vocab.answered`, `vocab.recalled`, `check.answered`, `reading.answered`, `listening.answered`, `step.finished`, `lesson.stamped`, `review.answered`. Payload holds details such as `correct`, `choice`, `questionType` and `firstTry`.

## Sync steps
1. Save the event locally. Update the screen.
2. Push unsynced events in small batches with insert, ignoring ids that already exist. Mark them synced only after success.
3. Pull events with `server_seq` above the last pulled number, page by page. Ask again for the last 200 as an overlap, because numbers can become visible slightly out of order. Ignore ids already saved.
4. Rebuild stamps, scores and review dates from all events, sorted by `happenedAt`, then `id`.
5. Push and pull settings. The newest `updatedAt` wins.

Run sync after sign-in, on app open, when the connection returns, when the app becomes visible, a few seconds after new answers, and every minute while open. Allow only one run at a time across tabs. Retry failures with growing delays. Do not rely on Background Sync, because not every browser supports it.

Show a small status in the menu: "Synced", "Saved on this device, waiting for internet" or "Needs sign-in". Never interrupt studying with a sync error.

## Account safety
- Local data belongs to one user id. If another account signs in, do not upload the first account's events. Ask first.
- An expired session never blocks offline study or deletes local data. New events wait until the next sign-in.
- Signing out keeps unsynced work and warns before anything is removed.

## Installable app
- Cache the app itself, fonts and art. Save lesson JSON and audio to IndexedDB with a "Save for offline" button that shows size and progress.
- Mark a lesson "Ready offline" only after every file is saved and checked.
- Request persistent storage, and show honest text if the browser refuses.
- Offer updates with "New version ready"; never reload in the middle of a question.
- Audio saved as a blob plays offline. Release object URLs when finished.

## Supabase
Use `supabase/migrations/0001_sync.sql`. It turns on row security, allows only users listed in `allowed_users`, makes events add-only, and keeps lesson files in a private bucket named `lessons`. Lesson files live at `lesson-01/lesson.json` and `lesson-01/audio/...`.

I create the project, run the SQL and type the keys myself. Tell me exactly where to click.

## Tests that matter
- Two devices with overlapping offline work merge with nothing lost or doubled
- A push that succeeds but loses its reply is safe to repeat
- The same result no matter which device syncs first
- A wrong device clock does not lose events
- A signed-out or unlisted user can read nothing
