import type { Answers } from "./questions.ts";

export interface MemberView {
  id: string;
  name: string;
  submitted: boolean;
}

export interface AwardView {
  memberId: string;
  name: string;
  title: string;
  citation: string;
}

export interface RoomView {
  code: string;
  teamName: string;
  status: "open" | "generating" | "revealed";
  hostId: string;
  revealCount: number;
  members: MemberView[];
  recap: string | null;
  awards: AwardView[];
  /** Names of members who were left out of the ceremony. */
  missed: string[];
}

export interface JoinResult {
  token: string;
  memberId: string;
  room: RoomView;
}

export type { Answers };
