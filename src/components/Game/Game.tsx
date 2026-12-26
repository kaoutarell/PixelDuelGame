"use client";
import { useEffect, useRef, useState } from "react";
import Board from "../Board/Board";
import cards, { type CardEffect } from "./Card";
import {
  BOARD_SIZE,
  GAME_SECONDS,
  WIN_SCORE,
  formatTime,
  playSound,
  shuffle,
  type GameResult,
  type Outcome,
} from "@/lib/game";
import type { Deck } from "@/lib/deck";
import type { Profile } from "@/lib/profile";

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
  // A fixed deadline stays right even when a phone pauses timers in the background.
  const [deadline] = useState(() => Date.now() + GAME_SECONDS * 1000);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const finished = useRef(false);

  const current = questions[outcomes.length];
  const count = (o: Outcome) => outcomes.filter((x) => x === o).length;
  const correct = count("correct");
  const score = correct + (usedCards.includes("final-score") ? 1 : 0);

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
      win: score >= WIN_SCORE,
      perfect: correct === BOARD_SIZE,
    });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  // The game ends by itself when time runs out or every tile is done.
  useEffect(() => {
    if (timeLeft <= 0 || outcomes.length >= questions.length) finish();
  });

  const nextTile = (outcome: Outcome) => {
    setOutcomes((prev) => [...prev, outcome]);
    setRemovedOption(null);
    setRevealed(false);
  };

  const answer = (option: string) => {
    if (!current) return;
    if (option === current.answer) {
      playSound("won-diamond");
      setNotice("✅ Correct!");
      nextTile("correct");
    } else {
      playSound("lost");
      setNotice(`❌ It was: ${current.answer}`);
      nextTile("wrong");
    }
  };

  const playCard = (effect: CardEffect) => {
    if (!current || usedCards.includes(effect)) return;
    setUsedCards((prev) => [...prev, effect]);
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
        setNotice("🌙 One wrong answer removed!");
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
        {notice}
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
