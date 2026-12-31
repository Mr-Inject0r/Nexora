import React, { memo, useEffect, useState, useCallback, useRef } from "react";
import {
  AppRegistry,
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  Image,
  ScrollView,
  Keyboard,
  NativeModules,
  DeviceEventEmitter,
  StyleSheet,
  BackHandler,
  Alert,
  Modal,
  Animated,
  PanResponder,
  useColorScheme,
  useWindowDimensions,
  ActivityIndicator,
  StatusBar,
} from "react-native";

const panel = NativeModules.MatrixPanel;
const send = (data) => panel.command(JSON.stringify(data));
const blue = "#2569eb";
const avatars = ["#2765d6", "#8352d7", "#cb5267", "#10857c", "#b15e23"];
const initial = (data) => Array.from(data || "?")[0].toUpperCase();
const clock = (ts) =>
  ts ? new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
const Txt = ({ style, ...props }) => <Text {...props} style={[s.text, style]} />;
const Tap = ({ style, ...props }) => (
  <Pressable
    accessibilityRole="button"
    android_ripple={{ color: "#839ab336" }}
    {...props}
    style={({ pressed }) => [style, pressed && { opacity: 0.68 }]}
  />
);
function Avatar({ name, size = 50 }) {
  return (
    <View
      style={[
        s.center,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: avatars[(name || "?").codePointAt(0) % avatars.length],
        },
      ]}
    >
      <Txt style={{ color: "white", fontSize: size * 0.44 }}>{initial(name)}</Txt>
    </View>
  );
}
function Button({ label, onPress, style }) {
  return (
    <Tap style={[s.action, style]} onPress={onPress}>
      <Txt style={s.white}>{label}</Txt>
    </Tap>
  );
}

const Bubble = memo(function Bubble({
  item,
  own,
  colors,
  fa,
  onMenu,
  onReply,
  quoted,
  onFull,
  onReaction,
}) {
  const x = useRef(new Animated.Value(0)).current;
  const reset = () =>
    Animated.spring(x, {
      toValue: 0,
      useNativeDriver: true,
      overshootClamping: true,
      speed: 25,
    }).start();
  const gesture = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx < -12 && Math.abs(g.dx) > 1.6 * Math.abs(g.dy),
    onPanResponderMove: (_, g) => x.setValue(Math.min(0, Math.max(-75, g.dx * 0.8))),
    onPanResponderRelease: (_, g) => {
      reset();
      if (g.dx < -62 && !item.status) onReply(item);
    },
    onPanResponderTerminate: reset,
  });
  const side = own ? "flex-end" : "flex-start";
  return (
    <Animated.View
      {...gesture.panHandlers}
      style={{
        transform: [{ translateX: x }],
        alignSelf: side,
        maxWidth: "88%",
        marginVertical: 3,
      }}
    >
      <Tap
        style={[
          s.bubble,
          { backgroundColor: own ? colors.own : colors.card },
          own ? { borderBottomRightRadius: 4 } : { borderBottomLeftRadius: 4 },
        ]}
        onLongPress={() => !item.status && onMenu(item)}
        delayLongPress={390}
        onPress={() => (item.media || item.encrypted ? onFull(item) : Keyboard.dismiss())}
      >
        {!own && (
          <Txt numberOfLines={1} style={{ fontSize: 13, color: colors.accent }}>
            {item.name}
          </Txt>
        )}
        {!!item.reply && (
          <View style={s.quote}>
            <Txt style={{ color: colors.muted, fontSize: 13 }} numberOfLines={2}>
              {quoted?.text || (fa ? "پاسخ به پیام" : "Reply")}
            </Txt>
          </View>
        )}
        <Txt selectable={false} style={{ color: colors.ink, fontSize: 16, lineHeight: 24 }}>
          {item.encrypted
            ? fa
              ? "برای بررسی رمزنگاری بزنید"
              : "Check encryption"
            : item.media
              ? "↗  " + item.text
              : item.text}
        </Txt>
        <View style={[s.row, { justifyContent: "flex-end", gap: 4, flexWrap: "wrap" }]}>
          {item.reactions?.map((r) => (
            <Tap key={r.key} onPress={() => onReaction(item, r.key, r.mine)} style={s.pill}>
              <Txt style={{ fontSize: 13, color: colors.ink }}>
                {r.key} {r.count}
              </Txt>
            </Tap>
          ))}
          <Txt style={{ fontSize: 11, color: colors.muted }}>{clock(item.ts)}</Txt>
          {own && (
            <Text style={{ fontSize: 13, color: colors.accent }}>
              {item.status === "not_sent" ? "!" : item.status ? "◷" : item.read ? "✓✓" : "✓"}
            </Text>
          )}
        </View>
      </Tap>
    </Animated.View>
  );
});

