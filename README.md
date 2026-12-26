# 🎮 Pixel Duel

![Next.js](https://img.shields.io/badge/Next.js-15.5-blue?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)
![Status](https://img.shields.io/badge/Status-In%20Development-yellow)
![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-red)
![Platform](https://img.shields.io/badge/Platform-Web-222?logo=web)

**Pixel Duel** is a retro-inspired digital board game built using **React (Next.js)**. The user is prompted to answer pixel-art-themed questions, using card-based bonuses to strategically enhance gameplay.

> You can access the game 👉🏻 [Here](https://pixel-duel-game.vercel.app/)

---

## 🛠️ Tech Stack

- ![Next.js](https://img.shields.io/badge/Next.js-15.5-blue?logo=next.js) **Next.js**
- ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react) **React**
- ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript) **TypeScript**
- 🎨 CSS Modules & pixel-style design
- 🖼️ Static assets (sprites, tiles, and sound effects)

---

## 🚀 Gameplay Overview

1. **Enter your name.** Your profile, pawn and history are saved in this browser under that name.
2. **Wait for the deck.** The AI writes new questions; the 20-minute timer starts once they are ready.
3. **Answer 36 tiles:** 9 each of math, physics, general knowledge and riddles. One point per correct answer.
4. **Reach 10 points to win, with fewer than 5 mistakes.** The 5th mistake ends the game as a loss, whatever the score. The game also ends when every tile is done, time runs out, or you press **Finish**.
5. **See your result:** win or loss, your level of intellect, then try again or open your history.

## 🃏 Bonus Cards

Tap a card to use it. Each card works **once** per game.

| Card       | Effect                                                  |
| ---------- | ------------------------------------------------------- |
| ❤️ Heart   | Makes the right answer glow (you still tap it to score) |
| 🔥 Fire    | Skips the current question                              |
| 🌙 Moon    | Removes one wrong answer, and one mistake if you have any |
| 💎 Diamond | Adds +1 to your score                                   |

## 🧠 Levels of Intellect

| Score | Level             |
| ----- | ----------------- |
| 33+   | 👑 Pixel Genius   |
| 26-32 | 🧠 Master Mind    |
| 18-25 | 🔮 Sharp Mage     |
| 10-17 | ⭐ Clever Cadet   |
| 5-9   | 🌱 Curious Sprite |
| 0-4   | 💤 Sleepy Pixel   |

Answer all 36 correctly to earn the 🏅 **Perfect Badge**.

---

## 🤖 How Questions Are Made

`src/app/api/questions/route.ts` makes three calls per game to a free Gemini model:

1. **Write:** 11 candidate questions per category on randomly chosen topics.
2. **Check twice, without the answer key:** one call solves every question, the other judges each option separately to catch questions with a second arguable answer. Only questions that pass both are kept.

If there are not enough verified questions, or the AI is unavailable, the built-in questions in `src/components/Board/Questions.tsx` fill the board.

## 💾 Data Storage

`src/lib/profile.ts` keeps profiles and history in the browser's `localStorage`. They do not sync between devices, and clearing browser data removes them.

## 🧪 Running Locally

```
git clone https://github.com/kaoutarell/pixel-duel-game.git
cd pixel-duel-game
npm install
echo "GEMINI_API_KEY=your-key" > .env.local
npm run dev
```

Get a free key at https://aistudio.google.com/apikey. Without a key the game still runs, using the built-in questions.

## 🌍 Deploying

Set `GEMINI_API_KEY` in the Vercel project's environment variables. Keep billing off on the Google project to stay on the free tier; when its daily quota runs out, the game uses the built-in questions.

## 📜 License

**All rights reserved ©**

<hr/>
<div align="center"> Made with 💜 by the butterfly dev for learning purposes </div>

> This project is the intellectual property of Kaoutar El Azzab. You may not copy, redistribute, modify, or use any part of this code, assets, or game mechanics without explicit written permission.

> This repository is provided for personal archival and demonstration purposes only.
