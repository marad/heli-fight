# Features Research: Heli-Fight

## Table Stakes

Features users expect from a browser-based 3D helicopter combat game. Without these, the game feels broken or unfinished.

### Flight & Physics

- **Responsive helicopter controls** — Players expect immediate, predictable response to input. Sluggish or confusing controls kill retention in seconds. Collective (up/down), cyclic (tilt/strafe), and yaw (rotation) must feel intuitive even if simplified. — Complexity: high
- **Inertia and momentum** — Helicopters that stop on a dime feel like cursor movement, not flight. Basic inertia (drift after releasing input, settling time) is the minimum for "sim-lite" credibility. — Complexity: medium
- **Gravity and altitude model** — Helicopter must lose altitude when not actively generating lift. Players expect to crash if they stop flying. A simple altitude floor at terrain height + collision is minimum viable. — Complexity: medium
- **Terrain collision = death/damage** — Hitting the ground or a building must have consequences. Without this, the 3D world feels like a skybox decoration. — Complexity: medium

### Combat

- **Projectile-based weapons with visible tracers** — Players need to see where they're shooting. Hitscan feels wrong for helicopter combat — visible bullets/rockets traveling through space is expected from every helicopter game since Desert Strike. — Complexity: medium
- **Health system with visual feedback** — Players need to know they're being hit (screen shake, flash, HUD bar dropping). Silent damage is unacceptable. — Complexity: low
- **At least 2 weapon types** — A primary rapid-fire weapon (machine gun) and a secondary high-damage weapon (rockets) is the absolute minimum. One weapon type makes combat monotonous within minutes. — Complexity: medium
- **Explosion effects on hit/kill** — Destroying something must feel impactful. Even simple particle bursts + flash are mandatory. Without visual payoff, combat has no satisfaction. — Complexity: medium
- **Respawn system** — In a 2-player competitive loop, death must not end the game. Timed respawn (3-5 seconds) with brief invulnerability is the standard pattern. — Complexity: low

### Rendering & Visuals

- **Stable framerate (60fps target)** — Browser games that stutter are closed immediately. With split-screen doubling render cost, this constrains everything else. — Complexity: high (ongoing constraint)
- **Split-screen with clear viewport separation** — Each player needs their own camera, HUD, and viewport. Overlapping or confusing viewports break the core 2-player premise. A visible divider line is expected. — Complexity: medium
- **3D terrain with depth cues** — Flat terrain with no visual reference makes altitude perception impossible. At minimum: height variation, shading/lighting, and some ground objects for scale reference. — Complexity: medium
- **Helicopter model that visually communicates orientation** — Players must instantly read which way their helicopter faces and tilts. A vague blob doesn't work. Even low-poly, the silhouette must read clearly from behind (the primary camera angle). — Complexity: medium

### HUD & Game State

- **Health bar** — Non-negotiable. Players must know their remaining HP at a glance. — Complexity: low
- **Ammo/reload indicator** — If weapons have limited ammo or cooldowns, players must see this. Running dry with no warning feels like a bug. — Complexity: low
- **Score display** — In a points-based game, the score must be always visible. Both players' scores, not just your own. — Complexity: low
- **Crosshair/aiming reticle** — 3D combat without a crosshair is unplayable. Players need to know where their weapons will fire. — Complexity: low

### Input

- **Simultaneous keyboard input for 2 players** — Both WASD and arrow key sets must work at the same time without blocking each other. This is the fundamental technical requirement for split-keyboard local multiplayer. Standard keyboards support 6+ simultaneous keys on different clusters. — Complexity: medium (requires careful key mapping to avoid ghosting)
- **Immediately discoverable controls** — A controls reference screen or overlay at game start. Players will not guess key bindings. — Complexity: low

### Game Loop

- **Win condition / game end** — Score limit, time limit, or both. An infinite loop with no goal is a sandbox, not a game. — Complexity: low
- **Game restart without page reload** — After a match ends, players expect to play again with one keypress. Requiring F5 is unacceptable. — Complexity: low
- **Pause capability** — Local multiplayer needs a pause button. Both players share a physical space — interruptions happen. — Complexity: low


## Differentiators

Features that make Heli-Fight stand out from typical browser games and justify playing it over alternatives.

### Flight Model

- **Class-based helicopter selection (2-3 classes)** — Most browser helicopter games offer one helicopter. Giving players a meaningful choice (fast/fragile scout, balanced fighter, slow/heavy gunship) adds tactical depth before the match even starts. Creates asymmetric matchups that increase replayability. — Complexity: medium
- **Visible rotor physics** — Rotor tilt matching movement direction, blade spin speed correlating with thrust. Small detail that massively increases perceived quality. Most browser games skip this. — Complexity: low
- **Altitude-dependent handling** — Subtle change in helicopter behavior at different altitudes (ground effect near terrain, thinner control at high altitude). Rewards skilled players without punishing beginners. — Complexity: medium

### Combat & Arsenal

- **Three-tier weapon system (MG + rockets + bombs)** — Most browser helicopter games have 1-2 weapons. A full air-to-air (MG), air-to-air/ground (rockets), and dedicated air-to-ground (bombs) arsenal creates real tactical decisions. Bombs in particular are rare in browser games. — Complexity: high
- **Ground targets as scoring alternative** — Buildings/structures that award points when destroyed. Creates a risk/reward dynamic: fly low to bomb ground targets (vulnerable) vs. stay high for air combat (safer). Players can win without being the better dogfighter. This is the core strategic differentiator. — Complexity: medium
- **Weapon ammo economy with pickups/regen** — Limited ammo forces weapon switching and creates scarcity decisions. Ammo pickups on the map create control points and movement incentives. Most browser games use infinite ammo or simple cooldowns. — Complexity: medium

