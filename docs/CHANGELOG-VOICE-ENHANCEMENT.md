# Voice enhancement changelog

## Updated web voice client

- Reworked the voice panel into a responsive participant/settings interface.
- Added input/output device selection, per-user volume, local input processing toggles, listen-only mode, and push-to-talk.
- Added WebRTC network telemetry (RTT, jitter, estimated packet loss) per peer.
- Added Opus-specific SDP tuning and an audio sender bitrate target.
- Retained the existing authenticated WebSocket signaling contract and TURN credential flow.

## Not claimed / still required

- No zero-latency guarantee is possible.
- No SFU is included in this change; current Mesh topology is still intended for small rooms.
- No live microphone, multi-network, TURN relay, or load test was possible in this environment.
- Larger voice rooms require a separately deployed and tested SFU.
