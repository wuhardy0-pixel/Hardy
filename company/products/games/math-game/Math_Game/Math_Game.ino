#include <LiquidCrystal.h>
#include <Keypad.h>
#include <EEPROM.h>

// 2026-12-08: same game, plus
//  - B changes the kind of sum: times, plus, minus, or a mix
//  - C starts a 60-second race; the best race score is saved on the board
//  - D shows how you are doing (right answers, streak, best)
//  - every 5 right in a row plays a fanfare
//  - the same sum never comes twice in a row, and the start screen says which key does what

// LCD pins: RS, E, D4, D5, D6, D7
LiquidCrystal lcd(7, 8, 9, 10, 11, 12);

// Buzzer pin
int buzzerPin = 6;

// Keypad setup
const byte ROWS = 4;
const byte COLS = 4;

char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'}
};

// Your keypad wiring
byte rowPins[ROWS] = {2, 3, 4, 5};
byte colPins[COLS] = {13, A0, A1, A2};

Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// Kinds of sums
const int MODE_TIMES = 0;
const int MODE_PLUS = 1;
const int MODE_MINUS = 2;
const int MODE_MIX = 3;
const int MODE_COUNT = 4;
const char* modeNames[MODE_COUNT] = {"Times", "Plus", "Minus", "Mix"};
int mode = MODE_TIMES;

// Game variables
int num1;
int num2;
char op = 'x';
int correctAnswer;
int lastNum1 = -1, lastNum2 = -1;

String userAnswer = "";

int score = 0;
int totalQuestions = 0;
int streak = 0;
int bestStreak = 0;

// 60-second race
bool racing = false;
unsigned long raceEnd = 0;
int raceScore = 0;
int raceBest = 0;
int lastSecondShown = -1;
const unsigned long raceLength = 60000UL;
const int raceAddr = 10;   // 2 bytes + 1 check byte in EEPROM

void setup() {
  pinMode(buzzerPin, OUTPUT);

  lcd.begin(16, 2);

  randomSeed(analogRead(A5));
  loadRaceBest();

  showStartScreen();
  startSound();
  delay(1400);

  // A quick key guide before the first sum
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("#=enter *=delete");
  lcd.setCursor(0, 1);
  lcd.print("A skip B C race");
  delay(2200);

  newQuestion();
}

void loop() {
  char key = keypad.getKey();

  if (key) {
    handleKey(key);
  }

  if (racing) {
    long left = (long)(raceEnd - millis());

    if (left <= 0) {
      finishRace();
    } else {
      int secs = (left + 999) / 1000;

      if (secs != lastSecondShown) {
        lastSecondShown = secs;
        showTimer(secs);

        // Tick for the last 5 seconds
        if (secs <= 5) tone(buzzerPin, 1200, 30);
      }
    }
  }
}

void showStartScreen() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Math Game!");
  lcd.setCursor(0, 1);
  lcd.print("Times under 10");
}

void makeQuestion() {
  int kind = mode;

  if (mode == MODE_MIX) kind = random(0, 3);

  if (kind == MODE_TIMES) {
    num1 = random(1, 10);   // 1 to 9
    num2 = random(1, 10);   // 1 to 9
    op = 'x';
    correctAnswer = num1 * num2;
  } else if (kind == MODE_PLUS) {
    num1 = random(2, 51);   // 2 to 50
    num2 = random(2, 51);
    op = '+';
    correctAnswer = num1 + num2;
  } else {
    num1 = random(5, 100);  // 5 to 99, never below zero
    num2 = random(1, num1 + 1);
    op = '-';
    correctAnswer = num1 - num2;
  }
}

void newQuestion() {
  // Never the same sum twice in a row
  int tries = 0;
  do {
    makeQuestion();
    tries++;
  } while (num1 == lastNum1 && num2 == lastNum2 && tries < 10);

  lastNum1 = num1;
  lastNum2 = num2;

  userAnswer = "";

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(num1);
  lcd.print(" ");
  lcd.print(op);
  lcd.print(" ");
  lcd.print(num2);
  lcd.print(" = ?");

  lcd.setCursor(0, 1);
  lcd.print("Ans:");

  if (racing) {
    lastSecondShown = -1;   // redraw the timer on the fresh screen
  }
}

void showTimer(int secs) {
  lcd.setCursor(13, 0);
  if (secs < 10) lcd.print(" ");
  lcd.print(secs);
  lcd.print("s");
}

void handleKey(char key) {
  // Number keys
  if (key >= '0' && key <= '9') {
    if (userAnswer.length() < 3) {
      userAnswer += key;
      tone(buzzerPin, 700, 30);   // key click sound
      showAnswer();
    }
  }

  // Clear answer
  else if (key == '*') {
    userAnswer = "";
    tone(buzzerPin, 300, 80);
    showAnswer();
  }

  // Enter answer
  else if (key == '#') {
    if (userAnswer.length() == 0) {
      tone(buzzerPin, 250, 60);   // nothing typed yet
      return;
    }
    checkAnswer();
  }

  // A = skip/new question
  else if (key == 'A') {
    tone(buzzerPin, 500, 100);
    streak = 0;
    newQuestion();
  }

  // B = next kind of sum
  else if (key == 'B') {
    if (racing) return;
    mode = (mode + 1) % MODE_COUNT;
    tone(buzzerPin, 880, 60);
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Mode: ");
    lcd.print(modeNames[mode]);
    lcd.setCursor(0, 1);
    lcd.print("B = change again");
    delay(1100);
    newQuestion();
  }

  // C = 60-second race (press again to stop)
  else if (key == 'C') {
    if (racing) {
      finishRace();
    } else {
      startRace();
    }
  }

  // D = how am I doing?
  else if (key == 'D') {
    showStats();
    newQuestion();
  }
}

