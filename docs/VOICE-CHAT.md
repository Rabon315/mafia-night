# MAFIA ACADEMY — Voice chat implementation notes

## Current implementation

The web client uses WebRTC audio with the existing authenticated realtime WebSocket signaling relay. The relay verifies the player against the PHP API and only forwards signaling between members of the same room who have both joined voice. TURN credentials are generated server-side with the coturn `use-auth-secret` HMAC-SHA1 mechanism; the TURN secret is not sent to the browser.

The updated `legacy-web/voice.js` adds:

- Microphone and speaker device selection (speaker selection depends on browser `setSinkId` support).
- Configurable echo cancellation, noise suppression, and automatic gain control for new microphone captures.
- Push-to-talk by holding `V` or the on-screen button.
- Listen-only join.
- Per-participant mute and volume controls.
- Opus SDP tuning where Opus is negotiated, including in-band FEC and a 48 kbps maximum average bitrate request.
- Audio connection diagnostics from WebRTC statistics: RTT, jitter, and estimated packet loss.
- Reconnection retries and device-change refresh.

## Important capacity limitation

This project still uses a peer-to-peer Mesh topology. With N participants, each participant may need up to N-1 peer connections. It is not a suitable architecture to promise reliable 10–15 or 20–30 person voice rooms, especially on mobile devices or weak networks.

For larger rooms, deploy an SFU (for example LiveKit or mediasoup) on infrastructure that supports the required UDP media traffic. Keep the current Render WebSocket service for game events/signaling if desired, but do not assume an ordinary WebSocket service is itself an SFU or TURN server. A tested SFU migration is a separate backend change and requires deployment credentials and a reachable UDP service.

## TURN deployment

Configure these environment variables on the realtime service:

- `STUN_URLS`: comma-separated STUN URLs (optional; defaults to Google's public STUN endpoint).
- `TURN_URL`: comma-separated TURN URLs, for example `turn:turn.example.net:3478?transport=udp,turns:turn.example.net:5349?transport=tcp`.
- `TURN_SECRET`: the shared secret configured as coturn `static-auth-secret` with `use-auth-secret` enabled.

Never put `TURN_SECRET` in `config.js`, HTML, JavaScript bundles, Git, or client-visible environment variables. Open the required UDP relay range and listener ports in the TURN host firewall. Provide TLS certificates for `turns:` endpoints.

If `TURN_URL` or `TURN_SECRET` is absent, clients fall back to STUN-only connectivity. Some restrictive NATs and networks will then fail to connect. STUN alone does not relay media.

## Testing checklist

1. Test two users on separate networks and confirm both can hear each other.
2. Test a user behind a restrictive mobile network and verify whether the selected candidate pair uses TURN relay.
3. Test microphone permission denied, no microphone, device switching, mute, listen-only, and push-to-talk.
4. Observe RTT, jitter, packet loss, and audio interruptions on both clients.
5. Test at increasing room sizes and monitor browser CPU, server CPU, bandwidth, and dropped connections.
6. Do not publish a supported participant count until it has passed repeatable load tests.

`node --check legacy-web/voice.js` validates JavaScript syntax only; it does not prove browser microphone, WebRTC, TURN, or audio quality behavior. The full automated realtime test suite also requires the `ws` npm dependency to be installed (`npm ci` in `realtime/`).
