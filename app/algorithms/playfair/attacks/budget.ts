// The Playfair search budget: annealing iterations multiplied by the letters of the text, in one run.
// PROVISIONAL: 2000000000 is the research timing, about 15 seconds in one browser worker. Plan 19
// measures the real value and writes it over this line, so the page states a measured length.
export const PLAYFAIR_LETTER_ITERATION_BUDGET = 2000000000;
