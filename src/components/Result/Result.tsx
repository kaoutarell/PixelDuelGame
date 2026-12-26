"use client";
import {
  BOARD_SIZE,
  LEVELS,
  MAX_MISTAKES,
  WIN_SCORE,
  formatTime,
  getLevel,
  type GameResult,
} from "@/lib/game";

export default function Result({
  playerName,
  result,
  isBest,
  saved,
  onTryAgain,
  onHistory,
  onHome,
}: {
  playerName: string;
  result: GameResult;
  isBest: boolean;
  saved: boolean;
  onTryAgain: () => void;
  onHistory: () => void;
  onHome: () => void;
}) {
  const level = getLevel(result.score);

  return (
    <div className="landing result">
      <h1 className={result.win ? "result-win" : "result-loss"}>
        {result.win ? "🎉 You Win!" : "💀 You Lose"}
      </h1>
      <p className="result-line">
        {playerName}, you scored <strong>{result.score}</strong>/{BOARD_SIZE}
        {!result.win &&
          !result.gameOver &&
          ` (${WIN_SCORE} needed to win)`}
      </p>

      {result.gameOver && (
        <p className="result-line">
          ❌ Game over: you reached {MAX_MISTAKES} mistakes.
        </p>
      )}

      <div className="level-card pixel-border">
        <div className="level-icon">{level.icon}</div>
        <small>Level of intellect</small>
        <h2>{level.name}</h2>
        <strong>{level.verdict}</strong>
        <p>{level.message}</p>
        <ol className="level-track" aria-hidden="true">
          {[...LEVELS].reverse().map((l) => (
            <li key={l.name} className={l === level ? "here" : ""}>
              {l.icon}
            </li>
          ))}
        </ol>
      </div>

      {result.perfect && <p className="win">🏅 Perfect Badge earned!</p>}
      {isBest && <p className="win">🏆 New personal best!</p>}

      <div className="stats">
        <div><b>{result.correct}</b>Right</div>
        <div><b>{result.wrong}</b>Wrong</div>
        <div><b>{result.skipped}</b>Skipped</div>
        <div><b>{formatTime(result.secondsUsed)}</b>Time</div>
      </div>

      {!saved && (
        <p className="alert">
          This browser blocked saving, so this game will not stay in your
          history.
        </p>
      )}

      <div className="button-row">
        <button className="button finish-button" onClick={onTryAgain}>
          🔁 Try Again
        </button>
        <button className="button" onClick={onHistory}>
          📖 My History
        </button>
      </div>
      <button className="back-button" onClick={onHome}>
        ← Home
      </button>
    </div>
  );
}
