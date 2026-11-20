type RGB = [number, number, number];

export function parseHex(input: string): RGB | null {
  const value = input.trim().replace(/^#/, "");

  let hex = value;
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return null;

  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ];
}

function channelLuminance(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance([red, green, blue]: RGB): number {
  return (
    0.2126 * channelLuminance(red) +
    0.7152 * channelLuminance(green) +
    0.0722 * channelLuminance(blue)
  );
}

export function mixHex(a: string, b: string, percentA: number): string {
  const rgbA = parseHex(a);
  const rgbB = parseHex(b);

  if (!rgbA || !rgbB) throw new Error(`Cannot mix colors: ${a} / ${b}`);

  const ratioA = Math.min(100, Math.max(0, percentA)) / 100;
  const ratioB = 1 - ratioA;

  return `#${rgbA
    .map((channel, index) =>
      Math.round(channel * ratioA + rgbB[index] * ratioB)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function contrastRatio(a: string, b: string): number | null {
  const rgbA = parseHex(a);
  const rgbB = parseHex(b);

  if (!rgbA || !rgbB) return null;

  const luminanceA = relativeLuminance(rgbA);
  const luminanceB = relativeLuminance(rgbB);
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);

  return (lighter + 0.05) / (darker + 0.05);
}