const palettes = {
  dark: {
    bg: "#111827",
    card: "#202c3d",
    ink: "#f2f6ff",
    muted: "#adbed7",
    accent: "#8dc8ff",
    field: "#162133",
    own: "#294d73",
    wall: "#111c2c",
  },
  light: {
    bg: "#f5f8ff",
    card: "#ffffff",
    ink: "#142039",
    muted: "#566882",
    accent: "#155bb9",
    field: "#ecf1f8",
    own: "#dcf8d3",
    wall: "#d8e7e2",
  },
};
const empty = { rooms: [], messages: [] };
function App({ language }) {
  const dark = useColorScheme() === "dark",
    colors = dark ? palettes.dark : palettes.light;
  const [fa, setFa] = useState(language === "fa");
  const t = (en, ir) => (fa ? ir : en);
  const { height } = useWindowDimensions();
  const [data, setData] = useState(empty),
    [room, setRoom] = useState(null);
  const [sheet, setSheet] = useState(null),
    [reply, setReply] = useState(null);
  const [query, setQuery] = useState(""),
    [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => {
      pending.current = null;
      setBusy(false);
      Alert.alert(
        t("Check delivery before resending", "پیش از ارسال دوباره، وضعیت پیام را بررسی کنید."),
      );
    }, 30000);
    return () => clearTimeout(timer);
  }, [busy]);
  const active = useRef(),
    input = useRef(),
    list = useRef(),
    drafts = useRef(new Map()),
    pending = useRef(),
    login = useRef(false);
  const direction = { flexDirection: fa ? "row-reverse" : "row" },
    ink = { color: colors.ink },
    muted = { color: colors.muted };
  const align = { textAlign: fa ? "right" : "left" };
  const toggle = () => {
    panel.language(fa ? "en" : "fa");
    setFa(!fa);
  };
  const more = useCallback(
    (item) => {
      setSheet(null);
      Keyboard.dismiss();
      if (room) send({ op: "full", room: room.id, event: item?.id });
      panel.panel(true);
    },
    [room],
  );
  const auth = (register) => {
    login.current = true;
    send({ op: "auth", register, lang: fa ? "fa" : "en" });
    panel.panel(true);
  };
  function open(next) {
    if (room) drafts.current.set(room.id, text);
    active.current = next?.id;
    setText(drafts.current.get(next?.id) || "");
    setReply(null);
    setSheet(null);
    setRoom(next);
    send({ op: "open", room: next?.id || null });
  }
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener("matrixState", (raw) => {
      const state = JSON.parse(raw);
      if (state.type === "native") {
        login.current = false;
      }
      if (state.type === "data") {
        if (login.current) {
          login.current = false;
          panel.panel(false);
        }
        if (active.current && !state.rooms.some((r) => r.id === active.current)) {
          drafts.current.delete(active.current);
          active.current = null;
          setRoom(null);
          setReply(null);
          setSheet(null);
          setText("");
        }
        setData(state);
      }
      if (state.type === "auth" && state.ready) {
        setData(empty);
        setRoom(null);
        setReply(null);
        setSheet(null);
        setText("");
        setQuery("");
        active.current = null;
        drafts.current.clear();
        pending.current = null;
        setBusy(false);
      }
      if (state.type === "ack" && state.id && pending.current?.id === state.id) {
        const job = pending.current;
        pending.current = null;
        setBusy(false);
        if (state.ok) {
          if (drafts.current.get(job.room) === job.text) drafts.current.delete(job.room);
          if (job.op === "send" && job.room === active.current) {
            setText((prev) => (prev === job.text ? "" : prev));
            setReply((prev) => (prev?.id === job.reply ? null : prev));
          }
        } else
          Alert.alert(
            fa ? "ارسال نشد" : "Could not send",
            fa ? "وضعیت اتاق را در نمای کامل بررسی کنید." : "Check this room in full view.",
          );
      }
    });
    send({ op: "sync" });
    return () => sub.remove();
  }, [fa]);
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (sheet) setSheet(null);
      else if (reply) setReply(null);
      else if (room) open(null);
      else if (query) setQuery("");
      else return false;
      return true;
    });
    return () => back.remove();
  });
  const messages = room && data.active === room.id ? data.messages : [];
  const current = data.rooms.find((r) => r.id === room?.id);
  const onReply = useCallback((item) => {
    setSheet(null);
    setReply(item);
    input.current?.focus();
  }, []);
  const react = useCallback(
    (item, key, mine) => {
      setSheet(null);
      send({ op: "react", room: room.id, event: item.id, key, mine });
    },
    [room],
  );
  const submit = () => {
    if (!text.trim() || pending.current || !data.writable || data.active !== room.id) return;
    const job = { op: "send", id: String(Date.now()), room: room.id, text, reply: reply?.id };
    pending.current = job;
    setBusy(true);
    send(job);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const header = [
    s.row,
    direction,
    { backgroundColor: colors.card, paddingHorizontal: 10, minHeight: 58 },
  ];
  const rows = data.rooms.filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  const backButton = (
    <Tap accessibilityLabel={t("Back", "بازگشت")} style={s.icon} onPress={() => open(null)}>
      <Text style={{ color: colors.accent, fontSize: 32 }}>{fa ? "›" : "‹"}</Text>
    </Tap>
  );
  const langButton = (
    <Tap style={s.icon} onPress={toggle}>
      <Txt style={{ color: colors.accent }}>{fa ? "EN" : "فا"}</Txt>
    </Tap>
  );
  const centered = { color: colors.muted, textAlign: "center", margin: 24 };
  return (
    <View style={[s.fill, { backgroundColor: colors.bg, direction: "ltr" }]}>
      <StatusBar barStyle="light-content" backgroundColor="#192536" />
      {!data.user ? (
        <ScrollView
          contentContainerStyle={[s.welcome, { minHeight: height > 480 ? "100%" : undefined }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignSelf: fa ? "flex-start" : "flex-end" }}>{langButton}</View>
          <View style={[s.center, { marginVertical: height > 580 ? 44 : 12 }]}>
            <Image source={{ uri: "icon" }} style={{ width: 100, height: 100 }} />
            <Text
              style={[ink, { fontSize: 38, fontWeight: "800", letterSpacing: -1, marginTop: 18 }]}
            >
              Nexora
            </Text>
            <Txt style={[centered, { margin: 12, lineHeight: 25 }]}>
              {t("Your Matrix conversations, together.", "همهٔ گفت‌وگوهای ماتریکس، یک‌جا")}
            </Txt>
          </View>
          <View style={{ width: "100%", maxWidth: 430, alignSelf: "center", gap: 8 }}>
            <Button label={t("Sign in", "ورود به حساب")} onPress={() => auth(false)} />
            <Tap style={[s.action, { backgroundColor: colors.field }]} onPress={() => auth(true)}>
              <Txt style={{ color: colors.accent }}>{t("Create an account", "ساخت حساب")}</Txt>
            </Tap>
            <Txt style={[centered, { fontSize: 13, margin: 12 }]}>
              {t(
                "Choose your Matrix server at sign-in",
                "هنگام ورود می‌توانید سرورتان را انتخاب کنید.",
              )}
            </Txt>
          </View>
        </ScrollView>
      ) : !room ? (
        <View style={[s.fill, { backgroundColor: colors.card }]}>
          <View style={header}>
            <Tap
              accessibilityLabel={t("All features", "همهٔ امکانات")}
              style={s.icon}
              onPress={() => more()}
            >
              <Text style={[ink, { fontSize: 23 }]}>☰</Text>
            </Tap>
            <Txt style={[s.fill, ink, align, { fontSize: 21 }]}>{t("Chats", "گفت‌وگوها")}</Txt>
            {langButton}
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholderTextColor={colors.muted}
            placeholder={t("Search conversations", "جست‌وجوی گفت‌وگوها")}
            style={[s.text, s.search, align, ink, { backgroundColor: colors.field }]}
            returnKeyType="search"
          />
          {data.offline && <Txt style={centered}>{t("Reconnecting…", "در حال اتصال…")}</Txt>}
          <FlatList
            data={rows}
            keyExtractor={(r) => r.id}
            initialNumToRender={12}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingBottom: 86 }}
            ListEmptyComponent={
              <Txt style={centered}>
                {query
                  ? t("No matches", "نتیجه‌ای پیدا نشد")
                  : t(
                      "Open the full view to start a chat.",
                      "برای شروع گفت‌وگو نمای کامل را باز کنید.",
                    )}
              </Txt>
            }
            renderItem={({ item }) => (
              <Tap
                style={[s.row, direction, s.room]}
                onPress={() => {
                  Keyboard.dismiss();
                  open(item);
                }}
              >
                <Avatar name={item.name} />
                <View style={s.fill}>
                  <Txt numberOfLines={1} style={[ink, align, { fontSize: 17 }]}>
                    {item.name}
                  </Txt>
                  <Txt numberOfLines={1} style={[muted, align, { fontSize: 14 }]}>
                    {item.locked ? t("Encrypted message", "پیام رمزگذاری‌شده") : item.preview}
                  </Txt>
                </View>
                <View style={s.center}>
                  <Txt style={[muted, { fontSize: 11 }]}>{clock(item.ts)}</Txt>
                  {item.unread > 0 && (
                    <View style={s.unread}>
                      <Txt style={[s.white, { fontSize: 12 }]}>{item.unread}</Txt>
                    </View>
                  )}
                </View>
              </Tap>
            )}
          />
          <Tap
            onPress={() => more()}
            accessibilityLabel={t("Open full view", "نمای کامل")}
            style={[s.float, fa ? { left: 20 } : { right: 20 }]}
          >
            <Text style={{ color: "white", fontSize: 30 }}>＋</Text>
          </Tap>
        </View>
      ) : (
        <View style={[s.fill, { backgroundColor: colors.wall }]}>
          <View style={header}>
            {backButton}
            <Avatar size={39} name={current?.name || room.name} />
            <Tap style={s.fill} onPress={() => more()}>
              <Txt numberOfLines={1} style={[ink, align, { fontSize: 17 }]}>
                {current?.name || room.name}
              </Txt>
              <Txt numberOfLines={1} style={[muted, align, { fontSize: 12 }]}>
                {data.offline
                  ? t("Connecting…", "اتصال…")
                  : current?.encrypted
                    ? t("Encrypted", "رمزگذاری‌شده")
                    : t("Matrix room", "گفت‌وگوی ماتریکس")}
              </Txt>
            </Tap>
            <Tap
              style={s.icon}
              accessibilityLabel={t("Full view", "نمای کامل")}
              onPress={() => more()}
            >
              <Text style={[ink, { fontSize: 26 }]}>⋮</Text>
            </Tap>
          </View>
          <FlatList
            inverted
            ref={list}
            data={messages}
            keyExtractor={(m) => m.id}
            initialNumToRender={16}
            windowSize={7}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ padding: 9 }}
            ListFooterComponent={
              <Tap onPress={() => more()}>
                <Txt style={[centered, { color: colors.ink }]}>
                  {t("Full history and tools", "تاریخچه و امکانات کامل")}
                </Txt>
              </Tap>
            }
            renderItem={({ item }) => (
              <Bubble
                item={item}
                fa={fa}
                own={item.sender === data.user}
                colors={colors}
                quoted={messages.find((m) => m.id === item.reply)}
                onMenu={setSheet}
                onReply={onReply}
                onFull={more}
                onReaction={react}
              />
            )}
          />
          {reply && (
            <View style={[header, { minHeight: 48 }]}>
              <View style={s.fill}>
                <Txt numberOfLines={1} style={[align, { color: colors.accent, fontSize: 13 }]}>
                  {reply.name}
                </Txt>
                <Txt style={[align, muted, { fontSize: 13 }]} numberOfLines={1}>
                  {reply.text}
                </Txt>
              </View>
              <Tap onPress={() => setReply(null)} style={s.icon}>
                <Txt style={ink}>×</Txt>
              </Tap>
            </View>
          )}
          {current && data.active === room.id && data.writable ? (
            <View style={[s.row, { padding: 7, alignItems: "flex-end" }]}>
              <View style={[s.row, s.fill, { backgroundColor: colors.card, borderRadius: 24 }]}>
                <Tap
                  style={s.icon}
                  onPress={() => more()}
                  accessibilityLabel={t("Attachments in full view", "پیوست در نمای کامل")}
                >
                  <Text style={[muted, { fontSize: 27 }]}>＋</Text>
                </Tap>
                <TextInput
                  ref={input}
                  style={[
                    s.fill,
                    s.text,
                    ink,
                    align,
                    {
                      minHeight: 46,
                      maxHeight: Math.max(46, Math.min(120, height * 0.22)),
                      paddingRight: 15,
                    },
                  ]}
                  multiline
                  placeholder={t("Message", "پیام")}
                  placeholderTextColor={colors.muted}
                  value={text}
                  onChangeText={setText}
                />
              </View>
              <Tap
                accessibilityLabel={t("Send", "ارسال")}
                disabled={!text.trim() || busy}
                style={[s.send, { opacity: text.trim() ? 1 : 0.65 }]}
                onPress={submit}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ fontSize: 24, color: "white" }}>➤</Text>
                )}
              </Tap>
            </View>
          ) : (
            <Button label={t("Open full view", "باز کردن نمای کامل")} onPress={() => more()} />
          )}
        </View>
      )}
      <Modal
        transparent
        visible={!!sheet}
        animationType="fade"
        onRequestClose={() => setSheet(null)}
      >
        <Pressable style={s.scrim} onPress={() => setSheet(null)}>
          <View style={[s.sheet, { backgroundColor: colors.card }]}>
            <View style={[s.row, { justifyContent: "space-around", flexWrap: "wrap", gap: 0 }]}>
              {["👍", "❤️", "🔥", "😂", "😮", "👏"].map((key) => (
                <Tap
                  key={key}
                  style={s.icon}
                  onPress={() =>
                    react(sheet, key, sheet?.reactions?.find((r) => r.key === key)?.mine)
                  }
                >
                  <Text style={{ fontSize: 24 }}>{key}</Text>
                </Tap>
              ))}
            </View>
            <Button onPress={() => onReply(sheet)} label={t("Reply", "پاسخ")} />
            <Tap style={s.icon} onPress={() => more(sheet)}>
              <Txt style={ink}>{t("More actions", "گزینه‌های بیشتر")}</Txt>
            </Tap>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1 },
  text: { fontFamily: "Vazir", fontSize: 16, includeFontPadding: false },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { alignItems: "center", justifyContent: "center" },
  welcome: { flexGrow: 1, padding: 24, justifyContent: "space-between" },
  icon: { minWidth: 44, minHeight: 46, alignItems: "center", justifyContent: "center" },
  action: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: blue,
    justifyContent: "center",
    alignItems: "center",
  },
  white: { color: "white", fontSize: 17 },
  search: {
    height: 46,
    marginHorizontal: 14,
    paddingHorizontal: 16,
    borderRadius: 23,
    marginBottom: 10,
  },
  room: { paddingHorizontal: 14, paddingVertical: 10, minHeight: 73, gap: 12 },
  unread: {
    backgroundColor: blue,
    borderRadius: 14,
    minWidth: 22,
    paddingHorizontal: 5,
    alignItems: "center",
  },
  float: {
    position: "absolute",
    bottom: 20,
    width: 58,
    height: 58,
    backgroundColor: blue,
    borderRadius: 30,
    elevation: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  send: {
    width: 46,
    height: 46,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: blue,
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 4,
    elevation: 1,
    minWidth: 76,
  },
  quote: { borderLeftWidth: 3, borderColor: blue, paddingLeft: 8, marginVertical: 3 },
  pill: { backgroundColor: "#629af330", paddingHorizontal: 7, borderRadius: 14, minHeight: 24 },
  scrim: { flex: 1, backgroundColor: "#06162b66", justifyContent: "flex-end" },
  sheet: { gap: 8, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 14 },
});
AppRegistry.registerComponent("Nexora", () => App);
