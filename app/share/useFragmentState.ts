import { useCallback, useEffect, useState } from "react";

// The share state lives in the parameter named s1, whose value is the encodeShare
// output. Every other fragment parameter belongs to the page (a section id, for
// example) and is kept exactly as it was.
export const SHARE_PARAM = "s1";

// This file is also compiled by the engine config, which has no DOM lib, so the
// browser objects are read through globalThis, as codec.ts does for TextEncoder.
type FragmentHost = {
  location: { pathname: string; search: string; hash: string };
  history: {
    state: unknown;
    replaceState(data: unknown, unused: string, url: string): void;
  };
};
const host = globalThis as unknown as FragmentHost;

function safeDecode(text: string): string | null {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

// Strips one leading #, splits on &, then splits each part on its first =.
// A part with no = has the empty string as its value, which is how a plain
// section id such as "how-it-works" reads. A part with a malformed percent
// sequence is dropped and the other parts are kept. "+" is not a space here,
// because base64url never uses it and the fragment is not form data.
export function readFragmentParams(hash: string): Map<string, string> {
  const params = new Map<string, string>();
  const body = hash.startsWith("#") ? hash.slice(1) : hash;
  for (const part of body.split("&")) {
    if (part === "") continue;
    const eq = part.indexOf("=");
    const key = safeDecode(eq === -1 ? part : part.slice(0, eq));
    const value = safeDecode(eq === -1 ? "" : part.slice(eq + 1));
    if (key === null || value === null || key === "") continue;
    params.set(key, value);
  }
  return params;
}

// What the fragment says about the share state. A link is untrusted input, so
// a second s1, or an s1 whose percent encoding is broken, is reported as invalid
// rather than quietly choosing one of the values.
export interface ShareParam {
  value: string | null;
  invalid: boolean;
}

export function readShareParam(hash: string): ShareParam {
  const body = hash.startsWith("#") ? hash.slice(1) : hash;
  let count = 0;
  let value: string | null = null;
  let malformed = false;
  for (const part of body.split("&")) {
    if (part === "") continue;
    const eq = part.indexOf("=");
    const key = safeDecode(eq === -1 ? part : part.slice(0, eq));
    if (key !== SHARE_PARAM) continue;
    count++;
    const decoded = safeDecode(eq === -1 ? "" : part.slice(eq + 1));
    if (decoded === null) {
      malformed = true;
    } else {
      value = decoded;
    }
  }
  if (count > 1 || malformed) {
    return { value: null, invalid: true };
  }
  return { value, invalid: false };
}

// Joins the entries with &, encoding each key and value. A key with the empty
// value is written as the bare key, so a section id is not turned into "id=",
// which would stop it reading as a section link. No leading #.
export function writeFragmentParams(params: Map<string, string>): string {
  const parts: string[] = [];
  for (const [key, value] of params) {
    const encodedKey = encodeURIComponent(key);
    parts.push(
      value === "" ? encodedKey : `${encodedKey}=${encodeURIComponent(value)}`,
    );
  }
  return parts.join("&");
}

export type FragmentState = {
  // The s1 value, when the fragment holds exactly one well-formed s1.
  value: string | null;
  // True when the fragment holds a repeated or malformed s1.
  invalid: boolean;
  // False until the fragment has been read after mount.
  ready: boolean;
  setValue: (fragment: string | null) => void;
};

// The value is null on the server and on the first client render, so the
// pre-rendered HTML never holds a fragment value. The hash is read in an effect
// after mount. Writes use replaceState, so typing does not add history entries,
// and the router state in history.state is passed on unchanged.
export function useFragmentState(): FragmentState {
  const [share, setShare] = useState<ShareParam>({
    value: null,
    invalid: false,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setShare(readShareParam(host.location.hash));
    setReady(true);
  }, []);

  const setValue = useCallback((fragment: string | null) => {
    const params = readFragmentParams(host.location.hash);
    if (fragment === null) {
      params.delete(SHARE_PARAM);
    } else {
      params.set(SHARE_PARAM, fragment);
    }
    const hash = writeFragmentParams(params);
    const { pathname, search } = host.location;
    const url =
      hash === "" ? `${pathname}${search}` : `${pathname}${search}#${hash}`;
    host.history.replaceState(host.history.state, "", url);
    setShare({ value: fragment, invalid: false });
  }, []);

  return { value: share.value, invalid: share.invalid, ready, setValue };
}
