import React, { useState, useEffect, useRef } from "react";
import { ActivityIndicator, Alert, FlatList, Keyboard, NativeModules, View } from "react-native";
import { children, people, selectRows, validateCreate, viaServers } from "./hubModel";

export const start = { tab: "chats", path: [] };
export const ask = async (op, params = {}) =>
  JSON.parse(await NativeModules.MatrixPanel.directory(JSON.stringify({ op, ...params })));
const userId = /^@[^\s:]+:\S+$/;
const roomId = /^[#!][^\s:]+:\S+$/;
const initials = { items: [] };

function useRequest(op, args, epoch = 0) {
  const key = JSON.stringify([op, args, epoch]);
  const [state, set] = useState({});
  useEffect(() => {
    if (!op) return;
    let alive = true;
    ask(op, args).then(
      (payload) => alive && set({ key, ...payload }),
      () => alive && set({ key, error: true }),
    );
    return () => {
      alive = false;
    };
  }, [key]);
  if (!op) return initials;
  return state.key === key ? { ...initials, ...state } : { ...initials, loading: true };
}
export function makeDirectory({ T, Tap, Icon, Tool, Avatar, Entry, Action, DialogRow, useUI, s }) {
  function Line({ item, detail, onPress, onLongPress, icon }) {
    const { row, align, c, fa } = useUI();
    return (
      <Tap
        onPress={onPress}
        onLongPress={onLongPress}
        style={[row, { minHeight: 68, paddingHorizontal: 13, gap: 13 }]}
      >
        {icon ? (
          <View
            style={[
              s.center,
              { borderRadius: 16, width: 46, height: 46, backgroundColor: c.field },
            ]}
          >
            <Icon name={icon} color={c.blue} />
          </View>
        ) : (
          <Avatar item={item} size={46} />
        )}
        <View
          style={[
            s.fill,
            {
              minHeight: 68,
              justifyContent: "center",
              gap: 3,
              borderBottomWidth: 0.5,
              borderColor: c.line,
            },
          ]}
        >
          <T numberOfLines={1} style={[align, { fontWeight: "bold" }]}>
            {item.name}
          </T>
          {!!detail && (
            <T numberOfLines={1} style={[align, { fontSize: 14, color: c.muted }]}>
              {detail}
            </T>
          )}
        </View>
        {item.invited && <Icon name="mail" color={c.blue} size={20} />}
        <Icon name="chevron_right" size={18} color={c.muted} flip={fa} />
      </Tap>
    );
  }
  function Status({ request, retry }) {
    const { t, c } = useUI();
    if (request.loading) return <ActivityIndicator color={c.blue} style={{ margin: 18 }} />;
    if (request.error)
      return (
        <Tap onPress={retry} style={[s.center, { padding: 18 }]}>
          <T style={{ color: c.blue }}>
            {t("Couldn’t load. Tap to retry", "دریافت اطلاعات ممکن نشد. تلاش دوباره")}
          </T>
        </Tap>
      );
    return null;
  }
  function Hub({
    data,
    route,
    navigate,
    open,
    dialog,
    header,
    menu,
    search,
    setSearch,
    query,
    setQuery,
    back,
    refresh,
  }) {
    const { c, t, row, fa, align } = useUI();
    const { tab, path } = route;
    const space = path[path.length - 1];
    const [term, setTerm] = useState(null),
      [page, setPage] = useState(1),
      [retry, setRetry] = useState(0);
    const tabs = [
      ["chats", t("All chats", "همه"), "message_circle"],
      ["rooms", t("Rooms", "اتاق‌ها"), "hash"],
      ["spaces", t("Spaces", "فضاها"), "layers"],
      ["people", t("People", "افراد"), "users"],
    ];
    const current = tabs.find((x) => x[0] === tab);
    const remote = search && tab === "people" && term && term === query.trim();
    const listing = useRequest(
      space ? "children" : remote ? "users" : null,
      space ? { room: space.id, pages: page } : { target: term, limit: 50 * page },
      retry + refresh,
    );
    const reset = () => {
      setTerm(null);
      setQuery("");
      setPage(1);
      setSearch(false);
      Keyboard.dismiss();
    };
    const change = (next) => {
      reset();
      navigate({ tab: next, path: [] });
    };
    const known = [...data.rooms, ...(data.spaces || [])];
    const inside = children(
      known,
      listing.items,
      path.map((v) => v.id),
    );
    const localPeople =
      tab === "people" ? people(data.rooms, remote ? listing.items : [], data.user) : [];
    const shown = space
      ? selectRows("chats", inside, [], query)
      : tab === "people"
        ? selectRows("chats", localPeople, [], query)
        : selectRows(tab, data.rooms, data.spaces || [], query);
    const matched = new Set(remote ? [...shown, ...listing.items].map((v) => v.id) : []);
    const rows = remote ? localPeople.filter((v) => matched.has(v.id)) : shown;
    const select = (item) => {
      if (tab === "people") {
        dialog("person", item);
        return;
      }
      if (space && !item.joined && !item.invited) {
        dialog("join", item);
        return;
      }
      if (item.space) {
        if (item.invited) {
          dialog("manage", item);
          return;
        }
        reset();
        navigate({ tab: "spaces", path: [...path, item] });
        return;
      }
      open(item.id);
    };
    const plus = () => {
      Keyboard.dismiss();
      if (tab === "people") {
        setSearch(true);
        return;
      }
      dialog(
        tab === "chats" ? "new" : space ? "add" : tab === "spaces" ? "createSpace" : "createRoom",
        space,
      );
    };
    const subtitle = (r) => (r.invited ? t("Invitation", "دعوت‌نامه") : r.topic || r.alias || r.id);
    const head = space ? data.spaces?.find((v) => v.id === space.id) || space : null;
    const searchServer = () => {
      if (query.trim().length >= 2) {
        setPage(1);
        setTerm(query.trim());
        setRetry((v) => v + 1);
        Keyboard.dismiss();
      }
    };
    return (
      <>
        <View style={header}>
          <Tool
            name={search || space ? "arrow_left" : "menu"}
            flip={!!(search || space) && fa}
            label={search || space ? t("Back", "بازگشت") : t("Menu", "منو")}
            action={() => (search ? reset() : space ? back() : menu())}
          />
          {search ? (
            <Entry
              style={[s.fill, s.white]}
              placeholderTextColor="#d1e5f6"
              placeholder={
                tab === "people"
                  ? t("Name or Matrix ID", "نام یا شناسهٔ ماتریکس")
                  : t("Search", "جست‌وجو")
              }
              autoFocus
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                setTerm(null);
              }}
              returnKeyType="search"
              onSubmitEditing={
                tab === "people"
                  ? (e) => {
                      const value = e.nativeEvent.text.trim();
                      if (value.length >= 2) {
                        setQuery(value);
                        setTerm(value);
                        setPage(1);
                        setRetry((n) => n + 1);
                      }
                    }
                  : Keyboard.dismiss
              }
            />
          ) : (
            <T
              style={[
                s.fill,
                s.white,
                align,
                { fontSize: 20, fontWeight: "bold", paddingHorizontal: 9 },
              ]}
              numberOfLines={1}
            >
              {head?.name ||
                (tab === "chats"
                  ? data.offline
                    ? t("Connecting…", "در حال اتصال…")
                    : t("Nexora", "نکسورا")
                  : current[1])}
            </T>
          )}
          <Tool
            name={search ? "x" : "search"}
            label={t("Search", "جست‌وجو")}
            action={() => (search ? reset() : setSearch(true))}
          />
          {!search && (tab === "chats" || tab === "rooms") && (
            <Tool
              name={tab === "chats" ? "pencil" : "plus"}
              label={
                tab === "chats" ? t("New chat", "گفت‌وگوی جدید") : t("Create room", "ساخت اتاق")
              }
              action={plus}
            />
          )}
          {head && !search && (
            <Tool
              name="ellipsis_vertical"
              label={t("Space details", "جزئیات فضا")}
              action={() => dialog("manage", head)}
            />
          )}
        </View>
        <View style={[row, { borderBottomWidth: 0.5, borderColor: c.line }]}>
          {tabs.map(([key, name, icon]) => (
            <Tap
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: key === tab }}
              onPress={() => change(key)}
              style={[
                s.fill,
                s.center,
                {
                  minHeight: 60,
                  gap: 3,
                  borderBottomWidth: 3,
                  borderColor: key === tab ? c.blue : "transparent",
                },
              ]}
            >
              <Icon name={icon} size={21} color={key === tab ? c.blue : c.muted} />
              <T
                style={{
                  fontSize: 13,
                  fontWeight: key === tab ? "bold" : "normal",
                  color: key === tab ? c.blue : c.muted,
                }}
              >
                {name}
              </T>
            </Tap>
          ))}
        </View>
        <FlatList
          key={space?.id || tab}
          data={rows}
          keyExtractor={(r) => r.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: 16, flexGrow: rows.length ? 0 : 1 }}
          ListHeaderComponent={
            <>
              {tab === "rooms" && !search && (
                <Line
                  item={{ name: t("Explore public rooms", "گشت‌وگذار در اتاق‌های عمومی") }}
                  icon="compass"
                  onPress={() => dialog("public")}
                />
              )}
              {tab === "spaces" && !head && !search && (
                <Line
                  item={{ name: t("Create a space", "ساخت فضای جدید") }}
                  icon="plus"
                  onPress={plus}
                />
              )}
              {head && !search && (
                <Line
                  item={head}
                  detail={head.topic || t("Space details and members", "جزئیات و اعضای فضا")}
                  onPress={() => dialog("manage", head)}
                />
              )}
              {tab === "people" && !search && (
                <Line
                  item={{ name: t("Find people", "پیدا کردن افراد") }}
                  detail={t(
                    "Search your server or enter a Matrix ID",
                    "جست‌وجوی نام یا شناسه در سرور",
                  )}
                  icon="user_plus"
                  onPress={plus}
                />
              )}
              {tab === "people" && search && query.trim().length >= 2 && (
                <>
                  {userId.test(query.trim()) && query.trim() !== data.user && (
                    <Line
                      item={{ name: t("Start direct chat", "شروع گفت‌وگوی دونفره") }}
                      detail={query.trim()}
                      icon="message_circle"
                      onPress={() => dialog("person", { id: query.trim(), name: query.trim() })}
                    />
                  )}
                  <Line
                    item={{ name: t("Search server directory", "جست‌وجو در فهرست سرور") }}
                    detail={query.trim()}
                    icon="search"
                    onPress={searchServer}
                  />
                </>
              )}
              <Status request={listing} retry={() => setRetry((v) => v + 1)} />
            </>
          }
          renderItem={({ item: r }) => {
            const action = () => select(r),
              long = () => dialog(tab === "people" ? "person" : "manage", r, space);
            return tab === "people" || r.space || space ? (
              <Line
                item={r}
                detail={tab === "people" ? r.id : subtitle(r)}
                icon={r.space && !r.avatar ? "layers" : undefined}
                onPress={action}
                onLongPress={space && !r.joined ? undefined : long}
              />
            ) : (
              <DialogRow item={r} onPress={action} onLongPress={long} />
            );
          }}
          ListFooterComponent={
            listing.more && page < 10 ? (
              <Tap onPress={() => setPage((v) => v + 1)} style={{ padding: 16 }}>
                <T style={{ color: c.blue, textAlign: "center" }}>
                  {t("Show more", "نمایش بیشتر")}
                </T>
              </Tap>
            ) : null
          }
          ListEmptyComponent={
            !listing.loading && !listing.error ? (
              <View style={[s.center, s.fill, { padding: 26, gap: 14 }]}>
                <Icon name={current[2]} size={46} color={c.muted} />
                <T style={{ color: c.muted, textAlign: "center" }}>
                  {search
                    ? t("No matches", "نتیجه‌ای پیدا نشد")
                    : space
                      ? t(
                          "No visible rooms in this space",
                          "اتاقی در این فضا برایتان نمایش داده نمی‌شود",
                        )
                      : tab === "rooms"
                        ? t("Join a room or create one", "اتاق بسازید یا به یک اتاق بپیوندید")
                        : tab === "spaces"
                          ? t("Organize rooms into spaces", "اتاق‌هایتان را در فضاها دسته‌بندی کنید")
                          : tab === "people"
                            ? t(
                                "Your direct chats will appear here",
                                "افرادی که با آن‌ها گفت‌وگوی دونفره دارید اینجا نمایش داده می‌شوند",
                              )
                            : t("Start a conversation", "گفت‌وگویی را شروع کنید")}
                </T>
              </View>
            ) : null
          }
        />
      </>
    );
  }
  function Panel({
    page,
    data,
    open,
    dialog,
    option,
    close,
    setSheet,
    invoke,
    joined,
    bump,
    confirm,
  }) {
    const { t, align, c } = useUI();
    const { kind, item = {}, context } = page;
    const room = [...data.rooms, ...data.spaces].find((r) => r.id === item.id) || item;
    const id = room.id;
    const [text, setText] = useState(
        kind === "rename" ? room.name : kind === "topic" ? room.topic || "" : "",
      ),
      [extra, setExtra] = useState(""),
      [term, setTerm] = useState(""),
      [limit, setLimit] = useState(50),
      [retry, setRetry] = useState(0),
      [busy, setBusy] = useState(false);
    const active = useRef(true);
    useEffect(() => {
      active.current = true;
      return () => {
        active.current = false;
      };
    }, []);
    const op = ["public", "account", "members", "ignored"].includes(kind)
      ? kind
      : kind === "person"
        ? "profile"
        : null;
    const info = useRequest(op, { room: id, target: kind === "person" ? id : term, limit }, retry);
    const rights = useRequest(
      (["manage", "add", "pin"].includes(kind) && !room.invited) || (kind === "person" && context)
        ? "rights"
        : null,
      { room: kind === "person" ? context?.id : id },
      retry,
    );
    const parent = useRequest(
      kind === "manage" && context ? "rights" : null,
      { room: context?.id },
      retry,
    );
    const target = text.trim();
    const run = async (action, params = {}, done = close) => {
      if (busy) return;
      setBusy(true);
      try {
        const result = await ask(action, { room: id, ...params });
        if (active.current) {
          bump();
          done(result);
        }
      } catch {
        if (active.current)
          Alert.alert(
            t("Action failed", "درخواست انجام نشد"),
            t("Check your connection and permissions.", "اتصال و دسترسی‌تان را بررسی کنید."),
          );
      } finally {
        if (active.current) setBusy(false);
      }
    };
    const warn = (label, fn) =>
      Alert.alert(label, "", [
        { text: t("Cancel", "انصراف") },
        { text: t("Confirm", "تأیید"), onPress: fn },
      ]);
    const title = (label) => (
      <T style={[s.title, { textAlign: "center", paddingHorizontal: 16 }]}>{label}</T>
    );
    const note = (label) => (
      <T
        selectable
        style={{
          color: c.muted,
          fontSize: 14,
          paddingHorizontal: 18,
          textAlign: "center",
          marginBottom: 9,
        }}
      >
        {label}
      </T>
    );
    const field = (placeholder, props = {}) => (
      <Entry
        style={{
          borderRadius: 12,
          backgroundColor: c.field,
          paddingHorizontal: 14,
          marginHorizontal: 16,
          marginVertical: 6,
        }}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        {...props}
      />
    );
    const button = (label, onPress, disabled = false) => (
      <View style={{ marginHorizontal: 16 }}>
        <Action {...{ label, onPress, disabled }} />
      </View>
    );
    const next = (k) => dialog(k, room);
    const retryNow = () => setRetry((n) => n + 1);
    const user = info.person || item;
    const options = extra
      .split("\n")
      .map((v) => v.trim())
      .filter(Boolean);
    const forms = {
      rename: t("Room name", "نام جدید"),
      topic: t("Description", "توضیحات"),
      invite: t("Invite by Matrix ID", "دعوت با شناسهٔ ماتریکس"),
      report: t("Report to your server", "گزارش به مدیر سرور"),
      poll: t("New poll", "نظرسنجی جدید"),
      account: t("My profile", "پروفایل من"),
    };
    const space = kind === "createSpace";
    const create = validateCreate(space ? "space" : "room", text);
    const doJoin = (entry) => run("join", { target: entry.id, via: viaServers(entry) }, joined);
    const allowed = rights.child;
    const entries =
      kind === "add"
        ? selectRows(
            "chats",
            [...data.rooms, ...data.spaces].filter((r) => r.id !== id && !r.invited && !r.direct),
            [],
            text,
          ).slice(0, limit)
        : info.items;
    const chat = item.chat || data.rooms.find((r) => r.peer?.id === id)?.id;
    return (
      <View pointerEvents={busy ? "none" : "auto"}>
        {busy && <ActivityIndicator color={c.blue} />}
        <Status request={info} retry={retryNow} />
        <Status request={rights} retry={retryNow} />
        {["createRoom", "createSpace"].includes(kind) && (
          <>
            {title(
              space
                ? t("New private space", "فضای خصوصی جدید")
                : t("New private room", "اتاق خصوصی جدید"),
            )}
            {note(
              space
                ? t("Group related rooms together.", "اتاق‌های مرتبط را کنار هم بگذارید.")
                : t(
                    "Messages use end-to-end encryption.",
                    "پیام‌های این اتاق رمزگذاری سرتاسری می‌شوند.",
                  ),
            )}
            {field(t("Name", "نام"), { maxLength: 150 })}
            {field(t("Description (optional)", "توضیحات (اختیاری)"), {
              value: extra,
              onChangeText: setExtra,
              maxLength: 500,
            })}
            {button(
              t("Create", "ساختن"),
              () => run("create", { ...create, topic: extra }, joined),
              !create,
            )}
          </>
        )}
        {forms[kind] && (
          <>
            {title(forms[kind])}
            {kind === "account" && (
              <View style={s.center}>
                <Avatar item={{ name: info.name || data.user, avatar: info.avatar }} size={64} />
                {note(info.name)}
                {note(data.user)}
              </View>
            )}
            {field(
              kind === "invite"
                ? "@name:example.org"
                : kind === "poll"
                  ? t("Question", "پرسش")
                  : kind === "account"
                    ? t("New display name", "نام نمایشی جدید")
                    : forms[kind],
              { maxLength: ["account", "rename"].includes(kind) ? 150 : 500 },
            )}
            {kind === "poll" &&
              field(t("One option per line (2–10)", "هر گزینه در یک خط (۲ تا ۱۰ گزینه)"), {
                multiline: true,
                value: extra,
                onChangeText: setExtra,
                maxLength: 1500,
              })}
            {button(
              kind === "invite"
                ? t("Invite", "دعوت")
                : kind === "poll" || kind === "report"
                  ? t("Send", "ارسال")
                  : t("Save", "ذخیره"),
              () => run(kind === "account" ? "displayName" : kind, { target, answers: options }),
              (!target && kind !== "topic") ||
                (kind === "invite" && !userId.test(target)) ||
                (kind === "poll" &&
                  (options.length < 2 ||
                    options.length > 10 ||
                    new Set(options).size !== options.length)),
            )}
          </>
        )}
        {["public", "members", "ignored", "add"].includes(kind) && (
          <>
            {title(
              kind === "members"
                ? t("Members", "اعضا")
                : kind === "public"
                  ? t("Public rooms", "اتاق‌های عمومی")
                  : kind === "add"
                    ? t("Add to space", "افزودن به فضا")
                    : t("Ignored users", "افراد مسدودشده"),
            )}
            {kind === "public" && (
              <>
                {field(t("Room name or #alias:server", "نام یا نشانی اتاق"), {
                  returnKeyType: "search",
                  onSubmitEditing: () => setTerm(target),
                })}
                {roomId.test(target)
                  ? button(t("Join", "پیوستن"), () => doJoin({ id: target }))
                  : button(t("Search", "جست‌وجو"), () => setTerm(target))}
              </>
            )}
            {kind === "add" &&
              (allowed
                ? field(t("Find a room", "جست‌وجوی اتاق"))
                : !rights.loading &&
                  note(
                    t(
                      "Only space managers can add rooms.",
                      "برای افزودن اتاق به دسترسی مدیریت فضا نیاز دارید.",
                    ),
                  ))}
            {(kind !== "add" || allowed) && (
              <>
                {entries.map((v) => (
                  <Line
                    key={v.id}
                    item={v}
                    detail={v.banned ? t("Banned", "محروم") : v.alias || v.id}
                    onPress={() =>
                      kind === "public"
                        ? data.rooms.some((r) => r.id === v.id)
                          ? open(v.id)
                          : dialog("join", v)
                        : kind === "add"
                          ? warn(t("Add to space?", "به فضا اضافه شود؟") + " " + v.name, () =>
                              run("addChild", { target: v.id }),
                            )
                          : dialog("person", v, kind === "members" ? room : null)
                    }
                  />
                ))}
                {!info.loading &&
                  !info.error &&
                  !entries.length &&
                  note(t("Nothing here yet", "فهرست خالی است"))}
                {(info.more || (kind === "add" && entries.length === limit)) &&
                  limit < 500 &&
                  button(t("Show more", "نمایش بیشتر"), () => setLimit((n) => n + 50))}
              </>
            )}
          </>
        )}
        {kind === "person" && (
          <>
            <View style={s.center}>
              <Avatar item={user} size={76} />
              {title(user.name)}
              {note(id)}
            </View>
            {id !== data.user && (
              <>
                {option(
                  "message_circle",
                  chat ? t("Open chat", "نمایش گفت‌وگو") : t("Start chat", "شروع گفت‌وگو"),
                  () => {
                    close();
                    if (chat) open(chat);
                    else invoke({ op: "new", target: id });
                  },
                )}
                {info.person &&
                  option(
                    "ban",
                    info.ignored ? t("Unignore", "رفع مسدودیت") : t("Ignore user", "مسدود کردن"),
                    () =>
                      warn(user.name, () => run("ignore", { target: id, enabled: !info.ignored })),
                    !info.ignored,
                  )}
                {context &&
                  rights.kick &&
                  !item.banned &&
                  option(
                    "log_out",
                    t("Remove member", "حذف از اتاق"),
                    () =>
                      warn(t("Remove member?", "عضو حذف شود؟") + " " + id, () =>
                        run("kick", { room: context.id, target: id }),
                      ),
                    true,
                  )}
                {context &&
                  rights.ban &&
                  option(
                    "ban",
                    item.banned ? t("Lift ban", "رفع محرومیت") : t("Ban member", "محروم کردن عضو"),
                    () =>
                      warn(
                        (item.banned
                          ? t("Lift ban?", "رفع محرومیت؟")
                          : t("Ban member?", "عضو محروم شود؟")) +
                          " " +
                          id,
                        () => run(item.banned ? "unban" : "ban", { room: context.id, target: id }),
                      ),
                    true,
                  )}
              </>
            )}
          </>
        )}
        {kind === "pin" &&
          rights.pin &&
          button(t("Confirm pin change", "تأیید تغییر سنجاق"), () =>
            run("pin", { target: item.event, enabled: !room.pinIds?.includes(item.event) }),
          )}
        {kind === "pin" &&
          !rights.loading &&
          !rights.pin &&
          note(t("Pinning is restricted", "اجازهٔ سنجاق کردن ندارید"))}
        {["join", "manage"].includes(kind) && (
          <>
            <View style={s.center}>
              <Avatar item={room} size={74} />
              {title(room.name)}
              {note(room.alias || id)}
              {!!room.topic && note(room.topic)}
            </View>
            {kind === "join" ? (
              button(t("Join", "پیوستن"), () => doJoin(item))
            ) : room.invited ? (
              <>
                {button(t("Accept", "پذیرفتن"), () => run("accept", {}, () => joined(room)))}
                {option(
                  "x",
                  t("Decline", "رد دعوت"),
                  () => confirm("leave", t("Decline invitation?", "دعوت رد شود؟"), { room: id }),
                  true,
                )}
              </>
            ) : (
              <>
                {room.peer &&
                  option("user_round", room.peer.name, () => dialog("person", room.peer))}
                {option("users", t("Members", "اعضا") + " · " + room.members, () =>
                  next("members"),
                )}
                {rights.invite && option("user_plus", t("Invite", "دعوت"), () => next("invite"))}
                {allowed &&
                  option("plus", t("Add room or space", "افزودن اتاق یا فضا"), () => next("add"))}
                {rights.name && option("pencil", forms.rename, () => next("rename"))}
                {rights.topic && option("info", forms.topic, () => next("topic"))}
                {option(
                  "star",
                  room.favorite
                    ? t("Remove from favorites", "حذف از علاقه‌مندی‌ها")
                    : t("Add to favorites", "افزودن به علاقه‌مندی‌ها"),
                  () => run("favorite", { enabled: !room.favorite }),
                )}
                {!room.space && (
                  <>
                    {option(
                      "mail",
                      room.marked
                        ? t("Clear unread flag", "برداشتن نشان خوانده‌نشده")
                        : t("Mark unread", "علامت‌گذاری به‌عنوان خوانده‌نشده"),
                      () => run("unread", { enabled: !room.marked }),
                    )}
                    {option("chart_column", forms.poll, () => next("poll"))}
                    {room.encrypted
                      ? option("shield_check", t("Recover keys", "بازیابی کلیدها"), () =>
                          setSheet("recover"),
                        )
                      : rights.encrypt &&
                        option("lock_keyhole", t("Enable encryption", "فعال کردن رمزگذاری"), () =>
                          warn(
                            t(
                              "Enable end-to-end encryption permanently?",
                              "رمزگذاری سرتاسری برای همیشه فعال شود؟",
                            ),
                            () => run("encrypt"),
                          ),
                        )}
                  </>
                )}
                {parent.child &&
                  option(
                    "x",
                    t("Remove from space", "حذف از فضا"),
                    () =>
                      warn(t("Unlink from space?", "از فضا حذف شود؟") + " " + context.name, () =>
                        run("removeChild", { room: context.id, target: id }),
                      ),
                    true,
                  )}
                {option("flag", forms.report, () => next("report"))}
                {option(
                  "log_out",
                  room.space ? t("Leave space", "ترک فضا") : t("Leave room", "ترک اتاق"),
                  () =>
                    confirm("leave", t("Leave", "ترک") + " " + room.name + t("?", "؟"), {
                      room: id,
                    }),
                  true,
                )}
              </>
            )}
          </>
        )}
      </View>
    );
  }
  return { Hub, Panel };
}
