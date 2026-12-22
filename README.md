# POSSESSED TOY

**POSSESSED TOY** is a browser-based 2D horror survival game built with HTML5, CSS3, JavaScript ES modules, the Canvas 2D API, and Web Audio. Explore a haunted house, follow a dangerous toy's trail, collect clues, and complete two increasingly difficult levels.

The project has no game-engine dependencies or build step. It can be studied and run locally with a basic static web server.

## Table of Contents

- [Storyline](#storyline)
- [Objectives](#objectives)
- [Features](#features)
- [Technologies](#technologies)
- [Folder Structure](#folder-structure)
- [Setup Instructions](#setup-instructions)
- [Controls](#controls)
- [Gameplay Instructions](#gameplay-instructions)
- [Audio and Visual Features](#audio-and-visual-features)
- [Future Improvements](#future-improvements)

## Storyline

Something is moving through a haunted house. You enter the house to investigate the trail of a possessed toy that patrols the rooms, disappears, reappears in unexpected places, and chases anyone it detects.

Your task is to find evidence of what happened. Level 1 acts as training inside the Living Room. In Level 2, the investigation expands across the house as the danger, timing, and movement challenges intensify.

## Objectives

### Level 1: Training

Level 1 uses only the Living Room and has no countdown.

1. Move close to the doll's ribbon.
2. Automatic collection requires the player to be close enough and have a clear path.
3. After finding the ribbon, remain within 175 pixels of the visible toy for 3 seconds.
4. Use **Continue** to enter Level 2.

Level 1 does not allow the player outside the Living Room.

### Level 2: Hard Survival

Level 2 starts with a 75-second timer and three active clues:

1. The doll's ribbon in the Living Room
2. The torn nursery note in the Bedroom
3. The brass wind-up key in the Basement

After collecting all three clues, keep the visible toy within 175 pixels for 12 seconds. The player wins after the full tracking time is accumulated. Contact with the toy removes health, and Level 2 ends in defeat if health reaches zero or the timer reaches zero.

## Features

- Two playable levels: Level 1 training and Level 2 timed survival
- Possessed toy patrol, line-of-sight detection, chase, route navigation, hiding, and reappearance
- Five connected room areas: Living Room, Hallway, Bedroom, Kitchen, and Basement
- Wall and furniture collision detection with smooth substep movement
- Moving collision blockers in Level 2
- Automatic clue pickup with on-screen notifications
- Three-point health system with damage flashing and invulnerability time
- Score, level, timer, room, health, and objective HUD
- Pause, resume, restart, Continue, mute, and Main Menu controls
- Keyboard and touch-pad movement
- Victory, defeat, Level 1 completion, pause, and ready states
- Responsive layout and Canvas rendering at 960 x 540 logical resolution

## Technologies

| Technology | Use |
| --- | --- |
| HTML5 | Page structure, dialogs, HUD, touch controls, and Canvas element |
| CSS3 | Responsive horror-themed layout and interface styling |
| JavaScript ES modules | Game state, levels, input, objectives, AI, and audio control |
| HTML Canvas 2D API | 2D room, character, obstacle, and atmosphere rendering |
| Web Audio API | Ambience and local WAV sound effects |

No package manager, dependency installation, or build command is required.

## Folder Structure

```text
Possessed-Toy/
|-- index.html          # Main page and game interface
|-- README.md           # Project documentation
|-- assets/
|   `-- audio/
|       |-- ambience.wav
|       |-- collect.wav
|       |-- door.wav
|       |-- footstep.wav
|       `-- toy.wav
|-- css/
|   `-- style.css       # Page and responsive game styling
`-- js/
    |-- main.js         # Interface and HUD wiring
    |-- game.js         # Game loop, levels, physics, states, and score
    |-- input.js        # Keyboard and touch input
    |-- rooms.js        # Room layout and collision geometry
    |-- toy.js          # Toy movement and chase behavior
    |-- objectives.js   # Clue collection and objectives
    |-- atmosphere.js   # Lighting, darkness, and particles
    `-- audio.js        # Audio loading and playback
```

## Setup Instructions

### VS Code with Live Server

1. Open VS Code.
2. Select **File > Open Folder**.
3. Open the `Possessed-Toy` folder.
4. Install the Live Server extension if needed.
5. Right-click `index.html` and choose **Open with Live Server**.

### Python Static Server

If Python 3 is available:

```powershell
cd "C:\Users\sadha\OneDrive\Documents\Possessed-Toy"
python -m http.server 4173
```

Then open `http://127.0.0.1:4173` in a modern browser.

A local server is recommended because browser restrictions can prevent ES modules and local audio from loading correctly when `index.html` is opened directly.

## Controls

| Action | Control |
| --- | --- |
| Move up | `W` or `ArrowUp` |
| Move down | `S` or `ArrowDown` |
| Move left | `A` or `ArrowLeft` |
| Move right | `D` or `ArrowRight` |
| Pause or resume | `Escape`, `P`, or the Pause/Resume button |
| Restart a result | `R` or Restart Game |
| Continue to Level 2 | Continue button after Level 1 |
| Mute or unmute audio | Sound button |
| Return to the main menu | Main Menu |
| Move on touch devices | Press and hold the direction-pad buttons |

## Gameplay Instructions

1. Select **Start Game**.
2. Move around using the keyboard or touch controls.
3. In Level 1, collect the ribbon and stay near the toy for 3 seconds.
4. Select **Continue** after the Level 1 completion screen.
5. In Level 2, move through the Hallway and other connected rooms.
6. Follow the Current Objective text and progress bar to find each clue.
7. Collect the ribbon in the Living Room, the nursery note in the Bedroom, and the wind-up key in the Basement.
8. Avoid moving blockers and the toy. Contact reduces health.
9. After all clues are found, remain within 175 pixels of the visible toy for 12 seconds.
10. Complete Level 2 before the 75-second timer expires.
11. Use Pause or Resume to control the game and Restart Game after victory or defeat.

The HUD reports Level, Score, Time, Current Room, Toy Last Seen, Health, and the active objective.

## Audio and Visual Features

### Visual Features

- 960 x 540 HTML Canvas rendering
- Haunted-room floor plans and furniture
- Player flashlight beam
- Darkness, room-light flicker, dust, and threat-vignette effects
- Moving, visually marked Level 2 blockers
- Red damage flash and invulnerability flicker
- Hidden-toy and room-name HUD updates

### Audio Files

The project uses these local files:

- `ambience.wav` - looped horror ambience
- `footstep.wav` - player movement
- `door.wav` - room transition
- `collect.wav` - clue pickup
- `toy.wav` - toy appearance and contact feedback

The sound button mutes or restores audio. Missing or unavailable audio is handled by continuing gameplay without the failed asset.

## Future Improvements

- Add more rooms and clue types
- Add configurable difficulty and audio volume
- Add additional enemy patterns and random encounter variations
- Add save data and persistent high scores
- Add gamepad and keyboard accessibility improvements
- Add a story introduction and multiple endings
- Add automated movement, collision, objective, and result-state tests
## Development Progress

Possessed Toy is a 2D horror game developed using HTML, CSS and JavaScript.

### Current Features
- Game project structure
- Main game interface
- Horror game environment