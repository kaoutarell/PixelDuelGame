const cards = [
  { name: "heart", img: "/assets/cards/sm/heart.png", effect: "reveal", label: "Reveal" },
  { name: "fire", img: "/assets/cards/sm/fire.png", effect: "skip", label: "Skip" },
  { name: "diamond", img: "/assets/cards/sm/diamond.png", effect: "final-score", label: "+1 Point" },
  { name: "moon", img: "/assets/cards/sm/moon.png", effect: "hint", label: "Hint" },
] as const;

export type CardEffect = (typeof cards)[number]["effect"];

export default cards;
