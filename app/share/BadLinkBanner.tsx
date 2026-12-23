import { Link } from "react-router";
import { LINK_BANNER_COPY, fillCopy } from "./copyLinkCopy";
import "./copyLink.css";

export type BadLinkKind =
  "wrong-cipher" | "cannot-read" | "unknown-version" | "step-not-found";

export interface WrongCipherTarget {
  // The name of the page the link is for, for example "AES" or "Vigenère".
  page: string;
  // The route and the fragment that keep the shared state, through the router so the
  // site base path is applied. For example "/ciphers/aes#s1=v1.…".
  href: string;
}

// The banner for a link the page does not use (UI spec, Bad or old link opened). An output element
// has the status role, so it is announced politely, and it is not dismissible. The page clears it
// when the learner changes the input.
export function BadLinkBanner({
  kind,
  target,
}: {
  kind: BadLinkKind;
  target?: WrongCipherTarget;
}) {
  return (
    <output className="bad-link-banner" data-kind={kind}>
      <span className="bad-link-banner__text">{messageFor(kind, target)}</span>
      {kind === "wrong-cipher" && target !== undefined ? (
        <span className="bad-link-banner__action">
          <Link to={target.href}>
            {fillCopy(LINK_BANNER_COPY.openOn, { page: target.page })}
          </Link>
        </span>
      ) : null}
    </output>
  );
}

function messageFor(kind: BadLinkKind, target?: WrongCipherTarget): string {
  switch (kind) {
    case "wrong-cipher":
      return fillCopy(LINK_BANNER_COPY.wrongCipher, {
        page: target?.page ?? "",
      });
    case "cannot-read":
      return LINK_BANNER_COPY.cannotRead;
    case "unknown-version":
      return LINK_BANNER_COPY.unknownVersion;
    case "step-not-found":
      return LINK_BANNER_COPY.stepNotFound;
  }
}
