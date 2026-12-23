export const MODES = [
  {
    id: "classic",
    name: "Classic",
    short: "Classic",
    icon: "./icons/mode-classic.jpg",
    blurb: "Memorize, then walk the invisible maze.",
    endless: true,
  },
  {
    id: "memory",
    name: "Memory Master",
    short: "Memory",
    icon: "./icons/mode-memory.jpg",
    blurb: "A short glance. Then you are on your own.",
    endless: true,
  },
  {
    id: "blind",
    name: "Blind Mode",
    short: "Blind",
    icon: "./icons/mode-blind.jpg",
    blurb: "The maze vanishes almost immediately.",
    endless: true,
  },
  {
    id: "mistakes",
    name: "Limited Mistakes",
    short: "Mistakes",
    icon: "./icons/hud-mistakes.jpg",
    blurb: "Only a few blocked steps are allowed.",
    endless: true,
  },
  {
    id: "time",
    name: "Time Attack",
    short: "Time",
    icon: "./icons/hud-time.jpg",
    blurb: "Clear as many mazes as you can in 3 minutes.",
    endless: true,
  },
  {
    id: "perfect",
    name: "Perfect Run",
    short: "Perfect",
    icon: "./icons/mode-perfect.jpg",
    blurb: "A single wall ends the attempt.",
    endless: true,
  },
  {
    id: "daily",
    name: "Daily Challenge",
    short: "Daily",
    icon: "./icons/mode-daily.jpg",
    blurb: "The same maze for every player today.",
    endless: false,
  },
  {
    id: "weekly",
    name: "Weekly Challenge",
    short: "Weekly",
    icon: "./icons/mode-weekly.jpg",
    blurb: "A shared maze that lasts the week.",
    endless: false,
  },
  {
    id: "endless",
    name: "Endless Challenge",
    short: "Endless",
    icon: "./icons/mode-endless.jpg",
    blurb: "Difficulty keeps climbing. No finish line.",
    endless: true,
  },
];

export function modeById(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}
