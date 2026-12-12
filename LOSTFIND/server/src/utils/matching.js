function tokenize(text = "") {
  return new Set(
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2)
  );
}

function overlapRatio(aText, bText) {
  const aTokens = tokenize(aText);
  const bTokens = tokenize(bText);
  if (!aTokens.size || !bTokens.size) return 0;

  let shared = 0;
  for (const token of aTokens) {
    if (bTokens.has(token)) shared += 1;
  }
  return shared / Math.max(1, Math.min(aTokens.size, bTokens.size));
}

export function computeMatchScore(lostItem, foundItem) {
  if (!lostItem || !foundItem) return 0;

  let score = 0;

  if (lostItem.category && foundItem.category && lostItem.category === foundItem.category) {
    score += 32;
  }

  const colourOverlap = overlapRatio(lostItem.colour, foundItem.colour);
  if (
    lostItem.colour &&
    foundItem.colour &&
    (colourOverlap > 0 ||
      lostItem.colour.toLowerCase().includes(foundItem.colour.toLowerCase()) ||
      foundItem.colour.toLowerCase().includes(lostItem.colour.toLowerCase()))
  ) {
    score += 20;
  }

  if (
    lostItem.brand &&
    foundItem.brand &&
    lostItem.brand.trim().toLowerCase() === foundItem.brand.trim().toLowerCase()
  ) {
    score += 18;
  }

  const locationScore = overlapRatio(lostItem.location, foundItem.location);
  score += Math.round(locationScore * 15);

  const detailScore = overlapRatio(
    `${lostItem.name} ${lostItem.description}`,
    `${foundItem.name} ${foundItem.description}`
  );
  score += Math.round(detailScore * 15);

  return Math.min(99, score);
}

export function attachBestMatchScore(foundItems, lostItems) {
  return foundItems.map((item) => {
    const plain = typeof item.toJSON === "function" ? item.toJSON() : { ...item };
    if (!lostItems.length) {
      return { ...plain, match: 0 };
    }
    const best = lostItems.reduce(
      (max, lost) => Math.max(max, computeMatchScore(lost, plain)),
      0
    );
    return { ...plain, match: best };
  });
}
