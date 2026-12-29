const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "near",
  "from",
  "was",
  "found",
  "lost",
  "item",
  "this",
  "that",
  "inside",
  "around",
  "color",
  "black",
  "blue",
  "red",
  "white",
  "have",
  "has",
  "are",
  "very",
  "one",
]);

const tokenize = (text) => {
  if (!text || typeof text !== "string") return new Set();
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
  );
};

const countOverlap = (setA, setB) => {
  let count = 0;
  for (const word of setA) {
    if (setB.has(word)) count += 1;
  }
  return count;
};

/**
 * Score how well a candidate opposite-status item matches the source item.
 * Returns { score: 0..100, reasons: string[] }
 */
const scoreItemMatch = (source, candidate) => {
  let score = 0;
  const reasons = [];

  if (source.category === candidate.category) {
    score += 35;
    reasons.push("Same category");
  }

  const nameOverlap = countOverlap(
    tokenize(source.name),
    tokenize(candidate.name)
  );
  if (nameOverlap > 0) {
    score += Math.min(30, nameOverlap * 15);
    reasons.push("Similar item name");
  }

  const locOverlap = countOverlap(
    tokenize(source.location),
    tokenize(candidate.location)
  );
  if (locOverlap > 0) {
    score += Math.min(20, locOverlap * 10);
    reasons.push("Nearby location");
  }

  const descOverlap = countOverlap(
    tokenize(`${source.name} ${source.description}`),
    tokenize(`${candidate.name} ${candidate.description}`)
  );
  if (descOverlap > 0) {
    score += Math.min(15, descOverlap * 5);
    if (!reasons.includes("Similar item name")) {
      reasons.push("Matching description keywords");
    }
  }

  if (source.date && candidate.date) {
    const d1 = new Date(source.date);
    const d2 = new Date(candidate.date);
    if (!Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime())) {
      const diffDays = Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);
      if (diffDays <= 7) {
        score += 10;
        reasons.push("Reported within 7 days");
      } else if (diffDays <= 30) {
        score += 5;
      }
    }
  }

  return {
    score: Math.min(99, Math.round(score)),
    reasons,
  };
};

const findMatchesForItem = async (Item, sourceItem, limit = 4) => {
  const oppositeStatus = sourceItem.status === "Lost" ? "Found" : "Lost";

  const candidates = await Item.find({
    _id: { $ne: sourceItem._id },
    status: oppositeStatus,
    resolved: false,
  })
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .limit(50);

  return candidates
    .map((candidate) => {
      const { score, reasons } = scoreItemMatch(sourceItem, candidate);
      return { item: candidate, score, reasons };
    })
    .filter((entry) => entry.score >= 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

module.exports = { scoreItemMatch, findMatchesForItem };
