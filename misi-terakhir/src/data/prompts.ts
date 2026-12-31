export interface Prompt { id: string; title: string; ask: string }

export const PROMPTS: Prompt[] = [
  { id: "almost-forgot", title: "The memory we almost forgot", ask: "Scroll back to the first months of 2026. What had slipped your mind?" },
  { id: "other-way", title: "The day that went differently than expected", ask: "What was the plan, and what happened to it?" },
  { id: "one-remembers", title: "A moment one of us remembers and the other doesn't", ask: "Write down something you suspect the other one has forgotten." },
  { id: "little-thing", title: "The little thing that meant a lot", ask: "It probably took less than a minute. What was it?" },
  { id: "bigger-story", title: "A photo that tells a bigger story", ask: "Choose a photo that needs explaining. What was happening outside the frame?" },
  { id: "worth-repeating", title: "A memory worth repeating", ask: "What would you do again, in exactly the same way?" },
];

export const GALLERY_HUNTS = [
  "The first photo that makes you smile",
  "A memorable meal",
  "A day that didn't go to plan",
  "A photo you almost forgot existed",
];

export const DEST_CATEGORIES = {
  romantic: "Romantic spots",
  cafe: "Cafes & coffee shops",
  culinary: "Restaurants & culinary",
  hidden: "Hidden gems",
  scenic: "Scenic views",
  shopping: "Shopping & entertainment",
  night: "Sunset & night",
  random: "Random adventures",
} as const;

export const SURPRISES = [
  "Somewhere romantic",
  "Somewhere with good food",
  "Somewhere with beautiful scenery",
  "Somewhere we've never been",
  "Somewhere unexpected",
];
