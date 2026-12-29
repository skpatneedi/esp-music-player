# ESP Music Player — GitHub Pages + Firebase

## Files
- `index.html` — login and player interface
- `style.css` — responsive neon dashboard
- `app.js` — Firebase Authentication and Realtime Database commands

## 1. Configure Firebase
Open `app.js` and replace the five `PASTE_...` values in `firebaseConfig` with the matching values from Firebase Console → Project settings → Your apps → Web app.

## 2. Firebase services
- Enable Authentication → Email/Password.
- Create a user under Authentication → Users.
- Create Realtime Database.
- Publish rules that require authentication. For initial private single-user testing:

```json
{
  "rules": {
    "musicPlayer": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

For a stronger single-user deployment, replace the broad authenticated rule with a rule that checks your dedicated Firebase Authentication UID.

## 3. GitHub Pages
1. Upload `index.html`, `style.css`, and `app.js` to the root of `skpatneedi/esp-music-player`.
2. In GitHub: Settings → Pages.
3. Choose Deploy from a branch → `main` → `/ (root)` → Save.
4. Wait for deployment. The site will be at:
   `https://skpatneedi.github.io/esp-music-player/`

## 4. Current command contract
The website writes to `/musicPlayer/command`:
```json
{
  "id": 1730000000000,
  "action": "play",
  "song": 0,
  "volume": 20,
  "requestedAt": 1730000000000
}
```
Supported actions: `play`, `pause`, `stop`, `next`, `prev`, `song`, `volume`.

The ESP8266 firmware must be updated separately to authenticate with Firebase, watch/read this command node, ignore command IDs it has already processed, execute the DFPlayer command, and publish `/musicPlayer/status`. Until that firmware is installed, the website can sign in and send cloud commands, but the hardware will not respond.

## Security notes
- Firebase web API keys identify the Firebase project; they are not service-account secrets. Still apply strict Firebase Security Rules.
- Never commit user passwords, Firebase ID tokens, service-account private keys, or private signing secrets.
- Use HTTPS for remote access. GitHub Pages provides HTTPS.
