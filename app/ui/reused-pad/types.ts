// The wording a page passes to the crib workbench. The component names no cipher, so the same tool serves the
// one-time pad, ChaCha20 and CTR mode.
export interface WorkbenchCopy {
  heading: string;
  intro: string;
  // The line under the crib field.
  cribHelp: string;
  // What the two messages are called, such as "First message".
  firstName: string;
  secondName: string;
  defaultCrib: string;
}

export interface PictureCopy {
  heading: string;
  intro: string;
  // Shown once the two pictures are combined.
  explanation: string;
}

export interface FlipCopy {
  heading: string;
  intro: string;
  // What the learner should turn the message into.
  goalText?: string;
  goalReached?: string;
}
