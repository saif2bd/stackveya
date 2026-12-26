# StackVeya on Windows — from ZIP to running site

## 1. Extract

**If you downloaded the single file** `stackveya-final-video-integrated.zip`: right-click it, choose **Extract All…**, and pick a short path such as `C:\dev`. You get `C:\dev\stackveya`.

**If you downloaded numbered parts** (`stackveya-final-video-integrated.zip.001`, `.002`, …):

1. Put all the parts in one folder.
2. Open PowerShell in that folder.
3. Run:

   ```powershell
   cmd /c copy /b stackveya-final-video-integrated.zip.0* stackveya-final-video-integrated.zip
   Get-FileHash stackveya-final-video-integrated.zip -Algorithm SHA256   # compare with the .sha256.txt file
   ```

4. Extract `stackveya-final-video-integrated.zip` as above.

Tip: use a short folder path such as `C:\dev`. Deep folders inside Downloads can hit Windows path-length limits.

## 2. Run

Install Node.js 22 or newer first:

```powershell
winget install OpenJS.NodeJS.LTS
```

Then:

```powershell
cd C:\dev\stackveya
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000/videos. All 26 lessons play from `media\lessons\`.

## 3. Connect Supabase (for sign-in, saving and the admin area)

1. Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
2. Back up your database.
3. Apply only the migrations you are missing. For a database that is already on 0008, that is just `supabase\migrations\0009_original_video_lessons.sql`. See `docs\SETUP_SUPABASE.md`.
4. Restart `npm run dev`.

## 4. Publish the videos for your live site (Vercel)

Run this once, on the PC that has the extracted release:

```powershell
npm run videos:upload -- --publish
```

It asks for your admin email (or reads `STACKVEYA_ADMIN_EMAIL`) and your password. It then uploads and publishes all 26 lessons to Supabase Storage. You do not need to configure any lesson by hand.

## 5. Re-making videos (optional)

See `docs\VIDEO_PRODUCTION.md`, section 3. It has PowerShell commands for FFmpeg, Python, the Kokoro voice model and the renderer.
