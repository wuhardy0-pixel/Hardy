#include <LiquidCrystal.h>
#include <EEPROM.h>

// 2026-12-08: game-over screen shown once (no more endless sad beeps), gentler
// difficulty (a new level every 4 points), 3 lives shown on screen, lasers never
// appear on top of you, plus a saved best score, a slow-motion clock power-up and
// a little tune for each new level.

// LCD pins: RS, E, D4, D5, D6, D7
LiquidCrystal lcd(7, 8, 9, 10, 11, 12);

// Joystick pins
int xPin = A0;
int yPin = A1;
int buttonPin = 2;

// Buzzer pin
int buzzerPin = 6;

// LCD size
const int width = 16;
const int height = 2;

// Player
int playerX = 1;
int playerY = 0;

// Lives
int lives = 3;
const int startLives = 3;
const int maxLives = 4;

bool invincible = false;
unsigned long invincibleStartTime = 0;
int invincibleTime = 1200;

// Lasers / bullets
const int maxLasers = 4;

int laserX[maxLasers];
int laserY[maxLasers];
int laserDX[maxLasers];
bool laserActive[maxLasers];

int activeLaserCount = 1;

// Power-up (kind 0 = star: +1 life, kind 1 = clock: slow motion)
int powerX = -1;
int powerY = -1;
bool powerActive = false;
int powerKind = 0;

// Slow motion from the clock power-up
bool slowMo = false;
unsigned long slowMoStart = 0;
const unsigned long slowMoTime = 5000;

// Level, best score (kept in EEPROM so it survives switching off)
int level = 1;
int bestScore = 0;
bool newBest = false;
const int bestAddr = 0;      // 2 bytes + 1 check byte
bool gameOverShown = false;
unsigned long gameOverTime = 0;

// Game state
int score = 0;
bool gameOver = false;

// Timing
unsigned long lastPlayerMoveTime = 0;
unsigned long lastLaserMoveTime = 0;
unsigned long lastLCDUpdateTime = 0;
unsigned long lastMusicTime = 0;

int playerMoveDelay = 220;
int laserMoveDelay = 450;   // was 900: the first laser took 14 seconds to cross
int lcdUpdateDelay = 150;

// Catchy arcade music
int musicNotes[] = {
  523, 659, 784, 659,
  587, 698, 880, 698,
  659, 784, 988, 784,
  698, 880, 1047, 880
};

int musicDurations[] = {
  90, 90, 120, 90,
  90, 90, 120, 90,
  90, 90, 140, 90,
  90, 90, 180, 90
};

int musicIndex = 0;
int musicDelay = 140;
const int musicLength = 16;

// Custom laser circle
byte laserChar[8] = {
  B00000,
  B01110,
  B11111,
  B11111,
  B11111,
  B01110,
  B00000,
  B00000
};

// Custom power-up star
byte powerChar[8] = {
  B00100,
  B10101,
  B01110,
  B11111,
  B01110,
  B10101,
  B00100,
  B00000
};

// Custom clock (slow motion)
byte clockChar[8] = {
  B00000,
  B01110,
  B10101,
  B10111,
  B10001,
  B01110,
  B00000,
  B00000
};

// Heart for the lives screen
byte heartChar[8] = {
  B00000,
  B01010,
  B11111,
  B11111,
  B01110,
  B00100,
  B00000,
  B00000
};

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(buzzerPin, OUTPUT);

  lcd.begin(16, 2);
  lcd.createChar(0, laserChar);
  lcd.createChar(1, powerChar);
  lcd.createChar(2, clockChar);
  lcd.createChar(3, heartChar);

  loadBest();

  randomSeed(analogRead(A5));

  showStartScreen();
}

void loop() {
  if (gameOver) {
    // Draw the game-over screen and play the sad tune only once
    if (!gameOverShown) {
      showGameOver();
      gameOverShown = true;
      gameOverTime = millis();
    }

    // Short wait so a button already held at the crash doesn't skip the score
    if (millis() - gameOverTime > 800 && digitalRead(buttonPin) == LOW) {
      while (digitalRead(buttonPin) == LOW) delay(10);
      delay(100);
      resetGame();
    }

    return;
  }

  playMusic();

  if (invincible && millis() - invincibleStartTime > invincibleTime) {
    invincible = false;
  }

  if (slowMo && millis() - slowMoStart > slowMoTime) {
    slowMo = false;
  }

  readJoystick();

  if (gameOver) return;

  int currentDelay = slowMo ? laserMoveDelay * 2 : laserMoveDelay;

  if (millis() - lastLaserMoveTime >= (unsigned long)currentDelay) {
    moveLasers();
    lastLaserMoveTime = millis();
  }

  if (millis() - lastLCDUpdateTime >= lcdUpdateDelay) {
    drawGame();
    lastLCDUpdateTime = millis();
  }
}

