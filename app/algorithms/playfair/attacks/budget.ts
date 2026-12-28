// The Playfair search budget: a fixed count of letter-iterations per run. A text of L letters gets
// ceil(budget / L) annealing iterations. The value is measured, not assumed: the rates and the choice
// are in attacks/reliability.json (written by scripts/measure-playfair.mjs). No candidate met the 15
// second column rule in full, so 2000000000 was chosen as the closest candidate (see the file's chosenBy).
export const PLAYFAIR_LETTER_ITERATION_BUDGET = 2000000000;
