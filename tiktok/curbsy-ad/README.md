# Curbsy ads (Dec 2026)

Two 9:16 ads: "Free dresser" (finder) and "Garage clean-out" (giver). Outputs live in the project files folder `curbsy-ad/`.

1. AI live-action scenes: `tiktok/veo/clips.json` (gemini-omni-1.2-flash, 6s each, $5 cap) via the TikTok Veo clips workflow; clips land on branch `tiktok-veo-clips`.
2. Real app screens: run the frontend dev server (`REACT_APP_API_URL=http://localhost:3399/api PORT=3311 npx react-scripts start`), put item photos in `assets/` (stills cut from the scenes), then `node shoot.js screens`. The API is mocked in Playwright.
3. Voiceover: kokoro-onnx (`vo.py lines.json`, voices am_michael / af_heart; model files from the kokoro-onnx GitHub release).
4. Edit: `python3 render.py a.json out.mp4` (clips in `clips/`, screens in `screens/`, VO in `vo/`, icon in `assets/icon.png`).
