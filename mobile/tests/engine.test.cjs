const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function fixture() {
  const events = [],
    replies = [],
    output = [];
  const room = {
    roomId: "!r:test",
    name: "Team",
    getMyMembership: () => "join",
    isSpaceRoom: () => false,
    getLiveTimeline: () => ({ getEvents: () => events }),
    getUnreadNotificationCount: () => 2,
    getMember: () => ({ name: "سارا" }),
    hasEncryptionStateEvent: () => true,
    currentState: { maySendEvent: () => true },
    findEventById: (id) => events.find((e) => e.getId() === id),
  };
  const client = {
    getUserId: () => "@u:test",
    getCrypto: () => ({}),
    getRooms: () => [room],
    getRoom: () => room,
    on() {},
    off() {},
    sendEvent: async (...args) => replies.push(args),
    getSyncState: () => "SYNCING",
  };
  const window = {
    mxMatrixClientPeg: { get: () => client },
    addEventListener(type, fn) {
      if (type === "message") this.connect = fn;
    },
  };
  const port = { postMessage: (data) => output.push(JSON.parse(data)), start() {}, close() {} };
  const document = { querySelector: () => ({}), body: {}, documentElement: { lang: "fa" } };
  const msg = {
    getId: () => "$1",
    getType: () => "m.room.message",
    getContent: () => ({ body: "سلام", msgtype: "m.text" }),
    isRedacted: () => false,
    getSender: () => "@s:test",
    getTs: () => 100,
    sender: { name: "سارا" },
    getRelation: () => null,
  };
  events.push(msg);
  vm.runInNewContext(fs.readFileSync("engine.js", "utf8"), {
    window,
    document,
    JSON,
    setTimeout,
    clearTimeout,
    console,
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
  });
  window.connect({ data: "nexora-v1", ports: [port], source: null });
  const command = (data) => port.onmessage({ data: JSON.stringify(data) });
  return { room, command, output, client, events, replies };
}
test("lists joined rooms and renders the selected timeline", async () => {
  const f = fixture();
  await f.command({ op: "open", room: "!r:test" });
  assert.equal(f.output.at(-1).messages[0].text, "سلام");
  assert.equal(f.output.at(-1).rooms[0].name, "Team");
});
test("sends replies with a Matrix relation", async () => {
  const f = fixture();
  await f.command({ op: "open", room: "!r:test" });
  await f.command({ op: "send", room: "!r:test", text: "hi", reply: "$1" });
  assert.equal(f.replies[0][2]["m.relates_to"]["m.in_reply_to"].event_id, "$1");
});
test("does not send without crypto in an encrypted room or after leaving", async () => {
  const f = fixture();
  await f.command({ op: "open", room: "!r:test" });
  f.client.getCrypto = () => null;
  await f.command({ op: "send", room: "!r:test", text: "hi" });
  f.room.getMyMembership = () => "leave";
  f.client.getCrypto = () => ({});
  await f.command({ op: "send", room: "!r:test", text: "hi" });
  assert.equal(f.replies.length, 0);
});

test("rejects sends when the requested room differs from the selected room", async () => {
  const f = fixture();
  await f.command({ op: "open", room: "!r:test" });
  await f.command({ op: "send", room: "!other:test", text: "hi" });
  assert.equal(f.replies.length, 0);
});
test("does not strip ordinary quoted text from non-replies", async () => {
  const f = fixture();
  const body = "> excerpt\n\nmy comment";
  f.events[0].getContent = () => ({ body, msgtype: "m.text" });
  await f.command({ op: "open", room: "!r:test" });
  assert.equal(f.output.at(-1).messages[0].text, body);
});
test("sends a reaction for the selected event", async () => {
  const f = fixture();
  await f.command({ op: "open", room: "!r:test" });
  await f.command({ op: "react", room: "!r:test", event: "$1", key: "A" });
  assert.equal(f.replies[0][1], "m.reaction");
  assert.equal(f.replies[0][2]["m.relates_to"].event_id, "$1");
});
