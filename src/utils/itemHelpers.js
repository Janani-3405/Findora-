export const CATEGORIES = [
  "Electronics",
  "Documents",
  "Bags",
  "Accessories",
  "Others",
];

export const CATEGORY_ICONS = {
  Electronics: "📱",
  Documents: "🪪",
  Bags: "🎒",
  Accessories: "⌚",
  Others: "📦",
};

export const isImageUrl = (value) => {
  if (!value || typeof value !== "string") return false;
  return (
    value.startsWith("data:image/") ||
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("blob:")
  );
};

export const getItemDisplayEmoji = (item) => {
  if (item?.image && !isImageUrl(item.image)) {
    return item.image;
  }
  return CATEGORY_ICONS[item?.category] || "📦";
};

export const formatDate = (dateStr) => {
  if (!dateStr) return "Unknown date";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const getOwnerId = (item) => {
  if (!item?.user) return null;
  if (typeof item.user === "string") return item.user;
  return item.user._id || item.user.id || null;
};

export const getOwnerName = (item) => {
  if (!item?.user) return "Community Member";
  if (typeof item.user === "object" && item.user.name) {
    return item.user.name;
  }
  return "Community Member";
};
