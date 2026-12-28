// The three Autokey rows of the attack map, from the Autokey section of UI-SPEC (Attack map rows and
// public anchors). The row ids are the public anchors: attack-<id> for the row and demo-<id> for its live
// demo. They never change after release.
import type { AttackMapRow } from "../../attacks/types";

export const AUTOKEY_ATTACK_ROWS: readonly AttackMapRow[] = [
  {
    id: "primer-hill-climb",
    name: "Primer hill climb",
    technique: { id: "primer-hill-climb", name: "Primer hill climb" },
    needs: "Ciphertext, and a primer length or every length from 1 to 12",
    exploits:
      "The decryption under the right primer reads as English, so the quadgram score rises towards it",
    result: "The primer, with the length it came from",
    complexity:
      "20 restarts, each with up to 20 sweeps of 26 tries per primer letter, scored over the text",
    cause: "algorithm",
    causeNote:
      "The key after the primer is the plaintext, so the search scores the decryption, not the key",
    feasibility: "practical",
    feasibilityNote:
      "Finds the primer where the repeat test fails. Its rate names the length it was measured at",
    demo: "live-below",
    demoNote: "Live, below",
  },
  {
    id: "probable-word",
    name: "Probable word",
    technique: { id: "probable-word", name: "Probable word" },
    needs: "A word the message probably starts with",
    exploits:
      "The word fixes key letters, and each later key letter must copy a letter of the word",
    result: "The primer when the word fixes it, or the letters the word fixes",
    complexity: "One pass over the word and the text for one primer length",
    cause: "misuse",
    causeNote: "A guessed word at the start of the message",
    feasibility: "misuse-only",
    feasibilityNote:
      "Works only when the guess about the start of the message is right",
    demo: "live-below-limited",
    demoNote: "Live, below, limited to the word and the primer length",
  },
  {
    id: "per-chain",
    name: "Per-chain chi-squared",
    technique: { id: "per-chain-chi", name: "Per-chain chi-squared" },
    needs: "Ciphertext and a primer length",
    exploits:
      "Each primer letter controls its own chain of letters, and each chain is scored alone",
    result: "A primer, with the best three letters for each position",
    complexity: "26 guesses for each primer letter, each scored over its chain",
    cause: "algorithm",
    causeNote: "An early error carries into the later letters of the chain",
    feasibility: "toy-only",
    feasibilityNote: "Works for short primers only, and the page says how far",
    demo: "live-below-limited",
    demoNote: "Live, below, short primers only",
  },
];