void showStartScreen() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Laser Dodge!");

  lcd.setCursor(0, 1);
  lcd.print("Press joystick");

  unsigned long shown = millis();
  bool page = false;

  while (digitalRead(buttonPin) == HIGH) {
    // Every 2 seconds, switch line 2 between "press" and the best score
    if (millis() - shown > 2000) {
      page = !page;
      shown = millis();
      lcd.setCursor(0, 1);
      if (page) {
        lcd.print("Best: ");
        lcd.print(bestScore);
        lcd.print("        ");
      } else {
        lcd.print("Press joystick  ");
      }
    }
    tone(buzzerPin, 523, 80);
    delay(250);
    tone(buzzerPin, 784, 80);
    delay(250);
  }

  noTone(buzzerPin);
  delay(300);
  resetGame();
}

void resetGame() {
  playerX = 1;
  playerY = 0;

  lives = startLives;
  score = 0;
  level = 1;
  newBest = false;
  gameOver = false;
  gameOverShown = false;
  invincible = false;
  slowMo = false;

  activeLaserCount = 1;
  laserMoveDelay = 450;

  powerActive = false;
  powerX = -1;
  powerY = -1;

  for (int i = 0; i < maxLasers; i++) {
    laserActive[i] = false;
  }

  // Show the lives before the first laser
  lcd.clear();
  lcd.setCursor(3, 0);
  lcd.print("Dodge! ");
  for (int i = 0; i < lives; i++) lcd.write(byte(3));
  lcd.setCursor(1, 1);
  lcd.print("Move: joystick");
  delay(1200);

  spawnLaser(0);

  lastLaserMoveTime = millis();
  lastPlayerMoveTime = millis();
  lastLCDUpdateTime = millis();
  lastMusicTime = millis();

  lcd.clear();
  drawGame();
}

void playMusic() {
  if (millis() - lastMusicTime >= musicDelay) {
    tone(buzzerPin, musicNotes[musicIndex], musicDurations[musicIndex]);

    musicIndex++;

    if (musicIndex >= musicLength) {
      musicIndex = 0;
    }

    lastMusicTime = millis();
  }
}

void readJoystick() {
  int xValue = analogRead(xPin);
  int yValue = analogRead(yPin);

  if (millis() - lastPlayerMoveTime >= playerMoveDelay) {
    bool moved = false;

    // Fixed mapping for your joystick

    // Push up
    if (xValue > 650) {
      playerY = 0;
      moved = true;
    }

    // Push down
    else if (xValue < 350) {
      playerY = 1;
      moved = true;
    }

    // Push right
    else if (yValue > 650) {
      playerX++;
      if (playerX >= width) playerX = width - 1;
      moved = true;
    }

    // Push left
    else if (yValue < 350) {
      playerX--;
      if (playerX < 0) playerX = 0;
      moved = true;
    }

    if (moved) {
      tone(buzzerPin, 600, 25);
      lastPlayerMoveTime = millis();
      checkPowerUp();
      checkCollision();
    }
  }
}

void moveLasers() {
  for (int i = 0; i < activeLaserCount; i++) {
    if (!laserActive[i]) {
      spawnLaser(i);
      continue;
    }

    // Move freely after spawning
    laserX[i] += laserDX[i];

    if (laserX[i] == playerX && laserY[i] == playerY) {
      hitPlayer();
      return;
    }

    if (laserX[i] < 0 || laserX[i] >= width) {
      score++;
      tone(buzzerPin, 900, 40);

      updateDifficulty();

      // Power-up appears every 5 points
      if (!powerActive && score > 0 && score % 5 == 0) {
        spawnPowerUp();
      }

      laserActive[i] = false;
      spawnLaser(i);
    }
  }

  checkPowerUp();
}

void hitPlayer() {
  if (invincible) {
    return;
  }

  lives--;

  tone(buzzerPin, 120, 400);

  if (lives <= 0) {
    gameOver = true;
    return;
  }

  // Show how many lives are left
  lcd.clear();
  lcd.setCursor(4, 0);
  lcd.print("OUCH!");
  lcd.setCursor(4, 1);
  for (int i = 0; i < lives; i++) lcd.write(byte(3));
  delay(900);

  invincible = true;
  invincibleStartTime = millis();

  playerX = 1;
  playerY = 0;

  for (int i = 0; i < maxLasers; i++) {
    laserActive[i] = false;
  }

  for (int i = 0; i < activeLaserCount; i++) {
    spawnLaser(i);
  }

  // Give a moment to get ready after the OUCH screen
  lastLaserMoveTime = millis();
}

void spawnLaser(int i) {
  int tries = 0;

  while (tries < 20) {
    int side = random(0, 2);
    int newX;
    int newDX;

    if (side == 0) {
      newX = width - 1;
      newDX = -1;
    } else {
      newX = 0;
      newDX = 1;
    }

    int newY = random(0, 2);

    // Never appear on, or right next to, the player
    bool tooClose = (newY == playerY && abs(newX - playerX) < 3);

    if (!tooClose && isSafeLaserSpot(newX, newY)) {
      laserX[i] = newX;
      laserY[i] = newY;
      laserDX[i] = newDX;
      laserActive[i] = true;
      return;
    }

    tries++;
  }

  laserActive[i] = false;
}

