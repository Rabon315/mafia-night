# Stage 1 — configurable URLs + CORS (backward compatible)
Changed: api.php (CORS allowlist + OPTIONS preflight, only when CORS_ORIGINS is set), config.js (API_URL), index.html, login.html, admin.html, game.html (API base URL), .env.example.
Default behaviour is unchanged: API_URL='' means same-origin api.php; CORS_ORIGINS empty means no CORS headers.
Native apps: set window.API_URL='https://your-host/' and CORS_ORIGINS / ALLOWED_ORIGINS to app origins (https://localhost, capacitor://localhost, null).
Tested: node --check on all JS files = OK. NOT tested: api.php and browser flows (no PHP in this environment).
No database, schema or game logic changed. Backup: backup/mafia-night-original-backup.zip
