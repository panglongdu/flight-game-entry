# Skyline Courier — Island Mail Run

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/panglongdu/flight-game-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/panglongdu/flight-game-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A 3D flight game built for the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261126-0057).

Fly a low-poly mail plane around Paloma Island: throttle up on the runway, lift off,
and thread six glowing rings in order. Quick gates pay a time bonus; land back on the
runway to refuel. Watch your fuel, your sink rate, and the sea.

**Controls:** W/S throttle · Arrow keys pitch & roll · A/D rudder · R restart · M mute.

**Tech:** three.js (vendored) chase-camera 3D, procedural low-poly island terrain with
a runway, village, trees and clouds, a physics-lite flight model (lift, stall, banked
turns, soft/hard landings), WebAudio-synthesised engine hum, and a live HUD with
speed, altitude, heading, fuel and an artificial horizon.

Serve `game/` with any static server and open `game/index.html` in desktop Chrome.
