// Registry of the Enigma attacks. The attack worker reads the `attacks` export through import.meta.glob, so
// the entry below is the only one this algorithm adds. The key is unique across folders.
import type { AttackRegistry } from "../../../attacks/types";
import {
  enigmaStagedSearchJob,
  type EnigmaStagedSearchParams,
} from "./stageSearch";

export const ENIGMA_ATTACKS: AttackRegistry = {
  "enigma/staged-search": (params) =>
    enigmaStagedSearchJob(params as EnigmaStagedSearchParams),
};

export const attacks: AttackRegistry = ENIGMA_ATTACKS;
