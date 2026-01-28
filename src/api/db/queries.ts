// Helper to generate unique IDs
export function generateId(prefix: string = ''): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return prefix ? `${prefix}-${timestamp}${random}` : `${timestamp}${random}`;
}

// Helper to hash update IDs for cache invalidation
export function hashUpdateIds(ids: string[]): string {
  const sorted = [...ids].sort();
  return sorted.join(',');
}
