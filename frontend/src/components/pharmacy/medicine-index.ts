type Item = {
  product_name: string;
  generic_name?: string | null;
  manufacturer?: string | null;
  barcode?: string | null;
  strength?: string | null;
};
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
export class MedicineIndex<T extends Item> {
  private source?: T[];
  private index = new Map<string, T[]>();
  private extra = new Map<T, string>();
  private last = '';
  private result = { rows: [] as T[], approximate: false };
  search(items: T[], query: string, other: (m: T) => unknown[] = () => []) {
    const q = query.toLowerCase().trim();
    if (items === this.source && q === this.last) return this.result;
    if (items !== this.source) {
      this.source = items;
      this.index.clear();
      this.extra.clear();
      for (const m of items) {
        const names = [m.product_name, m.generic_name].join(' ').toLowerCase();
        this.extra.set(
          m,
          [names, m.barcode, m.manufacturer, m.strength, ...other(m)].join(' ').toLowerCase(),
        );
        for (const word of new Set(names.split(/[^a-z]+/).filter(Boolean))) {
          if (!this.index.has(word)) this.index.set(word, []);
          this.index.get(word)!.push(m);
        }
      }
    }
    this.last = q;
    const terms = q.split(/\s+/);
    const rows = items.filter((m) => terms.every((term) => this.extra.get(m)!.includes(term)));
    if (rows.length || !/^[a-z]{5,}$/.test(q)) return (this.result = { rows, approximate: false });
    const matches = new Set<T>();
    for (const [word, list] of this.index)
      if (near(q, word)) for (const item of list) matches.add(item);
    return (this.result = { rows: [...matches], approximate: matches.size > 0 });
  }
}
