"use client";
import { useEffect, useRef } from "react";
import { buildDeck, type Deck } from "@/lib/deck";

export default function Loading({
  onReady,
  onBack,
}: {
  onReady: (deck: Deck) => void;
  onBack: () => void;
}) {
  const skipWait = useRef<() => void>(() => {});
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    skipWait.current = () => controller.abort();
    // Starting on the next tick means React's dev double-mount cannot pay for two decks.
    const start = setTimeout(async () => {
      const deck = await buildDeck(controller.signal);
      if (mounted) ready.current(deck);
    });
    return () => {
      mounted = false;
      clearTimeout(start);
      controller.abort();
    };
  }, []);

  return (
    <div className="landing loading">
      <button className="back-button" onClick={onBack}>
        ← Back
      </button>
      <h2>Shuffling your deck...</h2>
      <div className="loading-shapes" aria-hidden="true">
        {["moon", "diamond", "star"].map((shape) => (
          <img key={shape} src={`/assets/shapes/${shape}-s.png`} alt="" />
        ))}
      </div>
      <p role="status">
        We're thinking about new questions for you. This usually takes about 10
        seconds. Be patient, enthusiastic gamer!
      </p>
      <button className="button" onClick={() => skipWait.current()}>
        📼 Skip the wait
      </button>
    </div>
  );
}
