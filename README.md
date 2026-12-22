# POSSESSED TOY

POSSESSED TOY is a browser-based 2D horror survival game built with HTML5, CSS, JavaScript, and the Canvas 2D API. Explore a haunted house, collect evidence, avoid a dangerous possessed toy, and uncover the trail left behind as the challenge becomes increasingly difficult.

The project uses no game engine or build step, making it suitable for beginners who want to study or run a complete JavaScript game locally.

## Game Story and Objective

You enter an abandoned haunted house where a possessed toy moves between rooms. The toy has scattered clues across the property, and you must gather the evidence before it catches you.

### Level 1: Training

Level 1 is a single-screen, no-time-limit training level set in the Living Room. Find the doll's ribbon, then keep the visible toy within 175 pixels for 3 seconds to complete the level and unlock Level 2.

### Level 2: Survival

Level 2 is a harder, timed challenge. Explore the connected Living Room, Hallway, Bedroom, Kitchen, and Basement within 75 seconds. Find all three clues and avoid moving blockers:

1. The doll's ribbon in the Living Room
2. The torn nursery note in the Bedroom
3. The brass wind-up key in the Basement

After collecting every clue, stay close to the visible toy for 12 seconds to win. If the player's health reaches zero or the timer expires, the result is defeat.

## Main Game Features

- Two complete levels with different objectives and difficulty
- A single-screen training stage with no time pressure
- A timed Level 2 challenge with moving collision blockers
- A possessed toy that patrols, chases, hides, reappears, and travels between rooms
- Three collectible clues and objective tracking
- Three-point player health system
- Score and timer HUD
- Canvas-based player, toy, room, and obstacle rendering
- Pause, resume, restart, mute, and main-menu controls
- Keyboard and touch-screen movement support
- Win, defeat, and Level 1 completion screens
- Responsive desktop and mobile interface

## Technologies Used

- **HTML5** - Page structure, Canvas element, interface controls, and accessibility markup
- **CSS3** - Responsive layout, horror-themed colors, HUD styling, menus, and touch controls
- **JavaScript ES Modules** - Game loop, input, objectives, level logic, and state management
- **Canvas 2D API** - Rooms, character sprites, lighting, obstacles, particles, and visual effects
- **Web Audio API** - Horror ambience and local gameplay sound effects

## Project Folder Structure

```text
Possessed-Toy/
|-- index.html
|-- README.md
|-- assets/
|   `-- audio/
|       |-- ambience.wav
|       |-- collect.wav
|       |-- door.wav
|       |-- footstep.wav
|       `-- toy.wav
|-- css/
|   `-- style.css
`-- js/
    |-- main.js
    |-- game.js
    |-- input.js
    |-- rooms.js
    |-- toy.js
    |-- objectives.js
    |-- atmosphere.js
    `-- audio.js
```

### Main JavaScript Modules

- `main.js` connects the page, buttons, touch controls, HUD, and game class.
- `game.js` manages the game loop, levels, player movement, score, timer, collisions, health, and result states.
- `input.js` handles keyboard and touch input.
- `rooms.js` defines room boundaries, exits, furniture, and collision geometry.
- `toy.js` controls patrol, chase, room travel, hiding, and reappearance behavior.
- `objectives.js` manages clue collection and objective progress.
- `atmosphere.js` renders darkness, flashlight effects, flickering lights, and dust.
- `audio.js` loads and controls the ambience and sound effects.

## How to Run the Game Locally

### Option 1: Use VS Code Live Server

1. Open VS Code.
2. Choose **File > Open Folder** and select the `Possessed-Toy` folder.
3. Install the **Live Server** extension if it is not already installed.
4. Right-click `index.html`.
5. Select **Open with Live Server**.

### Option 2: Use a Local Python Server

Python 3 may be available through a terminal with the `python` command:

```powershell
cd "C:\Users\sadha\OneDrive\Documents\Possessed-Toy"
python -m http.server 4173
```

Open `http://127.0.0.1:4173` in a modern browser.

Using a local web server is recommended because browsers may restrict audio or module loading when an HTML file is opened directly.

## Game Controls

| Action | Keyboard or Pointer Control |
| --- | --- |
| Move | `W`, `A`, `S`, `D` or the arrow keys |
| Move on a touch screen | Press and hold the on-screen direction pad |
| Pause or resume | `Escape`, `P`, or the Pause button |
| Restart after a result | `R` or the Restart Game button |
| Continue to Level 2 | Continue button shown after Level 1 |
| Mute or unmute audio | Sound button |
| Return to the main menu | Main Menu button |

## Audio and Visual Features

### Visual Atmosphere

- Limited flashlight beam
- Dynamic darkness and threatening vignette effects
- Flickering room lights
- Floating dust particles
- Room-specific furniture and environmental details
- Red damage feedback and invulnerability flashing
- Clear Level, Score, Timer, Room, Health, and Objective HUD elements

### Audio

The game includes local ambience and effects for footsteps, doors, clue collection, and the possessed toy. The audio button can mute or restore the entire sound system. If an audio file is unavailable, the game continues normally and reports the missing asset in the browser console.

## Playing Tips

- Explore carefully and remember the connected room entrances.
- Keep furniture between the player and the toy to reduce pursuit opportunities.
- Watch the HUD objective to locate the next clue.
- In Level 2, plan movement around the visible moving blockers.
- Pause the game when switching away from the browser.

## Future Improvements

- Add more levels and larger haunted-house maps
- Introduce additional enemy behaviors and difficulty settings
- Add player stamina and puzzle interactions
- Add volume and difficulty controls
- Add high-score and save-game storage
- Add gamepad and improved mobile controls
- Add an opening cutscene and multiple story endings
- Add automated gameplay and collision tests
