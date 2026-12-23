import { useCallback, useEffect, useRef } from "react";
import { useLocation } from "react-router";

// This file is compiled by the engine config, which has no DOM lib, so the browser objects are read
// through globalThis, as useFragmentState does.
type AddressHost = {
  location: { hash: string };
  addEventListener(type: "hashchange", listener: () => void): void;
  removeEventListener(type: "hashchange", listener: () => void): void;
};
const host = globalThis as unknown as AddressHost;

// Runs apply(fromNavigation) once the fragment can be read, and again whenever the address
// changes after that: a hashchange (a pasted link, Back and Forward between two links) or a
// router navigation to the same route with a new hash. A write the page makes itself with
// replaceState fires no event and is excluded with noteOwnWrite, so dropping s1 never restores.
//
// fromNavigation is false for the first call (the page has just loaded) and true after that.
export function useAddressLink(
  ready: boolean,
  apply: (fromNavigation: boolean) => void,
): { noteOwnWrite: () => void } {
  const location = useLocation();
  const applyRef = useRef(apply);
  // The fragment last handled. null until the first call, so the first call always runs.
  const lastHashRef = useRef<string | null>(null);

  // Declared first so the latest apply is in place before the effects below call it.
  useEffect(() => {
    applyRef.current = apply;
  });

  const run = useCallback(() => {
    const hash = host.location.hash;
    if (hash === lastHashRef.current) return;
    const fromNavigation = lastHashRef.current !== null;
    lastHashRef.current = hash;
    applyRef.current(fromNavigation);
  }, []);

  // The router's location changes on a router navigation and on Back and Forward. The key is
  // what changes even when the hash is the same, and run() ignores a hash it has already handled.
  useEffect(() => {
    if (ready) run();
  }, [ready, location.key, run]);

  useEffect(() => {
    if (!ready) return;
    host.addEventListener("hashchange", run);
    return () => host.removeEventListener("hashchange", run);
  }, [ready, run]);

  const noteOwnWrite = useCallback(() => {
    lastHashRef.current = host.location.hash;
  }, []);

  return { noteOwnWrite };
}
