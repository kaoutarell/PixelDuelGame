"use client";
import React from "react";
import "./Rules.css";

export default function Rules({ onClose }: { onClose: () => void }) {
  return (
    <div className="rules-overlay fade-in">
      <div className="rules-modal pixel-border">
        <h2>📜 How the Game Works</h2>
        <ul>
          <li>
            🎯 Answer fresh general knowledge questions on a 6x6 board of 36
            tiles.
          </li>
          <li>⏳ You have 20 minutes to finish the game.</li>
          <li>💎 Earn a point for each correct answer. Reach 10 to win!</li>
          <li>❌ 5 mistakes and it&apos;s game over, whatever your score!</li>
          <li>
            🃏 Tap a bonus card to use it (once per game):
            <ul>
              <li>
                🔥 <strong>Fire</strong> — Skip the question
              </li>
              <li>
                ❤️ <strong>Heart</strong> — Make the right answer glow
              </li>
              <li>
                🌙 <strong>Moon</strong> — Remove one wrong answer, and one
                mistake if you have any
              </li>
              <li>
                💎 <strong>Diamond</strong> — +1 bonus point
              </li>
            </ul>
          </li>
          <li>
            🧠 Your score sets your level, from Sleepy Pixel to Pixel Genius.
          </li>
          <li>🏅 Answer all correctly with no errors to earn a badge!</li>
        </ul>
        <button className="button" onClick={onClose}>
          Got it!
        </button>
      </div>
    </div>
  );
}
