import type { MissionId } from "@/lib/types";

export const MISSIONS: Record<MissionId, { title: string; where: string; brief: string }> = {
  message: { title: "The personal message", where: "WhatsApp", brief: "The first memory was never written down. Ananda has it, and will only tell it out loud. Report for duty and listen to the end: the code is the last thing he says." },
  soundtrack: { title: "The soundtrack", where: "Spotify", brief: "Someone hid an answer in a playlist. The songs are in this order for a reason." },
  location: { title: "The location", where: "Google Maps", brief: "This is all that's left of the label: two numbers. Follow them, look around, and come back with the name of the place." },
  letter: { title: "The secret correspondence", where: "Email", brief: "There is a letter in your inbox that says two things at once. Read it once for what it says. Then read only the first letter of every line." },
  gallery: { title: "The missing exhibit", where: "Your gallery", brief: "This file is empty because the evidence was on your phone the whole time." },
  twin: { title: "The twin key", where: "A phone call", brief: "This file was never on the list. It opens with a four-digit code that exists only on Ananda's phone, and it changes every minute. A message will be too slow. Call him." },
};
