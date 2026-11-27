/**
 * Computes bounded Damerau-Levenshtein edit distance for typo-tolerant search
 * (handles insertions, deletions, substitutions, and adjacent transpositions).
 */
export function editDistance(a: string, b: string): number {
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  const len1 = s1.length;
  const len2 = s2.length;

  if (len1 === 0) return len2;
  if (len2 === 0) return len1;

  const dp: number[][] = Array.from({ length: len1 + 1 }, () =>
    new Array<number>(len2 + 1).fill(0)
  );

  for (let i = 0; i <= len1; i++) dp[i][0] = i;
  for (let j = 0; j <= len2; j++) dp[0][j] = j;

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );

      if (
        i > 1 &&
        j > 1 &&
        s1[i - 1] === s2[j - 2] &&
        s1[i - 2] === s2[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }

  return dp[len1][len2];
}

export function maxAllowedDistance(tokenLength: number): number {
  if (tokenLength <= 3) return 0;
  if (tokenLength <= 6) return 1;
  return 2;
}

/**
 * Scores how well a search query matches a product's searchable text tokens.
 * Returns 0 when no reasonable exact, prefix, or typo-tolerant match exists.
 */
export function scoreSearchMatch(query: string, searchableText: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const haystack = searchableText.toLowerCase();
  if (haystack.includes(q)) {
    return 100;
  }

  const queryTokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (queryTokens.length === 0) return 0;

  const targetTokens = haystack
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  let totalScore = 0;
  let matchedTokens = 0;

  for (const qt of queryTokens) {
    let bestTokenScore = 0;
    const limit = maxAllowedDistance(qt.length);

    for (const tt of targetTokens) {
      if (tt === qt) {
        bestTokenScore = Math.max(bestTokenScore, 40);
        break;
      }
      if (tt.startsWith(qt) || qt.startsWith(tt)) {
        bestTokenScore = Math.max(bestTokenScore, 30);
        continue;
      }
      if (limit > 0 && Math.abs(tt.length - qt.length) <= limit) {
        const dist = editDistance(qt, tt);
        if (dist <= limit) {
          bestTokenScore = Math.max(bestTokenScore, 22 - dist * 6);
        }
      }
    }

    if (bestTokenScore > 0) {
      matchedTokens += 1;
      totalScore += bestTokenScore;
    }
  }

  if (matchedTokens === 0) return 0;
  // Require all query tokens to match reasonably when query has <= 3 words
  if (queryTokens.length <= 3 && matchedTokens < queryTokens.length) {
    return 0;
  }

  return totalScore;
}

/**
 * Suggests the closest vocabulary word when a user's query had a typo.
 */
export function findTypoSuggestion(
  query: string,
  vocabulary: string[]
): string | null {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  if (tokens.length === 0) return null;

  const corrected = tokens.map((token) => {
    const exact = vocabulary.find((v) => v.toLowerCase() === token);
    if (exact) return exact.toLowerCase();

    let bestWord: string | null = null;
    let bestDist = Infinity;
    const limit = maxAllowedDistance(token.length) || 1;

    for (const word of vocabulary) {
      const w = word.toLowerCase();
      if (Math.abs(w.length - token.length) > limit) continue;
      const dist = editDistance(token, w);
      if (dist <= limit && dist < bestDist) {
        bestDist = dist;
        bestWord = w;
      }
    }

    return bestWord ?? token;
  });

  const suggestion = corrected.join(" ");
  return suggestion !== query.trim().toLowerCase() ? suggestion : null;
}
