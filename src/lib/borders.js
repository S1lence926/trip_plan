/* src/lib/borders.js — перенесено из МП7.
Граф стран по суше (cca3 → соседние cca3) и поиск в ширину shortestPath.
*/

export function buildGraph(countries) {
  const byCca3 = new Map();
  for (const c of countries) byCca3.set(c.cca3, c);
  const adj = new Map();
  for (const c of countries) {
    const neighbours = (c.borders || []).filter((b) => byCca3.has(b));
    adj.set(c.cca3, new Set(neighbours));
  }
  return adj;
}

/* Кратчайший путь по суше от from до to через BFS. Массив cca3 или null. */
export function shortestPath(from, to, countries) {
  if (!from || !to || !countries) return null;
  const adj = buildGraph(countries);
  if (!adj.has(from) || !adj.has(to)) return null;
  if (from === to) return [from];
  const queue = [[from]];
  const visited = new Set([from]);
  while (queue.length) {
    const path = queue.shift();
    const last = path[path.length - 1];
    for (const nb of [...adj.get(last)].sort()) {
      if (visited.has(nb)) continue;
      const next = [...path, nb];
      if (nb === to) return next;
      visited.add(nb);
      queue.push(next);
    }
  }
  return null;
}
