export function formatAisle(aisle: string): string {
  return aisle.split("·").map((part) => part.trim()).join(", ");
}
