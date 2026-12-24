import { Fragment, type ReactNode } from "react";

// Writes each power in a sentence as a superscript, so 2^64 reads as 2 to the 64 (the manifests keep
// plain text, and this only changes how a page shows it).
export function withPowers(text: string): ReactNode {
  return text.split(/(\d+\^\d+)/).map((part, index) => {
    const match = /^(\d+)\^(\d+)$/.exec(part);
    return (
      <Fragment key={index}>
        {match === null ? (
          part
        ) : (
          <>
            {match[1]}
            <sup>{match[2]}</sup>
          </>
        )}
      </Fragment>
    );
  });
}
