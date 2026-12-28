// The rail fence practice ciphertext. The passage is chapter 3 of Pride and Prejudice (Jane Austen, 1813),
// Project Gutenberg eBook 1342, public domain in the United States. It is cut at the end of the word that
// reaches 104 letters, which gives exactly 104 letters. It is a different passage from the working example.
//
// The rail count (4) is hidden. The default view has no hiddenRails field, so a page that renders the view
// cannot show the count. The count is read only from RAIL_PRACTICE, when the learner asks for the ranking or
// confirms a give-up. The ciphertext below is the engine's railEncrypt of the passage with 4 rails, stored as
// a literal; the foundation test checks it against the engine.
export const RAIL_PRACTICE_PASSAGE =
  "Miss Bingley, declined being introduced to any other lady, and spent the rest of the evening in walking about the room, speaking";

export const RAIL_PRACTICE_LETTERS = 104;

// The source line under the break source control. It names the chapter and never quotes the passage.
export const RAIL_PRACTICE_SOURCE_LINE =
  "Pride and Prejudice, chapter 3, Project Gutenberg eBook 1342. The rail count is not shown.";

export const RAIL_PRACTICE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 3. The rail count is not shown.",
} as const;

export const RAIL_PRACTICE = {
  ciphertext:
    "MNEDIUAEANEHIAAHSNIIGDCEBGNDCONHRYNETRSTENNWLGBTEMPIGSBLYLNENTOETYTLDDPTETFEEGNKNOTROEKSEIIRDOASHOVIIUOA",
  letters: RAIL_PRACTICE_LETTERS,
  // The hidden rail count. Never part of the default view, the link or the example.
  hiddenRails: 4,
} as const;

export type RailPracticeView = {
  ciphertext: string;
  letters: number;
  source: typeof RAIL_PRACTICE_SOURCE;
};

// What the page may render before the ranking or a give-up. It has no rail count.
export function railPracticeDefaultView(): RailPracticeView {
  return {
    ciphertext: RAIL_PRACTICE.ciphertext,
    letters: RAIL_PRACTICE.letters,
    source: RAIL_PRACTICE_SOURCE,
  };
}
