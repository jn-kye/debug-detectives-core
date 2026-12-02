import type { SpotTarget } from "../types";

export interface ElementDescriptor {
  tag: string;
  id: string;
  classes: string[];
  text: string;
}

export function matchSpotTarget(
  chain: ElementDescriptor[],
  bugs: SpotTarget[],
): SpotTarget | null {
  for (const bug of bugs) {
    for (const node of chain) {
      const hintMatched = bug.selectorHints.some((hint) => {
        if (hint.startsWith(".")) {
          return node.classes.includes(hint.slice(1));
        }
        if (hint.startsWith("#")) {
          return node.id === hint.slice(1);
        }
        return node.tag.toLowerCase() === hint.toLowerCase();
      });

      if (!hintMatched) continue;

      if (bug.textIncludes) {
        if (node.text.toLowerCase().includes(bug.textIncludes.toLowerCase())) {
          return bug;
        }
      } else {
        return bug;
      }
    }
  }
  return null;
}
