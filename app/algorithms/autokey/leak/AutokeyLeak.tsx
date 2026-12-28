/// <reference types="vite/client" />
// The body of the Autokey "What it leaks" section: the summary, two Kasiski panels (the Vigenere repeat
// test working, the Autokey repeat test failing) and the limits. The page draws the section heading.
// The panels always use the working example, never the break text, so that text is not shown before
// the break.
import {
  meanIocByLength,
  suggestedLength,
  topLength,
} from "../../../analysis/candidates";
import { repeatedSequences } from "../../../analysis/kasiski";
import { autokeyEncrypt } from "../../../engine/autokey";
import { encrypt, lettersOf } from "../../../engine/vigenere";
import { IocChart } from "../../../ui/analysis/IocChart";
import { KasiskiTable } from "../../../ui/analysis/KasiskiTable";
import { AUTOKEY_EXAMPLE } from "../examples";
import {
  KASISKI_AUTOKEY_WORKING,
  KASISKI_VIGENERE_WORKING,
} from "./kasiskiSentence";
import "./AutokeyLeak.css";

// The page draws this heading above the body.
export const AUTOKEY_LEAK_HEADING = "What it leaks";

export const AUTOKEY_LEAK_SUMMARY =
  "Autokey's key comes from the message, so the key repeats only where the message repeats. The repeat test looks for those repeats, and on Autokey it finds very few.";
export const AUTOKEY_LEAK_KASISKI_HEADING = "Kasiski on both ciphertexts";
export const AUTOKEY_LEAK_CAPTION =
  "Kasiski counts the distances between repeated letter sequences. For a repeating key, the distances share the key length as a factor. Autokey's key includes the plaintext, so its repeats are rare and their distances rarely share one factor.";
export const AUTOKEY_LEAK_VIGENERE_HEADING = "Vigenère, key LEMON";
export const AUTOKEY_LEAK_AUTOKEY_HEADING = "Autokey, primer LEMON";
export const AUTOKEY_LEAK_EXAMPLE_NOTE =
  "The same keyword and the same text are used on both sides. Only the cipher differs. In this text the Vigenère panel finds the key length, and the Autokey panel does not.";
export const AUTOKEY_LEAK_LIMITS =
  "This test failed on one text. Kasiski can also fail on short Vigenère text. A test that finds nothing is not proof of a long key.";

// The longest key length the IoC chart shows, as the substitution and Vigenère pages use it.
const MAX_KEY_LENGTH = 20;
// Every repeat is kept, so the table can count them. The table shows its own first rows.
const ALL_REPEATS = 1_000_000;

// The working example's ciphertexts, computed once. Both use the keyword LEMON and the same text.
const VIGENERE_CIPHER = encrypt(
  AUTOKEY_EXAMPLE.plaintext,
  AUTOKEY_EXAMPLE.primer,
);
const AUTOKEY_CIPHER = autokeyEncrypt(
  AUTOKEY_EXAMPLE.plaintext,
  AUTOKEY_EXAMPLE.primer,
);

function panelData(cipher: string) {
  const scores = meanIocByLength(cipher, MAX_KEY_LENGTH);
  return {
    repeats: repeatedSequences(cipher, {
      minLength: 3,
      maxRows: ALL_REPEATS,
    }),
    scores,
    top: topLength(scores),
    suggested: suggestedLength(scores),
  };
}

const VIGENERE_PANEL = panelData(VIGENERE_CIPHER);
const AUTOKEY_PANEL = panelData(AUTOKEY_CIPHER);

export function AutokeyLeak() {
  return (
    <div className="al">
      <p className="al-summary">{AUTOKEY_LEAK_SUMMARY}</p>
      <h3 className="al-subhead">{AUTOKEY_LEAK_KASISKI_HEADING}</h3>
      <p className="label-muted al-caption">{AUTOKEY_LEAK_CAPTION}</p>
      <div className="al-panels">
        <section className="al-panel" aria-labelledby="al-vigenere-heading">
          <h4 id="al-vigenere-heading" className="al-panel__heading">
            {AUTOKEY_LEAK_VIGENERE_HEADING}
          </h4>
          <KasiskiTable
            repeats={VIGENERE_PANEL.repeats}
            caption="Repeated sequences in the Vigenère ciphertext"
          />
          <IocChart
            scores={VIGENERE_PANEL.scores}
            suggested={VIGENERE_PANEL.suggested}
            top={VIGENERE_PANEL.top}
          />
          <p className="al-result">{KASISKI_VIGENERE_WORKING}</p>
        </section>
        <section className="al-panel" aria-labelledby="al-autokey-heading">
          <h4 id="al-autokey-heading" className="al-panel__heading">
            {AUTOKEY_LEAK_AUTOKEY_HEADING}
          </h4>
          <KasiskiTable
            repeats={AUTOKEY_PANEL.repeats}
            caption="Repeated sequences in the Autokey ciphertext"
          />
          <IocChart
            scores={AUTOKEY_PANEL.scores}
            suggested={AUTOKEY_PANEL.suggested}
            top={AUTOKEY_PANEL.top}
          />
          <p className="al-result">{KASISKI_AUTOKEY_WORKING}</p>
        </section>
      </div>
      <p className="label-muted al-example">{AUTOKEY_LEAK_EXAMPLE_NOTE}</p>
      <p className="al-limits">{AUTOKEY_LEAK_LIMITS}</p>
    </div>
  );
}
