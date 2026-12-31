// Matrix stays in the bundled Element client. Only display data crosses the local message port.
(() => {
  let port, client, active, timer, observer;
  const events = [
    "Room.timeline",
    "Room.localEchoUpdated",
    "Room.receipt",
    "Room.name",
    "Room.myMembership",
    "Event.decrypted",
    "Room",
    "sync",
  ];
  const post = (value) => port?.postMessage(JSON.stringify(value));
  const schedule = () => {
    if (!timer)
      timer = setTimeout(() => {
        timer = null;
        refresh();
      }, 120);
  };
  function row(event) {
    const c = event.getContent();
    const relation = event.getRelation();
    if (event.isRedacted() || relation?.rel_type === "m.replace") return null;
    if (!["m.room.message", "m.room.encrypted", "m.sticker"].includes(event.getType())) return null;
    const id = event.getId();
    if (!id) return null;
    return {
      id,
      sender: event.getSender(),
      name: event.sender?.name || event.getSender(),
      text:
        typeof c.body === "string"
          ? (c["m.relates_to"]?.["m.in_reply_to"]
              ? c.body.replace(/^> [^\n]*(?:\n> [^\n]*)*\n\n/, "")
              : c.body
            ).slice(0, 6000)
          : "",
      ts: event.getTs(),
      status: event.status,
      reply: c["m.relates_to"]?.["m.in_reply_to"]?.event_id,
      media: !["m.text", "m.notice", "m.emote"].includes(c.msgtype),
      encrypted: event.getType() === "m.room.encrypted" || event.isDecryptionFailure?.(),
    };
  }
  function refresh() {
    const next = window.mxMatrixClientPeg?.get();
    if (next !== client) {
      events.forEach((e) => client?.off(e, schedule));
      active = null;
      client = next;
      events.forEach((e) => client?.on(e, schedule));
    }
    if (!client || !document.querySelector(".mx_MatrixChat")) {
      post({ type: "auth", ready: !!document.querySelector(".mx_AuthPage") });
      return;
    }
    const user = client.getUserId();
    const joined = client
      .getRooms()
      .filter((r) => r.getMyMembership() === "join" && !r.isSpaceRoom());
    const rooms = joined
      .map((r) => {
        const timeline = r.getLiveTimeline().getEvents();
        let last;
        for (let i = timeline.length - 1; i >= 0 && !last; i--) last = row(timeline[i]);
        return {
          id: r.roomId,
          name: r.name,
          ts: last?.ts || 0,
          preview: last?.text?.slice(0, 130),
          locked: last?.encrypted,
          unread: r.getUnreadNotificationCount(),
          encrypted: r.hasEncryptionStateEvent(),
        };
      })
      .sort((a, b) => b.ts - a.ts);
    const room = joined.find((r) => r.roomId === active);
    const messages = [],
      reactions = new Map();
    if (room) {
      const timeline = [
        ...room.getLiveTimeline().getEvents(),
        ...(room.getPendingEvents?.() || []),
      ];
      const seen = new Set();
      for (let i = timeline.length - 1; i >= 0 && messages.length < 150; i--) {
        const event = timeline[i];
        if (event.getType() === "m.reaction" && !event.isRedacted()) {
          const rel = event.getRelation();
          if (rel?.key) {
            const group = reactions.get(rel.event_id) || new Map();
            const entry = group.get(rel.key) || { key: rel.key, count: 0 };
            entry.count++;
            if (event.getSender() === user) entry.mine = event.getId();
            group.set(rel.key, entry);
            reactions.set(rel.event_id, group);
          }
        }
        const item = row(event);
        if (!item || seen.has(item.id)) continue;
        seen.add(item.id);
        item.reactions = Array.from(reactions.get(item.id)?.values() || []).slice(0, 12);
        if (item.sender === user)
          item.read = room.getUsersReadUpTo?.(event)?.some((id) => id !== user);
        messages.push(item);
      }
    }
    post({
      type: "data",
      user,
      rooms,
      messages,
      active: room?.roomId,
      offline: client.getSyncState() === "ERROR",
      writable: room?.currentState.maySendEvent("m.room.message", user),
    });
  }
  async function command({ data }) {
    const req = JSON.parse(data);
    try {
      if (req.op === "sync") return refresh();
      if (req.op === "auth") {
        if (!document.querySelector(".mx_MatrixChat")) {
          const route = req.register ? "#/register" : "#/login";
          const settings = window.mxSettingsStore;
          if (
            settings &&
            ["fa", "en"].includes(req.lang) &&
            !document.documentElement.lang.startsWith(req.lang)
          ) {
            await settings.setValue("language", null, "device", req.lang);
            window.location.hash = route;
            window.location.reload();
          } else window.location.hash = route;
        }
        return;
      }
      if (req.op === "open") {
        active = req.room;
        refresh();
        return;
      }
      const r = client?.getRoom(req.room);
      if (!r || req.room !== active || r.roomId !== active || r.getMyMembership() !== "join")
        throw Error();
      if (req.op === "full") {
        window.mxDispatcher.dispatch({ action: "view_room", room_id: active, event_id: req.event });
        return;
      }
      if (r.hasEncryptionStateEvent() && !client.getCrypto()) throw Error();
      if (req.op === "send") {
        if (!req.text.trim() || !r.currentState.maySendEvent("m.room.message", client.getUserId()))
          throw Error();
        const content = { msgtype: "m.text", body: req.text };
        if (req.reply) content["m.relates_to"] = { "m.in_reply_to": { event_id: req.reply } };
        await client.sendEvent(active, "m.room.message", content);
      } else if (req.op === "react") {
        if (req.mine) {
          const prior = r.findEventById(req.mine);
          if (prior?.getSender() !== client.getUserId() || prior.getType() !== "m.reaction")
            throw Error();
          await client.redactEvent(active, req.mine);
        } else
          await client.sendEvent(active, "m.reaction", {
            "m.relates_to": { rel_type: "m.annotation", event_id: req.event, key: req.key },
          });
      } else if (req.op === "read") {
        const event = r.findEventById(req.event);
        if (event && !event.status)
          await client.sendReadReceipt(
            event,
            window.mxSettingsStore?.getValue("sendReadReceipts", active) === true
              ? "m.read"
              : "m.read.private",
          );
      }
      post({ type: "ack", id: req.id, ok: true });
      schedule();
    } catch {
      post({ type: "ack", id: req.id, ok: false });
    }
  }
  window.addEventListener("message", (e) => {
    if (e.data !== "nexora-v1" || e.source != null || !e.ports?.length) return;
    port?.close();
    port = e.ports[0];
    port.onmessage = command;
    observer?.disconnect();
    let last;
    observer = new MutationObserver(() => {
      const state = document.querySelector(".mx_MatrixChat,.mx_AuthPage");
      if (state !== last) {
        last = state;
        schedule();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    refresh();
  });
})();
