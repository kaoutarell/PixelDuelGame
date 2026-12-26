"use client";
import { BOARD_SIZE, type Outcome, type Question } from "@/lib/game";
import type { Avatar } from "@/lib/profile";

type BoardProps = {
  questions: Question[];
  outcomes: Outcome[]; // one per finished tile
  avatar: Avatar;
  removedOption: string | null; // moon card
  revealed: boolean; // heart card
  onAnswer: (option: string) => void;
};

export default function Board({
  questions,
  outcomes,
  avatar,
  removedOption,
  revealed,
  onAnswer,
}: BoardProps) {
  const currentIndex = outcomes.length;
  const current = questions[currentIndex];

  return (
    <div className="board">
      {current && (
        <div className="question-popup" key={currentIndex}>
          <div className="question-meta">
            Tile {currentIndex + 1}/{BOARD_SIZE} · {current.type}
          </div>
          <h3>{current.question}</h3>
          <div className="options">
            {current.options
              .filter((opt) => opt !== removedOption)
              .map((opt) => (
                <button
                  key={opt}
                  className={
                    revealed && opt === current.answer ? "revealed" : undefined
                  }
                  onClick={() => onAnswer(opt)}
                >
                  {opt}
                </button>
              ))}
          </div>
        </div>
      )}
      <div className="grid">
        {questions.map((q, idx) => (
          <div
            key={idx}
            className={`cell ${idx === currentIndex ? "active" : ""} ${
              outcomes[idx] ?? ""
            }`}
            style={{ backgroundImage: `url(/assets/tiles/sm/${q.type}.png)` }}
          >
            {idx === currentIndex && (
              <img
                src={`/assets/shapes/${avatar}-s.png`}
                alt="You are here"
                className="pawn"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
