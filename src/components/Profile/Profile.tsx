"use client";
import { formatTime, getLevel } from "@/lib/game";
import { AVATARS, type Avatar, type Profile as PlayerProfile } from "@/lib/profile";

export default function Profile({
  profile,
  onAvatar,
  onPlay,
  onHome,
}: {
  profile: PlayerProfile;
  onAvatar: (avatar: Avatar) => void;
  onPlay: () => void;
  onHome: () => void;
}) {
  const { games } = profile;
  const wins = games.filter((g) => g.win).length;
  const best = games.length ? Math.max(...games.map((g) => g.score)) : null;
  const badges = games.filter((g) => g.perfect).length;
  const bestLevel = best === null ? null : getLevel(best);

  return (
    <div className="landing profile">
      <button className="back-button" onClick={onHome}>
        ← Home
      </button>
      <h1 className="profile-name">{profile.name}</h1>
      <p className="result-line">
        {bestLevel ? `${bestLevel.icon} ${bestLevel.name}` : "🌱 New player"}
        {badges > 0 && ` · 🏅 ×${badges}`}
      </p>

      <div className="avatars" role="group" aria-label="Choose your pawn">
        {AVATARS.map((avatar) => (
          <button
            key={avatar}
            aria-label={`${avatar} pawn`}
            aria-pressed={avatar === profile.avatar}
            onClick={() => onAvatar(avatar)}
          >
            <img src={`/assets/shapes/${avatar}-s.png`} alt="" />
          </button>
        ))}
      </div>
      <small>Choose your pawn</small>

      <div className="stats">
        <div><b>{games.length}</b>Games</div>
        <div><b>{wins}</b>Wins</div>
        <div>
          <b>{games.length ? Math.round((wins / games.length) * 100) : 0}%</b>
          Win rate
        </div>
        <div><b>{best ?? "-"}</b>Best</div>
      </div>

      <h2>📖 My History</h2>
      {games.length === 0 ? (
        <p>No games yet. Roll into your first duel!</p>
      ) : (
        <ul className="history">
          {games.map((g) => {
            const level = getLevel(g.score);
            return (
              <li key={g.playedAt}>
                <span className={g.win ? "tag-win" : "tag-loss"}>
                  {g.win ? "WIN" : "LOSS"}
                </span>
                <span className="history-level">
                  {level.icon} {level.name}
                  <small>
                    {new Date(g.playedAt).toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · {formatTime(g.secondsUsed)}
                  </small>
                </span>
                <b>💎 {g.score}</b>
              </li>
            );
          })}
        </ul>
      )}
      <button className="button finish-button" onClick={onPlay}>
        🎲 Play
      </button>
    </div>
  );
}
