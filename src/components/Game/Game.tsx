"use client";
import { useEffect, useRef, useState } from "react";
import Board from "../Board/Board";
import cards, { type CardEffect } from "./Card";
import {
  BOARD_SIZE,
  GAME_SECONDS,
  MAX_MISTAKES,
  WIN_SCORE,
  formatTime,
  playSound,
  shuffle,
  type GameResult,
  type Outcome,
} from "@/lib/game";
import type { Deck } from "@/lib/deck";
import type { Profile } from "@/lib/profile";

const MISSED_ANSWER_MS = 5000;

export default function Game({
  profile,
  deck,
  onBack,
  onFinish,
}: {
  profile: Profile;
  deck: Deck;
  onBack: () => void;
  onFinish: (result: GameResult) => void;
}) {
  const { questions, aiCount } = deck;
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [usedCards, setUsedCards] = useState<CardEffect[]>([]);
  const [removedOption, setRemovedOption] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [notice, setNotice] = useState("Tap a card to use its power");
  // Right answer to the last missed tile. A new object each time restarts the countdown.
  const [missed, setMissed] = useState<{ answer: string } | null>(null);
  const [forgiven, setForgiven] = useState(0); // mistakes taken away by the moon card
  // A fixed deadline stays right even when a phone pauses timers in the background.
  const [deadline] = useState(() => Date.now() + GAME_SECONDS * 1000);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const finished = useRef(false);

  const current = questions[outcomes.length];
  const count = (o: Outcome) => outcomes.filter((x) => x === o).length;
  const correct = count("correct");
  const score = correct + (usedCards.includes("final-score") ? 1 : 0);

  const mistakes = count("wrong") - forgiven;
  const gameOver = mistakes >= MAX_MISTAKES;

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onFinish({
      playedAt: new Date().toISOString(),
      score,
      correct,
      wrong: count("wrong"),
      skipped: count("skipped"),
      secondsUsed: GAME_SECONDS - timeLeft,
      win: score >= WIN_SCORE && !gameOver,
      gameOver,
      perfect: correct === BOARD_SIZE,
    });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  // The game ends by itself on too many mistakes, no time left, or a finished board.
  useEffect(() => {
    if (gameOver || timeLeft <= 0 || outcomes.length >= questions.length) finish();
  });

  useEffect(() => {
    if (!missed) return;
    const timer = setTimeout(() => setMissed(null), MISSED_ANSWER_MS);
    return () => clearTimeout(timer);
  }, [missed]);

  const nextTile = (outcome: Outcome) => {
    setOutcomes((prev) => [...prev, outcome]);
    setRemovedOption(null);
    setRevealed(false);
  };

  const answer = (option: string) => {
    if (!current) return;
    if (option === current.answer) {
      playSound("won-diamond");
      setMissed(null);
      setNotice("✅ Correct!");
      nextTile("correct");
    } else {
      playSound("lost");
      setNotice("");
      setMissed({ answer: current.answer });
      nextTile("wrong");
    }
  };

  const playCard = (effect: CardEffect) => {
    if (!current || usedCards.includes(effect)) return;
    setUsedCards((prev) => [...prev, effect]);
    setMissed(null);
    switch (effect) {
      case "reveal":
        playSound("won-life");
        setRevealed(true);
        setNotice("❤️ The right answer is glowing: tap it!");
        break;
      case "skip":
        playSound("retro-notif");
        setNotice("🔥 Question skipped!");
        nextTile("skipped");
        break;
      case "hint":
        playSound("won-boost");
        setRemovedOption(
          shuffle(current.options.filter((o) => o !== current.answer))[0]
        );
        if (mistakes > 0) {
          setForgiven(1);
          setNotice("🌙 One wrong answer and one mistake removed!");
        } else {
          setNotice("🌙 One wrong answer removed!");
        }
        break;
      case "final-score":
        playSound("won-diamond");
        setNotice("💎 +1 bonus point added!");
        break;
    }
  };

  return (
    <div className="game board-theme">
      <button className="back-button" onClick={onBack}>
        ← Back
      </button>
      <h1>Pixel Duel</h1>
      <div className="deck-tag">
        {aiCount > 0 ? "✨ Fresh AI deck" : "📼 Classic deck"}
      </div>
      <div
        className="mistakes"
        role="img"
        aria-label={`${mistakes} of ${MAX_MISTAKES} mistakes`}
      >
        Mistakes
        {Array.from({ length: MAX_MISTAKES }, (_, i) => (
          <span key={i} className={i < mistakes ? "pip lost" : "pip"} />
        ))}
      </div>
      <div className="top-bar">
        <div className="player-name">
          <span className="player-label">{profile.name}</span> 💎 {score}
        </div>
        <div className="timer">⏱️ {formatTime(timeLeft)}</div>
        <button className="button finish-button" onClick={finish}>
          Finish
        </button>
      </div>
      {timeLeft <= 120 && (
        <div className="alert">⏳ Less than 2 minutes left!</div>
      )}
      <div className="card-deck">
        {cards.map((card) => {
          const used = usedCards.includes(card.effect);
          return (
            <button
              key={card.name}
              className={`card-button ${used ? "used" : ""}`}
              disabled={used}
              onClick={() => playCard(card.effect)}
            >
              <img
                src={card.img}
                alt={`${card.name} card`}
                className="card-img pixel-border"
              />
              <span>{used ? "Used" : card.label}</span>
            </button>
          );
        })}
      </div>
      <div className="notice" role="status">
        {missed ? `❌ It was: ${missed.answer}` : notice}
      </div>
      <Board
        questions={questions}
        outcomes={outcomes}
        avatar={profile.avatar}
        removedOption={removedOption}
        revealed={revealed}
        onAnswer={answer}
      />
    </div>
  );
}