### World & Environment

- **Procedural terrain that affects gameplay** — Not just visual variety — terrain that creates tactical situations. Mountain ridges for cover, valleys for ambushes, open plains for dogfights. Each match plays differently because the map is different. — Complexity: high
- **Destructible ground structures** — Buildings/targets that visibly break apart when bombed. Transforms the terrain from static backdrop to interactive element. Even simple "intact -> rubble" state changes feel great. — Complexity: medium
- **Dynamic map elements** — Simple additions like anti-air turrets, fuel depots that explode in chain reactions, or bridges. Creates memorable moments and map-specific tactics. — Complexity: high

### Game Feel & Polish

- **Camera shake and impact feedback** — Screenshake on firing heavy weapons, camera kick on taking damage, zoom effect on explosions. These "juice" effects are what separate "functional" from "fun." Most browser games underinvest here. — Complexity: low
- **Smoke trails and damage states** — Helicopter trailing smoke at low HP, engine fire before destruction. Gives both players information (opponent is wounded — press the attack) and dramatic tension. — Complexity: low
- **Kill cam / replay moment** — Brief slow-motion or zoom on the killing blow. High-impact, low-cost way to make kills feel cinematic. — Complexity: medium
- **Radar/minimap** — Shows opponent position, ground targets, map boundaries. Elevates gameplay from "searching randomly" to "tactical positioning." Critical for making the large procedural terrain navigable. — Complexity: medium

### Progression & Replayability

- **Match statistics screen** — Post-match breakdown: shots fired, accuracy, ground kills vs air kills, damage dealt, time alive. Gives players something to compare and improve on. — Complexity: low
- **Best-of-N series** — Play a series of rounds (best of 3/5) rather than single matches. Creates arc and comeback potential. — Complexity: low
- **Helicopter class unlock or loadout customization** — Even simple choices (pick your weapon loadout before the match) add investment and personalization. — Complexity: medium


## Anti-Features

Things to deliberately NOT build. Each would add complexity without proportional value for this project's scope.

- **Networked multiplayer** — Scope explosion. Requires server infrastructure, latency compensation, state synchronization. The core value proposition is local split-screen. Network play is a different product.
- **AI opponents / single player** — Good game AI for 3D combat is extremely hard. Bad AI is worse than no AI. The game is designed for 2 humans. AI would consume enormous dev time for a mediocre result.
- **Audio/sound system** — Sounds massively improve feel, but are explicitly out of scope for v1. Adding audio infrastructure (Web Audio API, asset loading, spatial audio for 3D) is a full feature track. Revisit in v2.
- **Mobile / touch controls** — Split-screen on mobile is unplayable. Touch controls for helicopter flight are unsatisfying. Desktop keyboard is the correct input for this game.
- **Persistent progression / accounts** — No backend means no save state beyond localStorage. Progression systems (unlocks, ranks, stats over time) require persistence infrastructure that contradicts the "single HTML file" constraint.
- **Realistic flight simulation** — Collective pitch, tail rotor torque, autorotation, VRS — these make the game inaccessible and aren't fun for casual 2-player combat. "Sim-lite" means inspired by, not faithful to, real helicopter physics.
- **Large weapon variety / upgrade trees** — 3 weapon types (MG, rockets, bombs) is the sweet spot. More weapons require more balancing, more HUD space, more key bindings on an already-crowded keyboard. Diminishing returns.
- **Weather / time-of-day systems** — Fog, rain, night — each requires shader work, visibility mechanics, and UI adjustments. Cool but pure scope creep for v1.
- **Story / narrative elements** — No campaign, no characters, no lore. Pure arena combat. Narrative adds nothing to the 2-player competitive loop.
- **Map editor / user-generated content** — Procedural generation handles map variety. An editor is a second product masquerading as a feature.
- **Gamepad support** — Would be nice but adds input abstraction complexity and testing burden. Keyboard split is the validated approach. Gamepad is a v2 consideration.


## Feature Dependencies

Core dependency chains that constrain implementation order.

- **Split-screen rendering** requires **basic 3D scene + camera system** — can't split what doesn't exist yet
- **Helicopter flight** requires **physics loop (delta-time, velocity, gravity)** — controls need a simulation to act on
- **Terrain collision** requires **procedural terrain generation** + **collision detection system**
- **Weapons (all types)** require **projectile system** (spawn, travel, lifetime, collision)
- **Rockets and bombs** require **projectile system** + **explosion effect system**
- **Ground target scoring** requires **destructible structures** + **scoring system**
- **Bombs** require **altitude model** + **gravity-affected projectiles** — bombs must fall, not fly straight
- **Radar/minimap** requires **world coordinate system** + **opponent position tracking**
- **Helicopter classes** require **base helicopter with configurable stats** — build one helicopter well, then parameterize
- **Damage states (smoke/fire)** require **health system** + **particle effects**
- **Kill cam** requires **death event system** + **camera control independent of player input**
- **Match statistics** require **event tracking throughout the match** — must instrument from the start, hard to retrofit
- **Ammo pickups** require **world item system** + **collision detection with items**
- **Respawn** requires **death handling** + **spawn point selection** (away from opponent)
- **Game restart** requires **full state reset** — every system must be resettable, design for this early

### Critical Path (minimum playable game)

1. 3D scene + camera
2. Procedural terrain
3. Helicopter model + flight physics
4. Split-screen rendering
5. Keyboard input (2 players)
6. Projectile system + machine gun
7. Health system + damage
8. Collision detection (terrain + projectiles)
9. Death + respawn
10. Score system + win condition
11. Basic HUD (health, score, crosshair)

Everything else layers on top of this foundation.
