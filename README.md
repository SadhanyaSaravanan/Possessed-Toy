# POSSESSED TOY

**Project ID:** G0236

## Project description

POSSESSED TOY is a browser-based 2D horror game built with HTML, CSS, JavaScript, and the Canvas API. Explore a haunted house, find clues, and track a toy that moves through connected rooms.

## Game concept

Explore the Living Room, Hallway, Bedroom, Kitchen, and Basement. The possessed toy patrols the house, may chase the player when it sees them, and can disappear and reappear. Avoid contact while searching for clues and tracking the toy.

## Technologies

- HTML5 for the page and interface
- CSS for the responsive layout and visual theme
- JavaScript ES modules for game logic
- Canvas 2D API for gameplay rendering
- Web Audio through local WAV files for ambience and sound effects

The project has no package installation or build step.

## Features

- Two playable levels: a no-pressure single-screen Living Room training stage and a timed hard Level 2
- Moving collision blockers and an expanded 75-second challenge in Level 2
- Score and countdown/timer HUD
- Five connected rooms with room-specific details, doors, and furniture
- Keyboard and touch movement, with collision checks for walls and furniture
- Possessed toy with patrol, player detection, chase, room navigation, hiding, and reappearance behaviors
- Three collectible clues, with on-screen objective and progress updates
- Three-point health system, damage feedback, Game Over, Victory, restart, pause, and main-menu options
- Canvas lighting, flashlight, flickering lights, dust, and suspense effects
- Sound controls and local audio files; unavailable audio is handled gracefully
- Responsive game layout and touch controls for smaller or touch-enabled screens
- An in-page How to Play guide

## Folder structure

```text
Possessed-Toy/
├── index.html
├── README.md
├── assets/
│   └── audio/
│       ├── ambience.wav
│       ├── collect.wav
│       ├── door.wav
│       ├── footstep.wav
│       └── toy.wav
├── css/
│   └── style.css
└── js/
    ├── atmosphere.js
    ├── audio.js
    ├── game.js
    ├── input.js
    ├── main.js
    ├── objectives.js
    ├── rooms.js
    └── toy.js
```

### JavaScript modules

- `main.js` connects the game to the page, buttons, and HUD.
- `game.js` manages the game loop, player movement, collisions, health, and game states.
- `input.js` handles keyboard and touch movement input.
- `rooms.js` defines room layouts, exits, collision geometry, and room drawing.
- `toy.js` implements the possessed toy's movement and AI.
- `objectives.js` manages clue collection and objective progress.
- `atmosphere.js` draws the lighting and visual effects.
- `audio.js` loads and controls the local sound files.

## Run the game in VS Code

1. Open VS Code and choose **File → Open Folder**.
2. Select the `Possessed-Toy` project folder.
3. Serve `index.html` from a local web server. For example, install the **Live Server** extension, right-click `index.html`, and choose **Open with Live Server**.
4. The game opens in your browser. Use the Start Game button to begin.

Opening the file directly may restrict browser audio loading. Using Live Server or another local web server is recommended for audio playback.

## Controls

| Action | Controls |
| --- | --- |
| Move | `W`, `A`, `S`, `D` or the arrow keys |
| Move on touch screens | Press and hold a direction on the on-screen pad |
| Pause or resume | `Escape`, `P`, or the Pause button |
| Restart after a result | `R` or the Restart Game button |
| Mute or unmute | Sound button |

## Game objectives

1. Level 1: collect the ribbon in the single-screen Living Room and stay near the toy for 3 seconds without a timer.
2. Continue to Level 2 for the timed hard challenge.
3. Find the doll's ribbon in the Living Room, the torn nursery note in the Bedroom, and the brass wind-up key in the Basement.
4. Avoid moving blockers and the toy while completing the objectives within 75 seconds.
5. After finding all clues, keep the visible toy within 175 pixels for 12 seconds to complete Level 2.
6. Avoid the toy: contact reduces the player's health.

## Possible future improvements

- Add more rooms, clues, and story outcomes.
- Add difficulty options and further tune the toy's behavior.
- Add volume controls beyond mute and unmute.
- Add automated tests for gameplay and room navigation.
- Add optional gamepad controls.
