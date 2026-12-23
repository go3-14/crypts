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
  value: string | null;
  setValue: (fragment: string | null) => void;
};

// The value is null on the server and on the first client render, so the
// pre-rendered HTML never holds a fragment value. The hash is read in an effect
// after mount. Writes use replaceState, so typing does not add history entries,
// and the router state in history.state is passed on unchanged.
export function useFragmentState(): FragmentState {
  const [value, setStoredValue] = useState<string | null>(null);

  useEffect(() => {
    const params = readFragmentParams(host.location.hash);
    setStoredValue(params.get(SHARE_PARAM) ?? null);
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
    setStoredValue(fragment);
  }, []);

  return { value, setValue };
}
