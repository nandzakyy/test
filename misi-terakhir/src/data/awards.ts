export type ActId = "places" | "food" | "screen" | "chaos" | "heart" | "personal" | "special" | "hidden";

export interface Category {
  id: string;
  act: ActId;
  name: string;
  question: string;
  /** Both people should vote here, so the results can be compared. */
  duo?: boolean;
}

export interface Act {
  id: ActId;
  title: string;
  intro: string;
  /** What a nominee is called in this act. */
  noun: string;
}

export const ACTS: Act[] = [
  { id: "places", title: "Places & Experiences", intro: "For the corners of the city that let us stay too long.", noun: "place" },
  { id: "food", title: "Food & Culinary", intro: "Judged on taste, regret, and who finished whose portion.", noun: "dish" },
  { id: "screen", title: "Entertainment", intro: "Films, series and songs. Falling asleep halfway counts as a review.", noun: "title" },
  { id: "chaos", title: "Funny & Chaotic", intro: "The jury asks everyone to keep a straight face. The jury will fail.", noun: "incident" },
  { id: "heart", title: "Romantic & Heartfelt", intro: "The house lights go down for this one.", noun: "moment" },
  { id: "personal", title: "Personal Awards", intro: "Yearbook superlatives for a graduating class of two.", noun: "nominee" },
  { id: "special", title: "Special Awards", intro: "The heavy trophies. Take your time.", noun: "memory" },
  { id: "hidden", title: "The Unprinted Programme", intro: "These were never on the list.", noun: "nominee" },
];

const make = (act: ActId, rows: [string, string, string, 1?][]): Category[] =>
  rows.map(([id, name, question, duo]) => ({ id, act, name, question, duo: !!duo }));

