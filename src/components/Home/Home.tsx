"use client";
import { useEffect, useState } from "react";
import Game from "../Game/Game";
import Loading from "../Loading/Loading";
import Profile from "../Profile/Profile";
import Result from "../Result/Result";
import Rules from "./Rules";
import Alert from "../Alert/Alert";
import { playSound, type GameResult } from "@/lib/game";
import type { Deck } from "@/lib/deck";
import {
  loadLastProfile,
  openProfile,
  saveAvatar,
  saveGame,
  type Profile as PlayerProfile,
} from "@/lib/profile";

type Screen =
  | { name: "home" }
  | { name: "loading" }
  | { name: "game"; deck: Deck }
  | { name: "result"; result: GameResult; isBest: boolean; saved: boolean }
  | { name: "profile" };

export default function Home() {
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [showRules, setShowRules] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");

  // Welcome back whoever played last on this device
  useEffect(() => {
    const last = loadLastProfile();
    if (last) {
      setProfile(last);
      setPlayerName(last.name);
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const goHome = () => setScreen({ name: "home" });

  const startGame = () => {
    playSound("game-start");
    setScreen({ name: "loading" });
  };

  const enterAs = (then: () => void) => {
    if (!playerName.trim()) {
      playSound("retro-notif");
      setAlertMessage("Please enter your name to start the game");
      return;
    }
    setProfile(openProfile(playerName));
    then();
  };

  const finishGame = (player: PlayerProfile, result: GameResult) => {
    playSound(result.win ? "won-life" : "lost");
    const isBest =
      player.games.length > 0 &&
      result.score > Math.max(...player.games.map((g) => g.score));
    const { profile: updated, saved } = saveGame(player, result);
    setProfile(updated);
    setScreen({ name: "result", result, isBest, saved });
  };

  if (profile && screen.name === "loading") {
    return (
      <Loading
        onReady={(deck) => setScreen({ name: "game", deck })}
        onBack={goHome}
      />
    );
  }
  if (profile && screen.name === "game") {
    return (
      <Game
        profile={profile}
        deck={screen.deck}
        onBack={goHome}
        onFinish={(result) => finishGame(profile, result)}
      />
    );
  }
  if (profile && screen.name === "result") {
    return (
      <Result
        playerName={profile.name}
        result={screen.result}
        isBest={screen.isBest}
        saved={screen.saved}
        onTryAgain={startGame}
        onHistory={() => setScreen({ name: "profile" })}
        onHome={goHome}
      />
    );
  }
  if (profile && screen.name === "profile") {
    return (
      <Profile
        profile={profile}
        onAvatar={(avatar) => setProfile(saveAvatar(profile, avatar))}
        onPlay={startGame}
        onHome={goHome}
      />
    );
  }

  return (
    <>
      <div className="landing-wrapper">
        <div className="landing">
          <h1>Welcome to Pixel-Duel</h1>
          <h3>
            {profile
              ? `Welcome back, ${profile.name}!`
              : "Enter your name to begin"}
          </h3>
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Your Name"
            aria-label="Your name"
            maxLength={20}
            className="input"
          />
          <div className="button-row">
            <button className="button" onClick={() => enterAs(startGame)}>
              Start Game
            </button>
            <button
              className="button"
              onClick={() => enterAs(() => setScreen({ name: "profile" }))}
            >
              My Profile
            </button>
          </div>
        </div>

        <div className="rules-button-container">
          <button
            className="button rules-button"
            onClick={() => {
              playSound("retro-notif");
              setShowRules(true);
            }}
          >
            📜 How the Game Works
          </button>
        </div>
      </div>

      {showRules && <Rules onClose={() => setShowRules(false)} />}
      {alertMessage && (
        <Alert message={alertMessage} onClose={() => setAlertMessage("")} />
      )}
    </>
  );
}
