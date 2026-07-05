export const norm = (p: string) => p.replace(/\\/g, "/");
export const parentOf = (p: string) => {
  const n = norm(p).replace(/\/+$/, "");
  const cut = n.replace(/\/[^/]+$/, "");
  return cut.length >= 2 ? cut : n; // stop at drive root (e.g. "C:")
};
