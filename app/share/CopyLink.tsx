import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  MAX_LINK_FRAGMENT_CHARS,
  encodeShare,
  type SharePayloadV1,
} from "./codec";
import { COPY_LINK_COPY, fillCopy } from "./copyLinkCopy";
import { SHARE_PARAM, writeFragmentParams } from "./useFragmentState";

// The Copy link confirmation stays for three seconds (UI spec, Copy link).
const COPIED_STATUS_MS = 3000;

const FIELD_STYLE: CSSProperties = {
  width: "100%",
  maxWidth: "100%",
  boxSizing: "border-box",
  fontSize: 13,
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
  resize: "vertical",
};

type LinkPlan =
  | { kind: "none" }
  | { kind: "too-long"; length: number }
  | { kind: "ready"; link: string; length: number };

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
  return { kind: "ready", link, length: link.length };
}

async function writeToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

type CopyStatus = "idle" | "copied" | "refused";

export function CopyLink({
  buildPayload,
  onCopied,
}: {
  buildPayload: () => SharePayloadV1 | null;
  onCopied?: () => void;
}) {
  const id = useId();
  const warningId = `${id}-warning`;
  const lengthId = `${id}-length`;
  const [address, setAddress] = useState<string | null>(null);
  const [status, setStatus] = useState<CopyStatus>("idle");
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

  async function handleCopy(link: string) {
    const copied = await writeToClipboard(link);
    window.clearTimeout(resetTimer.current);
    if (!copied) {
      setStatus("refused");
      return;
    }
    setStatus("copied");
    resetTimer.current = window.setTimeout(
      () => setStatus("idle"),
      COPIED_STATUS_MS,
    );
    onCopied?.();
  }

  const statusText =
    status === "copied"
      ? COPY_LINK_COPY.copied
      : status === "refused"
        ? COPY_LINK_COPY.refused
        : "";

  return (
    <div className="copy-link">
      <div className="copy-link__row">
        <button
          type="button"
          className="button"
          disabled={plan.kind !== "ready"}
          aria-describedby={`${warningId} ${lengthId}`}
          onClick={() => {
            if (plan.kind === "ready") void handleCopy(plan.link);
          }}
        >
          {plan.kind === "too-long"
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
      </p>
      <p className="copy-link__status" aria-live="polite">
        {statusText}
      </p>
      {status === "refused" && plan.kind === "ready" && (
        <textarea
          className="copy-link__field mono"
          aria-label="Share link"
          readOnly
          rows={3}
          value={plan.link}
          style={FIELD_STYLE}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
