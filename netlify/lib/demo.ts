import type { Answers } from "../../shared/questions.ts";

export const DEMO_TEAM = "The Night Shift";

export const DEMO_MEMBERS: { name: string; answers: (votes: [string, string]) => Answers }[] = [
  {
    name: "Olivia",
    answers: ([saved, better]) => ({
      proud: "Shipped the new onboarding flow two weeks early",
      bug: "A race condition that only appeared on Fridays. It was a cache key missing the tenant id",
      read: "The Pragmatic Programmer, again",
      learned: "Write the rollback plan before the deploy plan",
      wrong: "Estimated the migration in days instead of weeks",
      saved,
      better,
      tool: "Postgres",
      meeting: "The weekly status sync",
    }),
  },
  {
    name: "Jack",
    answers: ([saved, better]) => ({
      proud: "Cut the checkout page load from 6 seconds to 1.2",
      bug: "Memory leak in the image resizer. Fixed by closing one stream",
      read: "A podcast on database indexing",
      learned: "Profile first, then guess",
      wrong: "Optimized the wrong query for a week",
      saved,
      better,
      tool: "Chrome DevTools",
      meeting: "Sprint planning part two",
    }),
  },
  {
    name: "Sophie",
    answers: ([saved, better]) => ({
      proud: "Rebuilt our design system so it finally matches production",
      bug: "Dark mode flashing white on load. Solved with a tiny inline script",
      read: "Refactoring UI",
      learned: "Tokens beat one off colors every time",
      wrong: "Shipped a component with no keyboard support, then fixed it the next day",
      saved,
      better,
      tool: "Figma",
      meeting: "The design review with 14 people",
    }),
  },
  {
    name: "Henry",
    answers: ([saved, better]) => ({
      proud: "Got our CI from 25 minutes down to 6",
      bug: "Flaky test that failed only when run after another test. Shared global state",
      read: "The SRE book, chapter on postmortems",
      learned: "Blameless postmortems actually work",
      wrong: "Cached the wrong directory and wondered why nothing changed",
      saved,
      better,
      tool: "GitHub Actions",
      meeting: "The retro about the retro",
    }),
  },
  {
    name: "Charlotte",
    answers: ([saved, better]) => ({
      proud: "Wrote the docs that new hires actually finish reading",
      bug: "Customer export that timed out. Streamed it instead of buffering",
      read: "A long blog series on writing clearly",
      learned: "Short sentences ship faster",
      wrong: "Assumed everyone read the doc. They had not",
      saved,
      better,
      tool: "Notion",
      meeting: "The kickoff for the kickoff",
    }),
  },
];

/** Who each demo member votes for, by name, in the order saved then better. Never themselves. */
export const DEMO_VOTES: Record<string, [string, string]> = {
  Olivia: ["Jack", "Henry"],
  Jack: ["Henry", "Charlotte"],
  Sophie: ["Charlotte", "Olivia"],
  Henry: ["Olivia", "Sophie"],
  Charlotte: ["Sophie", "Jack"],
};
