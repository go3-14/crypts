// The page registry. Each algorithm folder with a page.tsx is loaded lazily, keyed by its folder
// name. A slug only selects a record entry: it is never used as an import path (T-01-16).
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

const pageModules = import.meta.glob<{ default: ComponentType }>(
  "./*/page.tsx",
);

const pages: Record<string, LazyExoticComponent<ComponentType>> = {};
for (const [path, load] of Object.entries(pageModules)) {
  // "./vigenere/page.tsx" splits into ".", "vigenere" and "page.tsx".
  const folder = path.split("/")[1];
  if (folder !== undefined && folder.length > 0) {
    pages[folder] = lazy(load);
  }
}

// The lazy page for a folder name, or undefined for a slug with no page module.
export function getPage(
  slug: string,
): LazyExoticComponent<ComponentType> | undefined {
  return Object.hasOwn(pages, slug) ? pages[slug] : undefined;
}
