// The Autokey share restore (plan 04-39). A link built from the page state must restore the same text, mode
// and primer. A link for another cipher is refused with its own reason, and a bad primer is unreadable.
import { describe, expect, it } from "vitest";
import { autokeyEncrypt } from "../../app/engine/autokey";
import { AUTOKEY_EXAMPLE } from "../../app/algorithms/autokey/examples";
import {
  applyAutokeyPayload,
  buildAutokeyPayload,
} from "../../app/algorithms/autokey/share";
import { lettersOf } from "../../app/engine/vigenere";

describe("autokey share restore", () => {
  it("restores the plaintext in Encrypt mode from the ciphertext in field i", () => {
    const ciphertext = autokeyEncrypt(
      AUTOKEY_EXAMPLE.plaintext,
      AUTOKEY_EXAMPLE.primer,
    );
    const payload = buildAutokeyPayload({
      mode: "encrypt",
      stepId: "enc/c5",
      ciphertext,
      primer: AUTOKEY_EXAMPLE.primer,
      sectionId: "how-it-works",
    });
    const applied = applyAutokeyPayload(payload);
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(applied.state.mode).toBe("encrypt");
    expect(applied.state.text).toBe(lettersOf(AUTOKEY_EXAMPLE.plaintext));
    expect(applied.state.primer).toBe("LEMON");
    expect(applied.state.stepId).toBe("enc/c5");
    expect(applied.state.sectionId).toBe("how-it-works");
  });

  it("restores the typed ciphertext in Decrypt mode unchanged", () => {
    const payload = buildAutokeyPayload({
      mode: "decrypt",
      stepId: "dec/start",
      ciphertext: "JHKSTF",
      primer: "lemon",
      sectionId: null,
    });
    const applied = applyAutokeyPayload(payload);
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(applied.state.mode).toBe("decrypt");
    expect(applied.state.text).toBe("JHKSTF");
    expect(applied.state.primer).toBe("LEMON");
    expect(applied.state.sectionId).toBeNull();
  });

  it("refuses a link for another cipher", () => {
    const payload = {
      ...buildAutokeyPayload({
        mode: "encrypt",
        stepId: "enc/start",
        ciphertext: "ABC",
        primer: "LEMON",
        sectionId: null,
      }),
      a: "affine" as const,
    };
    expect(applyAutokeyPayload(payload)).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
  });

  it("refuses a primer the engine refuses as unreadable", () => {
    const payload = buildAutokeyPayload({
      mode: "decrypt",
      stepId: "dec/start",
      ciphertext: "ABC",
      primer: "LEMON1",
      sectionId: null,
    });
    expect(applyAutokeyPayload(payload)).toEqual({
      ok: false,
      reason: "cannot-read",
    });
  });
});
