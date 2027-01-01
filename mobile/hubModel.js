const normalize = (s) =>
  (s || "")
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .trim();
function selectRows(tab, rooms, spaces, q = "") {
  const term = normalize(q);
  return (tab === "spaces" ? spaces : rooms)
    .filter(
      (r) =>
        (tab !== "rooms" || !r.direct) &&
        [r.name, r.id, r.alias, r.topic, r.peer?.id].some((v) => normalize(v).includes(term)),
    )
    .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
}
function people(rooms, results, user) {
  const map = new Map();
  for (const r of rooms) {
    if (!r.direct || !r.peer || r.peer.id === user) continue;
    if (!map.has(r.peer.id))
      map.set(r.peer.id, {
        ...r.peer,
        name: r.peer.name && r.peer.name !== r.peer.id ? r.peer.name : r.name || r.peer.id,
        chat: r.id,
        invited: r.invited,
      });
  }
  for (const person of results)
    if (person.id !== user && !map.has(person.id)) map.set(person.id, person);
  return [...map.values()];
}
function children(known, items, path) {
  const seen = new Set(path),
    result = [],
    joined = new Map(known.map((r) => [r.id, r]));
  for (const item of items) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    const entry = joined.get(item.id);
    result.push({ ...item, ...entry, joined: !!entry && !entry.invited });
  }
  return result;
}
function viaServers(item) {
  return [...new Set(item.via || [])]
    .filter((v) => typeof v === "string" && v.length <= 255 && v.length > 0)
    .slice(0, 5);
}
function validateCreate(kind, raw) {
  const name = raw.trim();
  if (!["room", "space"].includes(kind) || !name || name.length > 150) return null;
  return { name, space: kind === "space", encrypted: kind === "room" };
}
// A local room echo may appear before its creation state arrives with sync.
function destinationFor(request, data) {
  const group = request.space ? data.spaces : [...data.spaces, ...data.rooms];
  return group.find(
    (r) => r.id === request.id && !r.invited && (!request.encrypted || r.encrypted),
  );
}
module.exports = { destinationFor, selectRows, people, children, viaServers, validateCreate };
