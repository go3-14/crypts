// The identification analysis of a text (plan 04-45): the letters, the nine measurements, the key-length peak
// and the ranking. Pure, with no DOM and no attack. Run on the main thread, as timing.json decides (plan 04-24).
import { ANALYSIS_CHAR_LIMIT } from "../../engine/limits";
import { lettersOf } from "../../engine/vigenere";
import profileData from "./profiles.json";
import { rankFamilies, type FamilyProfile, type RankingResult } from "./rank";
import {
  keyLengthPeak,
  measureStatistics,
  type Measurements,
} from "./statistics";

// The committed profiles (profiles.json) in the shape rank.ts guards.
const PROFILES: FamilyProfile = profileData;

export interface IdentifyAnalysis {
  // The A to Z letters measured, after the cap.
  readonly letterCount: number;
  // True when the text was longer than the cap, so only its first characters were measured.
  readonly overLimit: boolean;
  readonly measurements: Measurements;
  // The key length with the highest mean index of coincidence, or null.
  readonly peak: { readonly value: number; readonly period: number } | null;
  readonly ranking: RankingResult;
}

// Cuts a text to the analysis limit, counted by code point so no character is split.
export function capText(text: string): { text: string; overLimit: boolean } {
  const characters = Array.from(text);
  if (characters.length <= ANALYSIS_CHAR_LIMIT) {
    return { text, overLimit: false };
  }
  return {
    text: characters.slice(0, ANALYSIS_CHAR_LIMIT).join(""),
    overLimit: true,
  };
}

// Analyses a pasted text: only its letters are measured, and nothing leaves the function.
export function analyseText(text: string): IdentifyAnalysis {
  const capped = capText(text);
  const letters = lettersOf(capped.text);
  const values: number[] = [];
  for (let i = 0; i < letters.length; i++) {
    values.push(letters.charCodeAt(i) - 65);
  }
  const measurements = measureStatistics(values);
  return {
    letterCount: values.length,
    overLimit: capped.overLimit,
    measurements,
    peak: keyLengthPeak(values),
    ranking: rankFamilies(measurements, values.length, PROFILES),
  };
}
