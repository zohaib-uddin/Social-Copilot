export interface MatchOptions {
  partial?: boolean;  // If true, allows substring match. If false, strictly matches whole words only. Default is false.
  matchAll?: boolean; // If true, requires ALL keywords/phrases to match (AND). If false, any single match (OR) triggers. Default is false.
}

/**
 * Normalizes a string by stripping punctuation and converting to lowercase for better whole-word boundaries.
 */
function normalizeText(text: string): string {
  return text.toLowerCase().trim();
}

/**
 * Safely wraps a pattern for regex and executes matching.
 */
function matchesPattern(text: string, kw: string, partial: boolean): boolean {
  const normalizedText = normalizeText(text);
  const normalizedKw = normalizeText(kw);

  if (normalizedKw === '') return false;

  if (partial) {
    return normalizedText.includes(normalizedKw);
  } else {
    // Exact match: whole words only. Use word boundary markers (\b).
    // Escape special regex characters in keyword first.
    const escapedKw = normalizedKw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // Create regex with boundaries. We also support phrases by keeping spacing intact.
    const regex = new RegExp(`\\b${escapedKw}\\b`, 'i');
    return regex.test(text);
  }
}

/**
 * Evaluates whether a comment matches a list of keywords based on advanced option matching rules.
 * Returns an object indicating check status and a list of matched keywords.
 */
export function matchKeywords(
  commentText: string,
  keywords: string[],
  options: MatchOptions = {}
): { matched: boolean; matchedKeywords: string[] } {
  const partial = options.partial ?? false;
  const matchAll = options.matchAll ?? false;

  const matchedKeywords: string[] = [];

  if (keywords.length === 0) {
    return { matched: false, matchedKeywords: [] };
  }

  for (const kw of keywords) {
    if (matchesPattern(commentText, kw, partial)) {
      matchedKeywords.push(kw);
    }
  }

  const matched = matchAll 
    ? matchedKeywords.length === keywords.length 
    : matchedKeywords.length > 0;

  return { matched, matchedKeywords };
}
