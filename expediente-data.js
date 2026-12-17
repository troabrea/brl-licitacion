const collections = ["team", "projects", "qs"];
const isRecord = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const isField = (k, v, checkbox) =>
  /^[a-z][a-z0-9_]*$/i.test(k) &&
  (typeof v === "string" || (checkbox.test(k) && typeof v === "boolean"));

export function validateExpediente(v, shared = false) {
  if (!isRecord(v) || !collections.every((k) => Array.isArray(v[k])))
    return false;
  if (v.team.length !== 12) return false;

  return Object.entries(v).every(([k, value]) => {
    if (!collections.includes(k)) return isField(k, value, /^ok\d+$/);
    const ids = new Set();
    return value.every((row) => {
      if (!isRecord(row) || (k === "qs" && typeof row.q !== "string"))
        return false;
      if (shared && k !== "team") {
        if (
          typeof row.rowKey !== "string" ||
          !row.rowKey ||
          ids.has(row.rowKey)
        )
          return false;
        ids.add(row.rowKey);
      }
      return Object.entries(row).every(([name, field]) =>
        isField(name, field, k === "qs" ? /^send$/ : /^(partner|x\d+)$/),
      );
    });
  });
}

export function assignRowKeys(data, uuid) {
  return {
    ...data,
    projects: data.projects.map((row) => ({ ...row, rowKey: uuid() })),
    qs: data.qs.map((row) => ({ ...row, rowKey: uuid() })),
  };
}

export function equal(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((value, i) => equal(value, b[i]));
  if (isRecord(a) && isRecord(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
    );
  }
  return false;
}

export function mergeExpediente(base, local, remote, preferLocal = false) {
  const conflicts = [];
  function merge(before, mine, theirs, path) {
    if (equal(before, mine)) return theirs;
    if (equal(before, theirs) || equal(mine, theirs)) return mine;
    if (isRecord(before) && isRecord(mine) && isRecord(theirs)) {
      const keys = new Set([
        ...Object.keys(before),
        ...Object.keys(mine),
        ...Object.keys(theirs),
      ]);
      return Object.fromEntries(
        Array.from(keys, (key) => [
          key,
          merge(
            Object.hasOwn(before, key) ? before[key] : undefined,
            Object.hasOwn(mine, key) ? mine[key] : undefined,
            Object.hasOwn(theirs, key) ? theirs[key] : undefined,
            [...path, key],
          ),
        ]).filter(([, value]) => value !== undefined),
      );
    }
    if (path[0] === "team" && path.length === 1)
      return before.map((row, i) =>
        merge(row, mine[i], theirs[i], [...path, i]),
      );
    if (["projects", "qs"].includes(path[0]) && path.length === 1) {
      const byKey = (rows) => new Map(rows.map((row) => [row.rowKey, row]));
      const prior = byKey(before),
        left = byKey(mine),
        right = byKey(theirs);
      // The interface prepends new records and keeps the order of existing ones.
      const keys = new Set([
        ...[...left.keys(), ...right.keys()].filter((key) => !prior.has(key)),
        ...prior.keys(),
      ]);
      return Array.from(keys, (key) =>
        merge(prior.get(key), left.get(key), right.get(key), [...path, key]),
      ).filter((row) => row !== undefined);
    }
    conflicts.push({ path, local: mine, remote: theirs });
    return preferLocal ? mine : theirs;
  }
  return { data: merge(base, local, remote, []), conflicts };
}
