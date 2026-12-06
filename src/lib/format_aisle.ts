export type ParsedAisle = {
  aisleKey: string;
  aisleNumber: number | null;
  aisleTitle: string;
  section: string | null;
};

export function formatAisle(aisle: string): string {
  return aisle
    .split("·")
    .map((part) => part.trim())
    .join(", ");
}

export function parseAisle(aisle: string): ParsedAisle {
  const parts = aisle
    .split("·")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const head = parts[0] ?? aisle.trim();
  const section = parts.length > 1 ? parts.slice(1).join(", ") : null;
  const match = /^Pasillo\s+(\d+)/i.exec(head);
  const rawNumber = match?.[1];
  if (rawNumber !== undefined) {
    const aisleNumber = Number.parseInt(rawNumber, 10);
    return {
      aisleKey: `aisle-${aisleNumber}`,
      aisleNumber,
      aisleTitle: `Pasillo ${aisleNumber}`,
      section,
    };
  }
  return {
    aisleKey: head.toLowerCase(),
    aisleNumber: null,
    aisleTitle: head,
    section,
  };
}
