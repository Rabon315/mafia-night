# MAFIA ACADEMY
Cinematic multiplayer Mafia game. Creators: Rabon & Amir.
Target: three native apps (Android APK/AAB, Windows EXE, iOS Xcode project) on one shared online backend.

## Status (honest)
| Part | State |
|---|---|
| backend/ (PHP API, MySQL/SQLite) | existing, working code; CORS + configurable URLs added (Stage 1) |
| realtime/ (Node WebSocket + voice signaling) | existing |
| legacy-web/ | old web client (dashboard + 3D room), kept as reference until migrated |
| shared/ android/ windows/ ios/ | **not built yet** (placeholders) |
| Cinematic menu, Phase 4/5/6 | **not started** |
Tests: realtime tests need PHP in PATH, otherwise they are skipped.

## Run locally (existing behaviour)
    sh scripts/make-docroot.sh && php -S 127.0.0.1:8140 -t build/www
    cd realtime && npm install && npm start     # port 8081
Settings: see `.env.example`. Never commit real secrets or signing keys.

See `docs/00-INSPECTION-REPORT.md` for the architecture report and plan.
