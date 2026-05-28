export function slugify(value) {
  return String(value || "site")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "site";
}

export function uniqueSlug(name, now = new Date()) {
  const suffix = now.getTime().toString(36).slice(-5);
  return `${slugify(name)}-${suffix}`;
}