export const CATEGORIES: Category[] = [
  ...make("places", [
    ["wfo", "Best Work From Office Location of the Year", "Where did we get the most done? Or at least open the most laptops?"],
    ["date-spot", "Best Date Spot", "If someone asked where we go, which place would you name first?", 1],
    ["return", "Best Place We Keep Coming Back To", "Which place should have given us a loyalty card by now?", 1],
    ["unexpected-place", "Best Unexpected Place", "Where did we expect nothing and get something?"],
    ["view", "Best View of the Year", "Which view made you take your phone out, then put it away again?"],
    ["random-destination", "Best Random Destination", "Which stop had no reason to be on the way?"],
    ["afternoon", "Best Place to Spend an Entire Afternoon", "Where did the hours go missing?"],
    ["location", "Most Memorable Location", "Which place could you still find with your eyes closed?"],
    ["spontaneous", "Best Spontaneous Adventure", "Which plan was only ten minutes old when we left?"],
  ]),
  ...make("food", [
    ["best-food", "Best Food We Ate Together", "Out of all the food we've tried this year, which one deserves the crown?", 1],
    ["restaurant", "Best Restaurant of the Year", "Which table would you book again tomorrow?", 1],
    ["snack", "Best Snack Discovery", "Which snack did we not know we needed?"],
    ["dessert", "Best Dessert", "What did we order after saying we were full?"],
    ["drink", "Best Drink", "Which drink was worth the queue, the price, or the brain freeze?"],
    ["midnight", "Best Midnight Food", "What tasted better because we should have been asleep?"],
    ["come-back", "Best Food Worth Coming Back For", "What would you cross town for in the rain?"],
    ["disappointing", "Most Disappointing Food Experience", "Which meal looked better on the menu? Name it. Be brave."],
    ["recommended", "Best Food Recommended by One of Us", "Whose recommendation was right, annoyingly?"],
    ["order-again", "The \"We Should Order This Again\" Award", "What do we always order without opening the menu?"],
  ]),
  ...make("screen", [
    ["movie-together", "Best Movie We Watched Together", "Which film did we keep talking about after it ended?", 1],
    ["movie", "Best Movie of the Year", "Forget who you watched it with. Which one was simply the best?"],
    ["series", "Best Series", "Which series earned one more episode at a bad hour?"],
    ["song", "Best Song That Reminds Me of Us", "Which song makes you look up when it plays somewhere?", 1],
    ["playlist", "Best Playlist", "Which playlist carried this year?"],
    ["music", "Best Music Experience", "When did music sound best this year? A concert, a car, a kitchen?"],
    ["good-movie", "Most Unexpectedly Good Movie", "Which one did you judge by its poster, wrongly?"],
    ["debatable", "Most Debatable Movie Choice", "Whose pick still needs explaining?"],
  ]),
  ...make("chaos", [
    ["funniest", "Funniest Moment of the Year", "What still makes you laugh at the wrong time?", 1],
    ["conversation", "Most Random Conversation", "Which conversation had no beginning and no point?"],
    ["plot-twist", "Biggest Plot Twist", "What did neither of us see coming?"],
    ["clown", "Biggest Clown Moment", "Who, when, and is there evidence?", 1],
    ["reaction", "Most Dramatic Reaction", "Which reaction was far bigger than the problem?"],
    ["argument", "Most Unnecessary Argument", "What did we argue about that did not deserve it?"],
    ["inside-joke", "Best Inside Joke", "Which joke would take ten minutes to explain to anyone else?"],
    ["chat", "Most Iconic Chat", "Which screenshot belongs in a museum?"],
    ["unhinged", "Most Unhinged Moment", "Which moment should never reach our families?"],
    ["what-were-we", "The \"What Were We Even Doing?\" Award", "Which photo raises more questions than it answers?"],
  ]),
  ...make("heart", [
    ["romantic", "Most Romantic Moment", "It does not have to have been planned. Which one was it?", 1],
    ["sweetest", "Sweetest Thing You Did for Me", "What do you still think about, even if I've forgotten it?"],
    ["gesture", "Best Unexpected Gesture", "Which small thing arrived without being asked for?"],
    ["picture-us", "Favorite Picture of Us", "Which one would you print?", 1],
    ["beautiful", "Most Beautiful Memory", "Which memory do you go back to on purpose?"],
    ["closest", "The Moment I Felt Closest to You", "When did it feel like nobody else was in the room?"],
    ["hug", "Best Hug of the Year", "Which one did you need the most?"],
    ["meaningful", "Most Meaningful Conversation", "Which conversation changed something?"],
    ["longer", "The \"I Wish This Moment Lasted Longer\" Award", "Where would you have pressed pause?"],
    ["little-thing", "Favorite Little Thing About Us", "Which habit of ours would nobody else notice?"],
  ]),
  ...make("personal", [
    ["pic-ananda", "Best Picture of Ananda", "Find his best angle. He'll pretend not to care."],
    ["pic-zahra", "Best Picture of Zahra", "No modesty allowed. Which one is it?"],
    ["outfit", "Best Outfit of the Year", "Which outfit deserved a better destination?"],
    ["expression", "Most Iconic Expression", "Which face became a sticker, or should have?"],
    ["photogenic", "Most Photogenic Moment", "When did everything line up for one frame?"],
    ["best-us", "Best Version of Us", "In which photo do we look most like ourselves?", 1],
    ["main-character", "Main Character of the Year", "Whose year was it, really?"],
    ["overthinker", "The Professional Overthinker Award", "Who thought about this category for too long?", 1],
    ["dramatic", "The Most Dramatic Person Award", "Two nominees. One will object. That settles it.", 1],
    ["sebentar", "Most Likely to Say \"Sebentar Lagi\"", "Who is always five minutes away?", 1],
  ]),
  ...make("special", [
    ["lifetime", "The Lifetime Memory Achievement", "Which memory will still be here in thirty years?"],
    ["favorite", "The Unexpected Favorite", "What was not supposed to be a highlight, and is?"],
    ["almost-forgot", "The Memory We Almost Forgot", "Scroll further than usual. What had you forgotten?"],
    ["decision", "The Best Decision We Made", "What did we say yes to, and were right about?", 1],
    ["changed", "The Moment That Changed Everything", "What split the year into before and after?"],
    ["repeat", "The One Memory Worth Repeating", "If you could have one day back exactly as it was, which day?", 1],
    ["mvp", "The 2026 MVP", "A person, a motorbike, a jacket, a phone charger. Who or what carried us?"],
    ["valuable", "The Most Valuable Person of the Year", "Whose name goes on the last trophy?"],
  ]),
  ...make("hidden", [
    ["h-remembered", "The Memory You Didn't Realize I Remembered", "Which small thing do you remember that I'd be surprised by?"],
    ["h-needed", "The Award I Didn't Know I Needed", "Invent the award that should have existed. Who wins it?"],
    ["h-different", "The Person Who Made 2026 Different", "You know how this works by now. Who?"],
    ["h-unplanned", "The Best Thing That Was Never Planned", "What was never on any calendar?"],
  ]),
];

export const byId = new Map(CATEGORIES.map((c) => [c.id, c]));
export const inAct = (a: ActId) => CATEGORIES.filter((c) => c.act === a);
export const actOf = (c: Category) => ACTS.find((a) => a.id === c.act)!;

/** One per act: a full ceremony that fits in an evening. */
export const SHORT_PROGRAMME = ["date-spot", "best-food", "movie-together", "funniest", "picture-us", "sebentar", "repeat"];
export const HIDDEN_AFTER = 7;

/** The next award to offer: finish the short programme, then carry on in order. */
export function nextCategory(done: Record<string, unknown>, after?: string): Category | undefined {
  const short = SHORT_PROGRAMME.find((id) => !done[id] && id !== after);
  if (short) return byId.get(short);
  const showHidden = Object.keys(done).length >= HIDDEN_AFTER;
  const list = CATEGORIES.filter((c) => c.act !== "hidden" || showHidden);
  const from = list.findIndex((c) => c.id === after) + 1;
  return [...list.slice(from), ...list.slice(0, from)].find((c) => !done[c.id] && c.id !== after);
}