void showAnswer() {
  lcd.setCursor(0, 1);
  lcd.print("Ans:            ");

  lcd.setCursor(4, 1);
  lcd.print(userAnswer);
}

void checkAnswer() {
  int answer = userAnswer.toInt();
  totalQuestions++;

  lcd.clear();

  if (answer == correctAnswer) {
    score++;
    streak++;
    if (streak > bestStreak) bestStreak = streak;
    if (racing) raceScore++;

    lcd.setCursor(0, 0);
    lcd.print("Correct!");

    if (streak >= 3) {
      lcd.print(" ");
      lcd.print(streak);
      lcd.print(" row");
    }

    lcd.setCursor(0, 1);
    if (racing) {
      lcd.print("Race:");
      lcd.print(raceScore);
    } else {
      lcd.print("Score:");
      lcd.print(score);
    }

    if (racing) {
      tone(buzzerPin, 1047, 90);    // quick ding so the race keeps moving
      delay(350);
    } else if (streak % 5 == 0) {
      streakFanfare();
    } else {
      correctSound();
    }
  } else {
    streak = 0;

    lcd.setCursor(0, 0);
    lcd.print("Wrong!");

    lcd.setCursor(0, 1);
    lcd.print(num1);
    lcd.print(op);
    lcd.print(num2);
    lcd.print("=");
    lcd.print(correctAnswer);

    if (racing) {
      tone(buzzerPin, 120, 200);
      delay(900);
    } else {
      fartSound();
    }
  }

  if (!racing) delay(1200);

  if (racing && (long)(raceEnd - millis()) <= 0) {
    finishRace();
    return;
  }

  newQuestion();
}

void startRace() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("60 second race!");
  lcd.setCursor(0, 1);
  lcd.print("Best: ");
  lcd.print(raceBest);

  // 3-2-1 countdown
  for (int i = 3; i > 0; i--) {
    lcd.setCursor(13, 1);
    lcd.print(i);
    tone(buzzerPin, 660, 120);
    delay(800);
  }
  tone(buzzerPin, 1320, 250);

  racing = true;
  raceScore = 0;
  streak = 0;
  raceEnd = millis() + raceLength;
  lastSecondShown = -1;

  newQuestion();
}

void finishRace() {
  racing = false;
  noTone(buzzerPin);

  bool record = raceScore > raceBest;

  if (record) {
    raceBest = raceScore;
    saveRaceBest();
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(record ? "NEW RECORD! " : "Time up! ");
  lcd.print(raceScore);

  lcd.setCursor(0, 1);
  lcd.print("Best race: ");
  lcd.print(raceBest);

  if (record) {
    streakFanfare();
  } else {
    startSound();
  }

  delay(2500);
  newQuestion();
}

void showStats() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Right ");
  lcd.print(score);
  lcd.print("/");
  lcd.print(totalQuestions);

  lcd.setCursor(0, 1);
  lcd.print("Row ");
  lcd.print(bestStreak);
  lcd.print(" Race ");
  lcd.print(raceBest);

  tone(buzzerPin, 880, 60);
  delay(2500);
}

void loadRaceBest() {
  // Byte 2 holds a check value so a fresh board starts at 0, not junk
  if (EEPROM.read(raceAddr + 2) == 0x4D) {
    raceBest = EEPROM.read(raceAddr) | (EEPROM.read(raceAddr + 1) << 8);
  } else {
    raceBest = 0;
  }
}

void saveRaceBest() {
  EEPROM.update(raceAddr, raceBest & 0xFF);
  EEPROM.update(raceAddr + 1, (raceBest >> 8) & 0xFF);
  EEPROM.update(raceAddr + 2, 0x4D);
}

void startSound() {
  tone(buzzerPin, 523, 100);
  delay(120);
  tone(buzzerPin, 659, 100);
  delay(120);
  tone(buzzerPin, 784, 150);
  delay(180);
  noTone(buzzerPin);
}

void correctSound() {
  // Happy correct sound
  tone(buzzerPin, 523, 100);  // C
  delay(120);
  tone(buzzerPin, 659, 100);  // E
  delay(120);
  tone(buzzerPin, 784, 100);  // G
  delay(120);
  tone(buzzerPin, 1047, 180); // high C
  delay(200);
  noTone(buzzerPin);
}

void streakFanfare() {
  // Bigger tune for 5 in a row and for a new race record
  int notes[] = {784, 784, 784, 1047, 988, 1047, 1319};
  int lens[]  = {90, 90, 90, 200, 90, 90, 300};
  for (int i = 0; i < 7; i++) {
    tone(buzzerPin, notes[i], lens[i]);
    delay(lens[i] + 30);
  }
  noTone(buzzerPin);
}

void fartSound() {
  // Funny fake fart noise
  for (int i = 0; i < 18; i++) {
    int freq = random(70, 160);
    tone(buzzerPin, freq, 35);
    delay(random(25, 55));
  }

  tone(buzzerPin, 90, 180);
  delay(200);

  for (int freq = 130; freq > 60; freq -= 5) {
    tone(buzzerPin, freq, 20);
    delay(25);
  }

  noTone(buzzerPin);
}
