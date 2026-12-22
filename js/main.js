import { Game } from "./game.js";

function showError(message, error) {
  if (error) {
    console.error(message, error);
  } else {
    console.error(message);
  }

  const menu = document.getElementById("main-menu");
  if (!menu) {
    return;
  }

  let status = menu.querySelector("#gameStatus");
  if (!status) {
    status = document.createElement("p");
    status.id = "gameStatus";
    status.className = "game-status";
    status.setAttribute("role", "alert");
    menu.append(status);
  }
  status.textContent = message;
}

function setTextIfChanged(element, value) {
  if (element.textContent !== value) {
    element.textContent = value;
  }
}

function setAttributeIfChanged(element, name, value) {
  if (element.getAttribute(name) !== value) {
    element.setAttribute(name, value);
  }
}

function initializePage() {
  const canvas = document.getElementById("gameCanvas");
  const startButton = document.getElementById("startGameButton");
  const pauseButton = document.getElementById("pauseGameButton");
  const pauseMenu = document.getElementById("pauseMenu");
  const resumeButton = document.getElementById("resumeGameButton");
  const mainMenuButton = document.getElementById("mainMenuButton");
  const resultMenu = document.getElementById("resultMenu");
  const resultEyebrow = document.getElementById("resultEyebrow");
  const resultTitle = document.getElementById("resultTitle");
  const resultDescription = document.getElementById("resultDescription");
  const continueLevelButton = document.getElementById("continueLevelButton");
  const restartButton = document.getElementById("restartGameButton");
  const resultMainMenuButton = document.getElementById("resultMainMenuButton");
  const currentRoomDisplay = document.getElementById("currentRoomDisplay");
  const toyRoomDisplay = document.getElementById("toyRoomDisplay");
  const healthCard = document.getElementById("healthCard");
  const healthDisplay = document.getElementById("healthDisplay");
  const healthPips = document.getElementById("healthPips");
  const currentObjectiveDisplay = document.getElementById(
    "currentObjectiveDisplay",
  );
  const objectiveProgressLabel = document.getElementById(
    "objectiveProgressLabel",
  );
  const objectiveProgress = document.getElementById("objectiveProgress");
  const objectiveProgressBar = document.getElementById("objectiveProgressBar");
  const objectiveNotification = document.getElementById(
    "objectiveNotification",
  );
  const soundToggleButton = document.getElementById("soundToggleButton");
  const soundStatus = document.getElementById("soundStatus");
  const touchControls = document.getElementById("touchControls");
  const levelDisplay = document.getElementById("levelDisplay");
  const scoreDisplay = document.getElementById("scoreDisplay");
  const timerDisplay = document.getElementById("timerDisplay");

  if (!(canvas instanceof HTMLCanvasElement)) {
    showError('Cannot initialize the game: the canvas "#gameCanvas" is missing.');
    return;
  }

  if (!(startButton instanceof HTMLButtonElement)) {
    showError('Cannot initialize the game: the Start Game button is missing.');
    return;
  }

  if (
    !(pauseButton instanceof HTMLButtonElement) ||
    !(pauseMenu instanceof HTMLDivElement) ||
    !(resumeButton instanceof HTMLButtonElement) ||
    !(mainMenuButton instanceof HTMLButtonElement) ||
    !(resultMenu instanceof HTMLDivElement) ||
    !(resultEyebrow instanceof HTMLParagraphElement) ||
    !(resultTitle instanceof HTMLHeadingElement) ||
    !(resultDescription instanceof HTMLParagraphElement) ||
    !(continueLevelButton instanceof HTMLButtonElement) ||
    !(restartButton instanceof HTMLButtonElement) ||
    !(resultMainMenuButton instanceof HTMLButtonElement) ||
    !(currentRoomDisplay instanceof HTMLElement) ||
    !(toyRoomDisplay instanceof HTMLElement) ||
    !(healthCard instanceof HTMLDivElement) ||
    !(healthDisplay instanceof HTMLElement) ||
    !(healthPips instanceof HTMLDivElement) ||
    !(currentObjectiveDisplay instanceof HTMLParagraphElement) ||
    !(objectiveProgressLabel instanceof HTMLElement) ||
    !(objectiveProgress instanceof HTMLDivElement) ||
    !(objectiveProgressBar instanceof HTMLSpanElement) ||
    !(objectiveNotification instanceof HTMLParagraphElement) ||
    !(touchControls instanceof HTMLDivElement) ||
    !(levelDisplay instanceof HTMLElement) ||
    !(scoreDisplay instanceof HTMLElement) ||
    !(timerDisplay instanceof HTMLElement)
  ) {
    showError("Cannot initialize the game: the game interface is incomplete.");
    return;
  }

  const touchButtons = [
    ...touchControls.querySelectorAll("button[data-direction]"),
  ];
  const movementDirections = new Set(["up", "down", "left", "right"]);
  if (
    touchButtons.length !== movementDirections.size ||
    touchButtons.some(
      (button) =>
        !(button instanceof HTMLButtonElement) ||
        !movementDirections.has(button.dataset.direction),
    )
  ) {
    showError("Cannot initialize the game: the touch controls are incomplete.");
    return;
  }

  if (
    !(soundToggleButton instanceof HTMLButtonElement) ||
    !(soundStatus instanceof HTMLParagraphElement)
  ) {
    showError("Cannot initialize the game: the sound controls are missing.");
    return;
  }

  let game;
  try {
    game = new Game(canvas);
  } catch (error) {
    startButton.disabled = true;
    startButton.setAttribute("aria-disabled", "true");
    showError("The game could not be initialized.", error);
    return;
  }

  function syncGameHud(hudState) {
    setTextIfChanged(
      levelDisplay,
      hudState.level === 1 ? "1 - Training" : "2 - Hard",
    );
    setTextIfChanged(scoreDisplay, String(hudState.score));
    setTextIfChanged(timerDisplay, hudState.timer);
    setTextIfChanged(currentRoomDisplay, hudState.roomName);
    setTextIfChanged(toyRoomDisplay, hudState.toyRoomName);
    setTextIfChanged(
      healthDisplay,
      `${hudState.health} / ${hudState.maxHealth}`,
    );
    healthCard.classList.toggle("is-critical", hudState.health <= 1);
    let pipIndex = 0;
    for (const pip of healthPips.children) {
      pip.classList.toggle("is-filled", pipIndex < hudState.health);
      pipIndex += 1;
    }

    setTextIfChanged(currentObjectiveDisplay, hudState.objective);
    setTextIfChanged(objectiveProgressLabel, hudState.progressLabel);
    setAttributeIfChanged(
      objectiveProgress,
      "aria-valuemax",
      String(hudState.progressMax),
    );
    setAttributeIfChanged(
      objectiveProgress,
      "aria-valuenow",
      String(hudState.progressValue),
    );
    setAttributeIfChanged(
      objectiveProgress,
      "aria-valuetext",
      hudState.progressText,
    );
    const progressWidth = `${
      (hudState.progressValue / hudState.progressMax) * 100
    }%`;
    if (objectiveProgressBar.style.width !== progressWidth) {
      objectiveProgressBar.style.width = progressWidth;
    }
    setTextIfChanged(objectiveNotification, hudState.notification);
  }

  let lastState = game.state;
  function syncGameControls(state) {
    const previousState = lastState;
    const isPaused = state === "paused";
    const isGameOver = state === "game-over";
    const isVictory = state === "won";
    const isLevelComplete = state === "level-complete";
    const hasResult = isGameOver || isVictory || isLevelComplete;

    pauseMenu.hidden = !isPaused;
    resultMenu.hidden = !hasResult;
    continueLevelButton.hidden = !isLevelComplete;
    pauseButton.disabled = state !== "playing" && !isPaused;
    pauseButton.textContent = isPaused ? "Resume" : "Pause";
    pauseButton.setAttribute("aria-pressed", String(isPaused));
    if (state !== "playing") {
      for (const button of touchButtons) {
        button.setAttribute("aria-pressed", "false");
      }
    }
    startButton.disabled = state !== "ready";
    startButton.setAttribute("aria-disabled", String(startButton.disabled));

    if (isPaused && previousState !== "paused") {
      resumeButton.focus();
    } else if (hasResult && previousState !== state) {
      if (isLevelComplete) {
        resultEyebrow.textContent = "Training complete";
        resultTitle.textContent = "LEVEL 1 COMPLETE";
        resultDescription.textContent =
          "You are ready. Continue to the timed, obstacle-filled Level 2.";
        continueLevelButton.focus();
      } else {
        resultEyebrow.textContent = isGameOver
          ? "The trail ends here"
          : "You found the trail";
        resultTitle.textContent = isGameOver ? "GAME OVER" : "VICTORY";
        resultDescription.textContent = isGameOver
          ? "The possessed toy caught you. Gather your courage and try again."
          : "You tracked the possessed toy through the house. The trail is yours.";
        restartButton.focus();
      }
    } else if (state === "playing" && previousState !== "playing") {
      pauseButton.focus();
    } else if (state === "ready" && previousState !== "ready") {
      startButton.focus();
      startButton.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    lastState = state;
  }
  game.onHudUpdate = syncGameHud;
  syncGameHud(game.getHudState());
  game.onStateChange = syncGameControls;
  syncGameControls(game.state);

  startButton.addEventListener("click", () => {
    try {
      game.start();
      canvas.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      showError("The game could not be started.", error);
    }
  });

  pauseButton.addEventListener("click", () => {
    if (game.state === "paused") {
      game.start();
    } else {
      game.pause();
    }
  });

  resumeButton.addEventListener("click", () => {
    game.start();
  });

  mainMenuButton.addEventListener("click", () => {
    game.returnToMenu();
  });

  restartButton.addEventListener("click", () => {
    try {
      game.start();
    } catch (error) {
      showError("The game could not be restarted.", error);
    }
  });

  resultMainMenuButton.addEventListener("click", () => {
    game.returnToMenu();
  });

  continueLevelButton.addEventListener("click", () => {
    try {
      game.startLevelTwo();
      canvas.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      showError("Level 2 could not be started.", error);
    }
  });

  function keepFocusWithinMenu(event, firstButton, lastButton) {
    if (event.key !== "Tab") {
      return;
    }

    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault();
      lastButton.focus();
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault();
      firstButton.focus();
    }
  }

  pauseMenu.addEventListener("keydown", (event) => {
    keepFocusWithinMenu(event, resumeButton, mainMenuButton);
  });

  resultMenu.addEventListener("keydown", (event) => {
    const firstButton = continueLevelButton.hidden
      ? restartButton
      : continueLevelButton;
    keepFocusWithinMenu(event, firstButton, resultMainMenuButton);
  });

  soundToggleButton.addEventListener("click", () => {
    const muted = game.toggleAudio();
    soundToggleButton.textContent = muted ? "Unmute sound" : "Mute sound";
    soundToggleButton.setAttribute("aria-pressed", String(muted));
    soundToggleButton.setAttribute(
      "aria-label",
      muted ? "Unmute game audio" : "Mute game audio",
    );
    soundStatus.textContent = muted
      ? "Game audio is muted."
      : "Horror ambience and sound effects are on.";
  });

  for (const button of touchButtons) {
    const direction = button.dataset.direction;
    button.addEventListener("pointerdown", (event) => {
      if (game.state !== "playing") {
        return;
      }

      if (event.cancelable) {
        event.preventDefault();
      }
      button.setPointerCapture(event.pointerId);
      game.input.setTouchDirection(direction, true);
      button.setAttribute("aria-pressed", "true");
    });

    const releaseDirection = () => {
      game.input.setTouchDirection(direction, false);
      button.setAttribute("aria-pressed", "false");
    };
    button.addEventListener("pointerup", releaseDirection);
    button.addEventListener("pointercancel", releaseDirection);
    button.addEventListener("lostpointercapture", releaseDirection);
  }
}

initializePage();
