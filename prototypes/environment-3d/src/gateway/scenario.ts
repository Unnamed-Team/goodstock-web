export function scenarioFromSearch(search: string): string {
  return new URLSearchParams(search).get('scenario') || 'sim';
}
