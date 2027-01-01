const test = require("node:test"),
  assert = require("node:assert/strict");
const { selectRows, people, children, validateCreate, viaServers } = require("../hubModel");
const spaces = [{ id: "!s:a", name: "استودیو", space: true }];
const rooms = [
  { id: "!one:a", name: "علی", direct: true, peer: { id: "@ali:a", name: "علی" } },
  { id: "!two:a", name: "General", favorite: true },
  { id: "!three:a", invited: true, name: "Room" },
];
test("rooms include invitations and exclude direct chats and spaces", () => {
  assert.deepEqual(
    selectRows("rooms", rooms, spaces, "").map((x) => x.id),
    ["!two:a", "!three:a"],
  );
  assert.deepEqual(
    selectRows("chats", rooms, spaces, "").map((x) => x.id),
    ["!two:a", "!one:a", "!three:a"],
  );
  assert.deepEqual(selectRows("spaces", rooms, spaces, "استوديو"), spaces);
  assert.deepEqual(selectRows("rooms", rooms, spaces, "!three:a"), [rooms[2]]);
});
test("people merge by full Matrix ID and reuse existing DMs", () => {
  const result = people(
    rooms,
    [{ id: "@ali:a", name: "Ali" }, { id: "@ali:b", name: "Ali" }, { id: "@me:a" }],
    "@me:a",
  );
  assert.equal(result.length, 2);
  assert.equal(result.find((p) => p.id === "@ali:a").chat, "!one:a");
  assert.equal(result.find((p) => p.id === "@ali:b").chat, undefined);
});
test("space hierarchy resolves known membership without duplicates or navigation cycles", () => {
  const r = children(
    [...rooms, ...spaces],
    [{ id: "!one:a" }, { id: "!s:a" }, { id: "!unjoined:b", via: ["b"] }, { id: "!unjoined:b" }],
    ["!s:a"],
  );
  assert.equal(r.length, 2);
  assert.ok(r[0].joined);
  assert.equal(r[1].joined, false);
  assert.deepEqual(viaServers(r[1]), ["b"]);
});
test("creation always requires a name and never silently creates a public or unencrypted private chat", () => {
  assert.equal(validateCreate("space", "   "), null);
  assert.deepEqual(validateCreate("room", "  Team "), {
    name: "Team",
    space: false,
    encrypted: true,
  });
  assert.deepEqual(validateCreate("space", "Work"), {
    name: "Work",
    space: true,
    encrypted: false,
  });
});
test("a missing hero name falls back to the direct room title, retaining the Matrix ID", () => {
  const [p] = people(
    [{ direct: true, id: "!dm:a", name: "Sara", peer: { name: "@s:a", id: "@s:a" } }],
    [],
    "@me:a",
  );
  assert.equal(p.name, "Sara");
  assert.equal(p.id, "@s:a");
});
test("pending creation waits for correct space type and encryption before opening", () => {
  const { destinationFor } = require("../hubModel");
  const d = { id: "!new:a", space: true };
  const partial = { id: d.id };
  const route = destinationFor;
  assert.equal(route(d, { rooms: [partial], spaces: [] }), undefined);
  assert.equal(
    route({ ...d, space: false, encrypted: true }, { rooms: [partial], spaces: [] }),
    undefined,
  );
  assert.equal(route(d, { rooms: [], spaces: [d] }), d);
  assert.equal(route(d, { rooms: [], spaces: [{ ...d, invited: true }] }), undefined);
});
