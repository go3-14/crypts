import { useEffect, useId, useRef, useState } from "react";
import {
  MAX_LINK_FRAGMENT_CHARS,
  encodeShare,
  type SharePayloadV1,
} from "./codec";
import { COPY_LINK_COPY, fillCopy } from "./copyLinkCopy";
import { SHARE_PARAM, writeFragmentParams } from "./useFragmentState";
import "./copyLink.css";

// The Copy link confirmation stays for three seconds (UI spec, Copy link).
const COPIED_STATUS_MS = 3000;

type LinkPlan =
  | { kind: "none" }
  | { kind: "too-long"; length: number }
  | { kind: "ready"; link: string; fragment: string; length: number };

// The limit applies to the full link: the page address, "#", then "s1=" and the
// encodeShare output. The page address comes from the browser, so it is read
// after mount and passed in as null until then.
export function planLink(
  payload: SharePayloadV1 | null,
  address: string | null,
): LinkPlan {
  if (payload === null || address === null) return { kind: "none" };

  const encoded = encodeShare(payload);
  if (!encoded.ok) {
    if (encoded.reason === "invalid-payload") return { kind: "none" };
    const prefixLength = address.length + "#".length + SHARE_PARAM.length + 1;
    return { kind: "too-long", length: prefixLength + encoded.length };
  }

  const fragment = writeFragmentParams(
    new Map([[SHARE_PARAM, encoded.fragment]]),
  );
  const link = `${address}#${fragment}`;
  if (link.length > MAX_LINK_FRAGMENT_CHARS) {
    return { kind: "too-long", length: link.length };
  }
  return {
    kind: "ready",
    link,
    fragment: encoded.fragment,
    length: link.length,
  };
}

async function writeToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// The last copy attempt and the link it was for. The attempt only shows while the
// page still produces that same link, so an old link is never offered after an edit.
type CopyAttempt = { status: "copied" | "refused"; link: string };

// buildPayload runs on every render, for the length line, and again when the learner
// presses the button, so the copied link always reflects the page at that moment. It
// returns null while the input is not valid; blockedReason then says why, beside the
// disabled button.
export function CopyLink({
  buildPayload,
  onCopied,
  blockedReason = COPY_LINK_COPY.blocked,
  blockedTooLong = false,
}: {
  buildPayload: () => SharePayloadV1 | null;
  onCopied?: (fragment: string) => void;
  blockedReason?: string;
  // True when the blocked state is the length of the text, so the button reads "Too long to share".
  blockedTooLong?: boolean;
}) {
  const id = useId();
  const warningId = `${id}-warning`;
  const lengthId = `${id}-length`;
  const [address, setAddress] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<CopyAttempt | null>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const { origin, pathname, search } = window.location;
    setAddress(`${origin}${pathname}${search}`);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(resetTimer.current);
  }, []);

  const plan = planLink(buildPayload(), address);
  const limit = MAX_LINK_FRAGMENT_CHARS;

  async function handleCopy() {
    const fresh = planLink(buildPayload(), address);
    if (fresh.kind !== "ready") return;
    const copied = await writeToClipboard(fresh.link);
    window.clearTimeout(resetTimer.current);
    if (!copied) {
      setAttempt({ status: "refused", link: fresh.link });
      return;
    }
    setAttempt({ status: "copied", link: fresh.link });
    resetTimer.current = window.setTimeout(
      () => setAttempt(null),
      COPIED_STATUS_MS,
    );
    onCopied?.(fresh.fragment);
  }

  const currentLink = plan.kind === "ready" ? plan.link : null;
  const shown =
    attempt !== null && attempt.link === currentLink ? attempt.status : "idle";

  const statusText =
    shown === "copied"
      ? COPY_LINK_COPY.copied
      : shown === "refused"
        ? COPY_LINK_COPY.refused
        : "";

  // The refused field holds the link that failed to copy, so the learner can select it.
  const fieldLink = shown === "refused" ? currentLink : null;

  return (
    <div className="copy-link">
      <div className="copy-link__row">
        <button
          type="button"
          className="control-button"
          disabled={plan.kind !== "ready"}
          aria-describedby={`${warningId} ${lengthId}`}
          onClick={() => {
            void handleCopy();
          }}
        >
          {plan.kind === "too-long" || (plan.kind === "none" && blockedTooLong)
            ? COPY_LINK_COPY.buttonTooLong
            : COPY_LINK_COPY.button}
        </button>
        <p id={warningId} className="copy-link__warning">
          {COPY_LINK_COPY.warning}
        </p>
      </div>
      <p id={lengthId} className="copy-link__length">
        {plan.kind === "ready" &&
          fillCopy(COPY_LINK_COPY.lengthLine, { n: plan.length, limit })}
        {plan.kind === "too-long" &&
          fillCopy(COPY_LINK_COPY.tooLongNote, { n: plan.length, limit })}
        {plan.kind === "none" && address !== null && blockedReason}
      </p>
      <p className="copy-link__status" aria-live="polite">
        {statusText}
      </p>
      {fieldLink !== null && (
        <textarea
          className="copy-link__field mono"
          aria-label={COPY_LINK_COPY.fieldLabel}
          readOnly
          rows={3}
          value={fieldLink}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