bool isSafeLaserSpot(int newX, int newY) {
  for (int i = 0; i < maxLasers; i++) {
    if (!laserActive[i]) continue;

    // Opposite rows need at least 1 empty column between them.
    // Distance must be 2 or more.
    if (laserY[i] != newY) {
      if (abs(laserX[i] - newX) < 2) {
        return false;
      }
    }

    // Same row bullets should not stack too close.
    if (laserY[i] == newY) {
      if (abs(laserX[i] - newX) < 2) {
        return false;
      }
    }
  }

  return true;
}



void updateDifficulty() {
  // A new level every 4 points (it used to jump to full speed after 3 points)
  int newLevel = 1 + score / 4;

  if (newLevel > level) {
    level = newLevel;
    levelUpTune();
  }

  activeLaserCount = 1 + (level - 1) / 2 + (level > 1 ? 1 : 0);

  if (activeLaserCount > maxLasers) {
    activeLaserCount = maxLasers;
  }

  laserMoveDelay = 450 - ((level - 1) * 40);

  if (laserMoveDelay < 190) {
    laserMoveDelay = 190;
  }

  for (int i = 0; i < activeLaserCount; i++) {
    if (!laserActive[i]) {
      spawnLaser(i);
    }
  }
}

void spawnPowerUp() {
  powerX = random(2, width - 2);
  powerY = random(0, 2);

  if (powerX == playerX && powerY == playerY) {
    powerX = width - 3;
    powerY = 1 - playerY;
  }

  // Every other power-up (and always when lives are full) is a slow-motion clock
  powerKind = (lives >= maxLives || (score / 5) % 2 == 0) ? 1 : 0;
  powerActive = true;
}

void checkPowerUp() {
  if (powerActive && playerX == powerX && playerY == powerY) {
    if (powerKind == 1) {
      slowMo = true;
      slowMoStart = millis();
    } else {
      lives = lives + 1;
    }

    if (lives > maxLives) {
      lives = maxLives;
    }

    tone(buzzerPin, 1000, 100);
    delay(80);
    tone(buzzerPin, 1400, 120);

    powerActive = false;
    powerX = -1;
    powerY = -1;
  }
}

void checkCollision() {
  if (invincible) {
    return;
  }

  for (int i = 0; i < activeLaserCount; i++) {
    if (laserActive[i] && laserX[i] == playerX && laserY[i] == playerY) {
      hitPlayer();
      return;
    }
  }
}

void drawGame() {
  lcd.clear();

  for (int y = 0; y < height; y++) {
    lcd.setCursor(0, y);

    for (int x = 0; x < width; x++) {
      bool printed = false;

      if (x == playerX && y == playerY) {
        if (invincible && ((millis() / 200) % 2 == 0)) {
          lcd.print(" ");
        } else {
          lcd.print("A");
        }

        printed = true;
      }

      if (!printed && powerActive && x == powerX && y == powerY) {
        lcd.write(byte(powerKind == 1 ? 2 : 1));
        printed = true;
      }

      for (int i = 0; i < activeLaserCount; i++) {
        if (!printed && laserActive[i] && laserX[i] == x && laserY[i] == y) {
          lcd.write(byte(0));
          printed = true;
        }
      }

      if (!printed) {
        lcd.print(" ");
      }
    }
  }
}

void showGameOver() {
  noTone(buzzerPin);

  if (score > bestScore) {
    bestScore = score;
    newBest = true;
    saveBest();
  }

  tone(buzzerPin, 300, 150);
  delay(150);
  tone(buzzerPin, 200, 150);
  delay(150);
  tone(buzzerPin, 100, 300);

  lcd.clear();

  lcd.setCursor(0, 0);
  lcd.print(newBest ? "NEW BEST! " : "GAME OVER ");
  lcd.print("Lv");
  lcd.print(level);

  lcd.setCursor(0, 1);
  lcd.print("Score:");
  lcd.print(score);
  lcd.print(" Best:");
  lcd.print(bestScore);

  delay(300);

  if (newBest) {
    // Victory fanfare for a new record
    int fan[] = {523, 659, 784, 1047, 784, 1047};
    for (int i = 0; i < 6; i++) {
      tone(buzzerPin, fan[i], 110);
      delay(130);
    }
    noTone(buzzerPin);
  }
}

void levelUpTune() {
  tone(buzzerPin, 784, 70);
  delay(80);
  tone(buzzerPin, 988, 70);
  delay(80);
  tone(buzzerPin, 1319, 120);
  delay(130);
}

void loadBest() {
  // Byte 2 holds a check value so a fresh board starts at 0, not junk
  if (EEPROM.read(bestAddr + 2) == 0x42) {
    bestScore = EEPROM.read(bestAddr) | (EEPROM.read(bestAddr + 1) << 8);
  } else {
    bestScore = 0;
  }
}

void saveBest() {
  EEPROM.update(bestAddr, bestScore & 0xFF);
  EEPROM.update(bestAddr + 1, (bestScore >> 8) & 0xFF);
  EEPROM.update(bestAddr + 2, 0x42);
}