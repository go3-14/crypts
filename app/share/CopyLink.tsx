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
// key is the link without its section (see contentKeyOf), so the status is about the share state only.
type CopyAttempt = {
  status: "copied" | "refused";
  link: string;
  key: string | null;
};

// The section in view is read from the layout, so it can change after a copy (a scroll). The status
// does not depend on it: two presses with the same share state give the same key.
function withoutSection(payload: SharePayloadV1): SharePayloadV1 {
  const { sec: _section, ...rest } = payload;
  return rest;
}

function contentKeyOf(
  payload: SharePayloadV1 | null,
  address: string | null,
): string | null {
  if (payload === null || address === null) return null;
  const plan = planLink(withoutSection(payload), address);
  return plan.kind === "ready" ? plan.link : null;
}

// buildPayload runs on every render, for the length line, and again when the learner
// presses the button, so the copied link always reflects the page at that moment. It
// returns null while the input is not valid; blockedReason then says why, beside the
// disabled button.
export function CopyLink({
  buildPayload,
  onCopied,
  blockedReason = COPY_LINK_COPY.blocked,
  blockedTooLong = false,
  pending = false,
  warning = COPY_LINK_COPY.warning,
}: {
  buildPayload: () => SharePayloadV1 | null;
  onCopied?: (fragment: string) => void;
  blockedReason?: string;
  // True when the copy would not be the page's own link yet: the page has not handled the address
  // (a shared link is still being restored). The button stays disabled until it is false.
  pending?: boolean;
  // True when the blocked state is the length of the text, so the button reads "Too long to share".
  blockedTooLong?: boolean;
  // What a link shows to anyone who has it. A cipher with no key says so.
  warning?: string;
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
    const payload = buildPayload();
    const fresh = planLink(payload, address);
    if (fresh.kind !== "ready") return;
    const key = contentKeyOf(payload, address);
    const copied = await writeToClipboard(fresh.link);
    window.clearTimeout(resetTimer.current);
    if (!copied) {
      setAttempt({ status: "refused", link: fresh.link, key });
      return;
    }
    setAttempt({ status: "copied", link: fresh.link, key });
    resetTimer.current = window.setTimeout(
      () => setAttempt(null),
      COPIED_STATUS_MS,
    );
    onCopied?.(fresh.fragment);
  }

  const currentKey = contentKeyOf(buildPayload(), address);
  const shown =
    attempt !== null && currentKey !== null && attempt.key === currentKey
      ? attempt.status
      : "idle";

  const statusText =
    shown === "copied"
      ? COPY_LINK_COPY.copied
      : shown === "refused"
        ? COPY_LINK_COPY.refused
        : "";

  // The refused field holds the link that failed to copy, so the learner can select it.
  const fieldLink =
    shown === "refused" && attempt !== null ? attempt.link : null;

  return (
    <div className="copy-link">
      <div className="copy-link__row">
        <button
          type="button"
          className="control-button"
          disabled={pending || plan.kind !== "ready"}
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
          {warning}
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
