# Put it on your phone

## Part 1: Vercel
Easiest with GitHub:
1. Create a **private** GitHub repository and push this folder. `.gitignore` already keeps `source/` and 3A audio out.
2. In Vercel, choose **Add New, Project**, import the repository and press **Deploy**. Vercel detects Vite, so leave the settings alone.

Without GitHub: run `npx vercel` in this folder, answer the questions, then run `npx vercel --prod`.

Then on the S25 Ultra:
1. Open the Vercel link in **Chrome**. In the Chrome menu choose **Add to Home screen**, then **Install**.
2. Open **Offline and sync** in the app and wait for "Ready".
3. Turn on airplane mode, close the app fully and open it again. Lesson 1 and its sounds should work.

**Who can see it:** the site has no login wall and asks search engines not to list it. Anyone who has the link can open the lesson content. Your 3A clips and your progress are not on the site: they need your sign-in. Do not share the link.

## Part 2: sync between phone and laptop
1. Create a free project at supabase.com.
2. **SQL Editor:** paste all of `supabase/migrations/0001_sync.sql` and press Run. Then do the same with `0002_clips.sql`.
3. **Authentication, Users, Add user:** create your one account with an email and password, and confirm it automatically. Then turn off new sign-ups in the sign-in settings.
4. Copy that user's id. In the SQL Editor run: `insert into public.allowed_users (user_id) values ('YOUR-USER-ID');`
5. Find the **Project URL** and the **publishable** key in the project's API settings. Never use the secret or service_role key.
6. In Vercel, open **Settings, Environment Variables** and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. For the laptop copy of the code, put the same two in `.env.local`.
7. **Redeploy.** The new values only work after a new deployment.
8. On the phone, accept "A new version is ready", then sign in under **Offline and sync**. Do the same on the laptop.

Test it: miss a word in airplane mode on the phone, go back online, then open **Mistakes** on the laptop.

Anything you studied before signing in is kept and uploaded to your account. Supabase pauses free projects after one week without use. Studying still works, and sync continues after you restore the project.

## Part 3: your 3A clips, once
1. On the laptop, open the hosted app and sign in.
2. Open **Listening**, press **Choose files** and select `N5_listening_labeled.zip` and `N4_listening_labeled.zip`. The app sorts all 204 clips by lesson.
3. Keep the app open while it uploads them to your private storage, about 354 MB. If it stops, it continues the next time you open the app.
4. On the phone, sign in. Clips for finished lessons arrive by themselves, and other lessons' clips arrive when you open them. Press **Save all for offline** on Wi-Fi to get everything.

Supabase's free plan includes 1 GB of file storage when this was written, so all clips fit. Nobody can open them without your sign-in, even with the site link.

## Updates
Push to GitHub, or run `npx vercel --prod` again. The app shows "A new version is ready" the next time it opens online. Progress is kept.

Use one address only. Progress saved on `localhost` or on a preview link belongs to that address until you sign in to sync.
