import type { Data } from "./store";
import type { AwardResult } from "./types";

const winner = (r?: AwardResult) => r?.nominees.find((n) => n.id === r.winner)?.title.trim();

/** Sentences that repeat Zahra's own choices back to her. Nothing is invented. */
export function choiceLines(s: Pick<Data, "awards">): string[] {
  const a = s.awards.zahra;
  const rows: [string, (w: string) => string][] = [
    ["date-spot", (w) => `You named ${w} our best date spot.`],
    ["best-food", (w) => `Out of everything we ate, you gave the crown to ${w}.`],
    ["movie-together", (w) => `You picked ${w} as our film.`],
    ["funniest", (w) => `You say the funniest moment was ${w}.`],
    ["picture-us", (w) => `Your favorite picture of us is the one you called ${w}.`],
    ["repeat", (w) => `And if you could have one day back exactly as it was, it would be ${w}.`],
  ];
  return rows.flatMap(([id, say]) => {
    const w = winner(a[id]);
    return w ? [say(`“${w}”`)] : [];
  });
}

export function buildLetter(s: Pick<Data, "awards" | "destinations" | "content" | "memories">): string[] {
  const choices = choiceLines(s);
  const places = s.destinations.filter((d) => d.wantedBy.includes("zahra"));
  const middle = choices.length ? [choices.join(" ")] : [];

  if (s.content.finalLetter) {
    return [...s.content.finalLetter.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean), ...middle];
  }

  const wrote = s.memories.filter((m) => m.by === "zahra").length;
  return [
    "Zahra,",
    "There was never a broken archive. No system detected anything. I made all of it up so that you would spend one evening looking through your own photos, and so that I could find out which ones you'd stop at.",
    ...middle,
    ...(wrote ? [`You also wrote down ${wrote === 1 ? "a memory" : `${wrote} memories`} that until tonight existed only in your head. That was the part I wanted most.`] : []),
    "2026 wasn't perfect, and I don't want to pretend it was. Most of it was ordinary: somewhere to sit, something to eat, a film one of us chose, one of us saying “sebentar lagi” and not meaning it. Nobody puts days like that on a calendar. But when I look for the year, that's where I find it.",
    "So that was the last mission. You didn't have to win anything. I only wanted us to look at the same year at the same time, before the page came off.",
    places.length
      ? `Next is Surabaya. You've already put ${places.length === 1 ? places[0].name : `${places.length} places`} on the map. I'll be the one asking if you're ready. You know what you'll answer.`
      : "Next is Surabaya. The map is still empty, and I like that about it.",
    "Ananda",
  ];
}
