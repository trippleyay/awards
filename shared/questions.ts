export type QuestionKind = "text" | "member" | "word";

export interface Question {
  id: string;
  section: "Shipped" | "Read and learned" | "Teammates" | "Quick picks";
  prompt: string;
  kind: QuestionKind;
  /** Maximum characters for text and word answers. */
  max: number;
  placeholder?: string;
}

export const QUESTIONS: readonly Question[] = [
  { id: "proud", section: "Shipped", prompt: "What is the one thing you shipped this year that you are proudest of?", kind: "text", max: 240, placeholder: "A feature, a fix, a launch" },
  { id: "bug", section: "Shipped", prompt: "What was the hardest bug or problem you fought, and how did it end?", kind: "text", max: 240, placeholder: "The villain and the ending" },
  { id: "read", section: "Read and learned", prompt: "What is the best thing you read, watched or listened to this year?", kind: "text", max: 200, placeholder: "A book, article, talk or podcast" },
  { id: "learned", section: "Read and learned", prompt: "What is one thing you learned that you will keep using?", kind: "text", max: 240 },
  { id: "wrong", section: "Read and learned", prompt: "What did you get wrong at first, then fix?", kind: "text", max: 240 },
  { id: "saved", section: "Teammates", prompt: "Who saved your week this year?", kind: "member", max: 0 },
  { id: "better", section: "Teammates", prompt: "Who made the team better without being asked?", kind: "member", max: 0 },
  { id: "tool", section: "Quick picks", prompt: "Your most used tool this year, in a word or two", kind: "word", max: 30 },
  { id: "meeting", section: "Quick picks", prompt: "A meeting that should have been a message", kind: "text", max: 120, placeholder: "Name it" },
];

export const MIN_MEMBERS_TO_REVEAL = 3;
export const MAX_MEMBERS = 12;
export const MAX_REVEALS = 3;
export const MAX_REGENERATIONS = 5;
export const NAME_MAX = 30;
export const TEAM_MAX = 40;

export type Answers = Record<string, string>;
