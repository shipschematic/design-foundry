export function collectPaintColors(markup: string): string[];
export function markupWarnings(markup: string): string[];
export function tokenizePaints(
  markup: string,
  colorMap: Map<string, string> | Record<string, string>,
): string;
