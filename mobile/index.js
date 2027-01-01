import { ask, start, makeDirectory } from "./directory";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  AppRegistry,
  Platform,
  PermissionsAndroid,
  View,
  Text,
  Image,
  TextInput,
  ScrollView,
  FlatList,
  Pressable,
  Modal,
  StatusBar,
  Keyboard,
  Alert,
  BackHandler,
  Animated,
  PanResponder,
  AppState,
  DeviceEventEmitter,
  NativeModules,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  ActivityIndicator,
  Share,
} from "react-native";
const { destinationFor } = require("./hubModel");
const { server, group } = require("./model");
const bridge = NativeModules.MatrixPanel;
const send = (q) => bridge.command(JSON.stringify(q));
const clock = (ts, fa) =>
  ts
    ? new Date(ts).toLocaleTimeString(fa ? "fa-IR" : "en-GB", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
const light = {
  bg: "#fff",
  field: "#f1f3f5",
  ink: "#17212b",
  muted: "#707b84",
  bar: "#517da2",
  blue: "#3390ec",
  wall: "#c5d9ac",
  own: "#efffde",
  line: "#e4e8eb",
  tick: "#459b45",
  pattern: "#345c2e",
};
const night = {
  bg: "#212d3b",
  field: "#17212b",
  ink: "#f5f7fa",
  muted: "#99aabc",
  bar: "#212d3b",
  blue: "#60aeef",
  wall: "#0e1621",
  own: "#2b5278",
  line: "#17212b",
  tick: "#8fd6ff",
  pattern: "#6696bf",
};
const C = React.createContext(null),
  useUI = () => React.useContext(C);
const txt = (style) => [{ fontFamily: "Vazir", includeFontPadding: false, fontSize: 16 }, style];
function T({ style, ...p }) {
  const { c } = useUI();
  return <Text {...p} style={txt([{ color: c.ink }, style])} />;
}
const Tap = ({ style, ...p }) => (
  <Pressable
    accessibilityRole="button"
    android_ripple={{ color: "#80808029" }}
    style={({ pressed }) => [style, pressed && { opacity: 0.74 }]}
    {...p}
  />
);
const Icon = ({ name, size = 24, color = "white", flip }) => (
  <Image
    source={{ uri: "nx_" + name }}
    style={{ height: size, width: size, tintColor: color, transform: [{ scaleX: flip ? -1 : 1 }] }}
  />
);
const Tool = ({ action, label, ...p }) => (
  <Tap onPress={action} accessibilityLabel={label} style={s.tool}>
    <Icon {...p} />
  </Tap>
);
const cache = new Map();
function Thumb({ source, style }) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    if (!source || cache.has(source)) return;
    const sub = DeviceEventEmitter.addListener("nxThumb", (key) => {
      if (source === key) setImage(key + Date.now());
    });
    send({ op: "thumbnail", key: source });
    return () => sub.remove();
  }, [source]);
  return cache.has(source) ? <Image style={style} source={{ uri: cache.get(source) }} /> : null;
}
function Avatar({ item, size = 52 }) {
  const name = item?.name || item?.sender || "?";
  const color = ["#e26b60", "#58ac65", "#5fa4da", "#9276d6", "#e19c46", "#48b9b3"][
    name.codePointAt(0) % 6
  ];
  const shape = { height: size, width: size, borderRadius: size / 2 };
  return (
    <View style={[shape, s.center, { backgroundColor: color }]}>
      <T style={{ fontSize: size * 0.4, color: "white" }}>
        {name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((a) => Array.from(a)[0])
          .join("")
          .toUpperCase()}
      </T>
      <Thumb source={item?.avatar} style={[shape, s.absolute]} />
    </View>
  );
}
function Entry({ style, ...p }) {
  const { c, align } = useUI();
  return (
    <TextInput
      autoCapitalize="none"
      placeholderTextColor={c.muted}
      selectionColor={c.blue}
      style={txt([{ color: c.ink, minHeight: 48 }, align, style])}
      {...p}
    />
  );
}
function Action({ label, onPress, disabled }) {
  const { c } = useUI();
  return (
    <Tap
      disabled={disabled}
      onPress={onPress}
      style={[
        s.center,
        {
          marginVertical: 8,
          minHeight: 50,
          borderRadius: 12,
          backgroundColor: c.blue,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <T style={s.white}>{label}</T>
    </Tap>
  );
}
function Welcome({ methods, busy, invoke, back, switchLang }) {
  const { t, c, fa, align, row } = useUI();
  const [host, setHost] = useState("matrix.org"),
    [user, setUser] = useState(""),
    [pass, setPass] = useState("");
  const discover = () => server(host) && invoke({ op: "discover", server: server(host) });
  const password = () => {
    if (pass && user.trim()) {
      invoke({ op: "password", user: user.trim(), password: pass });
      setPass("");
    }
  };
  return (
    <View style={s.fill}>
      <View style={[row, { height: 56, paddingHorizontal: 10 }]}>
        {methods && (
          <Tool
            name="arrow_left"
            color={c.muted}
            flip={fa}
            label={t("Back", "بازگشت")}
            action={back}
          />
        )}
        <View style={s.fill} />
        <Tap style={s.tool} onPress={switchLang}>
          <T style={{ color: c.blue }}>{fa ? "EN" : "فا"}</T>
        </Tap>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: 25,
          paddingBottom: 40,
        }}
      >
        <View style={{ width: "100%", maxWidth: 420, alignSelf: "center" }}>
          <Image
            source={{ uri: "icon" }}
            style={{ alignSelf: "center", width: methods ? 72 : 116, height: methods ? 72 : 116 }}
          />
          <T style={s.title}>{methods ? t("Sign in to Nexora", "ورود به نکسورا") : "Nexora"}</T>
          <T style={{ color: c.muted, textAlign: "center", marginBottom: 26, lineHeight: 24 }}>
            {methods
              ? methods.host
              : t(
                  "Choose your Matrix server to continue.",
                  "برای شروع، سرور ماتریکس خود را انتخاب کنید.",
                )}
          </T>
          {!methods ? (
            <>
              <T style={[align, { color: c.blue, fontSize: 13 }]}>{t("Server", "سرور")}</T>
              <Entry
                value={host}
                onChangeText={setHost}
                autoCorrect={false}
                keyboardType="url"
                style={[s.line, { textAlign: "left", borderColor: c.blue, marginBottom: 20 }]}
                returnKeyType="next"
                onSubmitEditing={discover}
              />
              <Action
                label={t("Continue", "ادامه")}
                onPress={discover}
                disabled={busy || !server(host)}
              />
            </>
          ) : (
            <>
              {methods.password && (
                <>
                  <Entry
                    style={[s.line, { borderColor: c.line }]}
                    placeholder={t("Username", "نام کاربری")}
                    value={user}
                    onChangeText={setUser}
                    autoComplete="username"
                  />
                  <Entry
                    style={[s.line, { borderColor: c.line, marginBottom: 20 }]}
                    placeholder={t("Password", "گذرواژه")}
                    secureTextEntry
                    value={pass}
                    onChangeText={setPass}
                    autoComplete="password"
                    onSubmitEditing={password}
                  />
                  <Action
                    disabled={!pass || !user.trim() || busy}
                    label={t("Sign in", "ورود")}
                    onPress={password}
                  />
                </>
              )}
              {methods.browser && (
                <Action
                  disabled={busy}
                  label={t("Sign in with your server", "ورود از طریق سرور")}
                  onPress={() => invoke({ op: "browser" })}
                />
              )}
              {methods.register && (
                <Tap
                  disabled={busy}
                  style={[s.center, { minHeight: 50 }]}
                  onPress={() => invoke({ op: "browser", register: true })}
                >
                  <T style={{ color: c.blue }}>{t("Create an account", "ساخت حساب")}</T>
                </Tap>
              )}
              {!methods.browser && !methods.password && (
                <T>{t("No supported login method", "روش ورود این سرور پشتیبانی نمی‌شود.")}</T>
              )}
            </>
          )}
          {busy && <ActivityIndicator style={{ marginTop: 12 }} color={c.blue} />}
        </View>
      </ScrollView>
    </View>
  );
}
function DialogRow({ item, onPress, onLongPress }) {
  useEffect(() => {
    if (!item.ts && !item.invited) send({ op: "preview", room: item.id });
  }, [item.id, item.ts, item.invited]);
  const { c, t, align, row, fa } = useUI();
  return (
    <Tap
      onPress={onPress}
      onLongPress={onLongPress}
      style={[row, { height: 70, paddingHorizontal: 11, gap: 13 }]}
    >
      <Avatar item={item} />
      <View
        style={[
          s.fill,
          {
            justifyContent: "center",
            height: "100%",
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderColor: c.line,
            gap: 4,
          },
        ]}
      >
        <View style={[row, { gap: 5 }]}>
          {item.favorite && <Icon name="star" size={15} color={c.blue} />}
          {item.encrypted && <Icon name="lock_keyhole" color={c.muted} size={14} />}
          <T style={[s.fill, align, { fontWeight: "bold", fontSize: 17 }]} numberOfLines={1}>
            {item.name}
          </T>
          <T style={{ color: c.muted, fontSize: 12 }}>{clock(item.ts, fa)}</T>
        </View>
        <View style={row}>
          <T
            numberOfLines={1}
            style={[align, s.fill, { color: item.invited ? c.blue : c.muted, fontSize: 15 }]}
          >
            {item.invited
              ? t("Invitation", "دعوت به گفت‌وگو")
              : item.locked
                ? t("Encrypted message", "پیام رمزگذاری‌شده")
                : item.preview || item.topic || item.alias}
          </T>
          {item.marked && !item.unread && (
            <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c.blue }} />
          )}
          {item.unread > 0 && (
            <View style={[s.center, s.badge, { backgroundColor: c.blue }]}>
              <T style={{ fontSize: 13, color: "white" }}>
                {item.unread.toLocaleString(fa ? "fa-IR" : "en")}
              </T>
            </View>
          )}
        </View>
      </View>
    </Tap>
  );
}
function Day({ ts }) {
  const { fa, t } = useUI();
  return (
    <View style={s.day}>
      <T style={{ color: "#fff", fontSize: 13 }}>
        {new Date(ts).toDateString() === new Date().toDateString()
          ? t("Today", "امروز")
          : new Date(ts).toLocaleDateString(fa ? "fa-IR" : "en-US", {
              day: "numeric",
              month: "long",
            })}
      </T>
    </View>
  );
}
const Bubble = memo(function Bubble({
  roomId,
  playing,
  recording,
  item,
  own,
  above,
  below,
  direct,
  quoted,
  menu,
  reply,
  react,
  media,
}) {
  const { c, t, fa } = useUI();
  const x = useRef(new Animated.Value(0)).current;
  const reset = () =>
    Animated.spring(x, {
      toValue: 0,
      useNativeDriver: true,
      overshootClamping: true,
      speed: 26,
    }).start();
  const gesture = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx < -12 && Math.abs(g.dx) > 1.7 * Math.abs(g.dy),
    onPanResponderMove: (_, g) => x.setValue(Math.max(-78, Math.min(0, g.dx * 0.8))),
    onPanResponderRelease: (_, g) => {
      reset();
      if (g.dx < -60 && !item.status) reply(item);
    },
    onPanResponderTerminate: reset,
  });
  const start = !group(item, above),
    end = !group(item, below);
  const fill = own ? c.own : c.bg;
  const stamp = own ? c.tick : c.muted;
  return (
    <View collapsable={false}>
      {(!above || new Date(above.ts).toDateString() !== new Date(item.ts).toDateString()) && (
        <Day ts={item.ts} />
      )}
      <Animated.View
        {...gesture.panHandlers}
        style={[
          s.row,
          {
            alignItems: "flex-end",
            justifyContent: own ? "flex-end" : "flex-start",
            gap: 6,
            marginTop: start ? 5 : 1,
            transform: [{ translateX: x }],
          },
        ]}
      >
        {!own && !direct && (
          <View style={{ width: 34 }}>{end && <Avatar item={item} size={34} />}</View>
        )}
        <Tap
          style={[
            s.bubble,
            { backgroundColor: fill },
            own
              ? { borderTopRightRadius: start ? 16 : 6, borderBottomRightRadius: end ? 3 : 6 }
              : { borderTopLeftRadius: start ? 16 : 6, borderBottomLeftRadius: end ? 3 : 6 },
          ]}
          onLongPress={() => menu(item)}
          delayLongPress={360}
          onPress={() =>
            item.audio
              ? !recording &&
                send({ op: playing ? "audioStop" : "play", room: roomId, event: item.id })
              : item.media || item.encrypted
                ? media(item)
                : Keyboard.dismiss()
          }
        >
          {!own && !direct && start && (
            <T style={{ color: c.blue, fontSize: 14, fontWeight: "600" }} numberOfLines={1}>
              {item.name}
            </T>
          )}
          {!!item.reply && (
            <View style={[s.quote, { borderColor: c.blue }]}>
              <T numberOfLines={1} style={{ fontSize: 13, color: c.blue }}>
                {quoted?.name || t("Reply", "پاسخ")}
              </T>
              <T style={{ fontSize: 14 }} numberOfLines={2}>
                {quoted?.text || "…"}
              </T>
            </View>
          )}
          {item.image && (
            <View
              style={{
                width: 185,
                maxWidth: "100%",
                height: 146,
                backgroundColor: c.field,
                borderRadius: 9,
              }}
            >
              <Thumb source={item.id} style={StyleSheet.absoluteFill} />
            </View>
          )}
          <View
            style={[
              s.row,
              {
                alignItems: "flex-end",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                columnGap: 8,
              },
            ]}
          >
            <T
              style={{
                lineHeight: 23,
                flexGrow: 1,
                fontSize: 16,
                textAlign: /^[\u0600-\u06ff]/.test(item.text) ? "right" : "left",
              }}
            >
              {item.audio ? (
                <>
                  <Icon name={playing ? "pause" : "play"} size={18} color={c.blue} />{" "}
                  {t("Voice", "پیام صوتی")} · {duration(item.duration)}
                </>
              ) : item.encrypted ? (
                t("Recover keys", "بازیابی کلیدها")
              ) : item.media ? (
                "↓ " + item.text
              ) : (
                item.text
              )}
            </T>
            <View style={[s.row, { gap: 3, paddingBottom: 1 }]}>
              <T style={{ fontSize: 11, color: stamp }}>{clock(item.ts, fa)}</T>
              {own && (
                <Icon
                  size={16}
                  color={item.status === "not_sent" ? "#dc5252" : stamp}
                  name={
                    item.status === "not_sent"
                      ? "circle_alert"
                      : item.status
                        ? "clock_3"
                        : item.read
                          ? "check_check"
                          : "check"
                  }
                />
              )}
            </View>
          </View>
          {item.answers?.map((a) => (
            <Tap
              key={a.id}
              disabled={item.ended || !!item.status}
              style={{
                borderTopWidth: 0.5,
                borderColor: c.line,
                minHeight: 44,
                justifyContent: "center",
              }}
              onPress={() =>
                ask("vote", { room: roomId, target: item.id, answer: a.id }).catch(() =>
                  Alert.alert(t("Vote failed", "رأی ثبت نشد")),
                )
              }
            >
              <T style={{ color: c.blue }}>
                {a.mine ? "✓ " : ""}
                {a.text}
                {item.disclosed || item.ended
                  ? " · " + a.votes.toLocaleString(fa ? "fa-IR" : "en")
                  : ""}
              </T>
            </Tap>
          ))}
          {item.reactions?.length > 0 && (
            <View style={[s.row, { flexWrap: "wrap", gap: 4, marginTop: 4 }]}>
              {item.reactions.map((r) => (
                <Tap
                  key={r.key}
                  style={[s.badge, { backgroundColor: r.mine ? c.blue : "#7eaaff44" }]}
                  onPress={() => react(item, r.key)}
                >
                  <T style={{ fontSize: 14, color: r.mine ? "white" : c.ink }}>
                    {r.key} {r.count.toLocaleString(fa ? "fa-IR" : "en")}
                  </T>
                </Tap>
              ))}
            </View>
          )}
        </Tap>
      </Animated.View>
    </View>
  );
});
const empty = { spaces: [], rooms: [], messages: [] };
function duration(seconds = 0) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function Recording({ cancel, submit }) {
  const { row, c, t } = useUI();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const now = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - now) / 1000)), 500);
    return () => clearInterval(timer);
  }, []);
  return (
    <View style={row}>
      <Tool name="trash_2" color="#e45148" label={t("Discard", "حذف ضبط")} action={cancel} />
      <Icon name="mic" size={19} color="#e45148" />
      <T style={[s.fill, { textAlign: "center" }]}>
        {t("Recording", "در حال ضبط")} · {duration(seconds)}
      </T>
      {seconds > 0 ? (
        <Tool
          name="send_horizontal"
          label={t("Send voice message", "ارسال پیام صوتی")}
          action={submit}
          color={c.blue}
        />
      ) : (
        <View style={s.tool} />
      )}
    </View>
  );
}
function App({ language, darkTheme, protectedStart }) {
  const [locked, setLocked] = useState(protectedStart),
    [prefs, setPrefs] = useState({}),
    [audio, setAudio] = useState({}),
    [verification, setVerification] = useState(null);
  const noticed = useRef(null);
  const recording = audio.state === "recording";
  const preferred = useColorScheme();
  const [fa, setFa] = useState(language === "fa"),
    [dark, setDark] = useState(darkTheme ?? preferred === "dark");
  useEffect(() => {
    bridge.theme(dark, false);
  }, [dark]);
  const c = dark ? night : light,
    t = (en, ir) => (fa ? ir : en),
    align = { textAlign: fa ? "right" : "left" },
    row = [s.row, { flexDirection: fa ? "row-reverse" : "row" }];
  const ui = React.useMemo(() => ({ c, fa, t, row, align }), [c, fa]);
  const [data, setData] = useState(empty);
  const [page, setPage] = useState(null),
    [route, navigate] = useState(start),
    [refresh, setRefresh] = useState(0),
    [destination, setDestination] = useState(null);
  const dialog = (kind, item, context) => {
    Keyboard.dismiss();
    setPage({ kind, item, context });
    setSheet(kind === "new" ? "new" : "hub");
  };
  const bump = () => setRefresh((n) => n + 1);
  const joined = ({ id, space, encrypted }) => {
    close();
    setSearch(false);
    setQuery("");
    setDestination({ id, space, encrypted });
  };
  useEffect(() => {
    if (!destination) return;
    const space = destinationFor(destination, data);
    if (!space) return;
    if (space.space) {
      if (active.current) open(null);
      navigate({ tab: "spaces", path: [space] });
    } else open(space.id);
    setDestination(null);
  }, [destination, data]);
  useEffect(() => {
    if (!destination) return;
    const timer = setTimeout(() => {
      setDestination(null);
      Alert.alert(t("Waiting for sync", "منتظر همگام‌سازی با سرور"));
    }, 15000);
    return () => clearTimeout(timer);
  }, [destination]);
  useEffect(() => {
    const index = route.path.findIndex((r) => !data.spaces.some((v) => v.id === r.id));
    if (index >= 0) navigate({ ...route, path: route.path.slice(0, index) });
  }, [route, data.spaces]);
  const [methods, setMethods] = useState(),
    [busy, setBusy] = useState(true);
  const [sheet, setSheet] = useState(null),
    [value, setValue] = useState(""),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState("");
  const [text, setText] = useState(""),
    [reply, setReply] = useState(),
    [edit, setEdit] = useState(),
    [emoji, setEmoji] = useState(false),
    [submitting, setSubmitting] = useState(false);
  const active = useRef(),
    pending = useRef(),
    drafts = useRef(new Map()),
    input = useRef(),
    list = useRef(),
    loading = useRef(false);
  const [id, setId] = useState(null),
    room = data.rooms.find((r) => r.id === id);
  const messages = room && data.active === id ? data.messages : [];
  const byId = React.useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const switchLang = () => {
    bridge.language(fa ? "en" : "fa");
    setFa(!fa);
  };
  const close = () => {
    setValue("");
    setSheet(null);
  };
  const invoke = (q) => {
    setBusy(true);
    send(q);
  };
  const permit = async (...permissions) => {
    try {
      const results = await PermissionsAndroid.requestMultiple(permissions);
      if (permissions.every((p) => results[p] === PermissionsAndroid.RESULTS.GRANTED)) return true;
    } catch {}
    Alert.alert(
      t("Permission needed", "دسترسی لازم است"),
      t(
        "Allow access in Android settings to use this feature.",
        "برای استفاده از این قابلیت، دسترسی را در تنظیمات اندروید فعال کنید.",
      ),
    );
    return false;
  };
  const mic = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  const record = async () => {
    Keyboard.dismiss();
    setEmoji(false);
    if ((await permit(mic)) && active.current === id) send({ op: "voiceStart", room: id });
  };
  const call = async (video) => {
    const joining = !!room.calling;
    if (!(await permit(mic, ...(video ? [PermissionsAndroid.PERMISSIONS.CAMERA] : [])))) return;
    if (active.current === id) send({ op: "call", room: id, video, joining });
  };
  const alerts = async () => {
    if (
      !prefs.alerts &&
      Platform.Version >= 33 &&
      !(await permit(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS))
    )
      return;
    send({ op: "alerts", enabled: !prefs.alerts });
  };
  const verify = (action) => send({ op: "verify", action, proof: verification?.proof });
  const open = (next) => {
    Keyboard.dismiss();
    close();
    setEmoji(false);
    if (active.current && !edit) drafts.current.set(active.current, text);
    setText(drafts.current.get(next) || "");
    setReply(null);
    setEdit(null);
    loading.current = false;
    active.current = next;
    setId(next);
    send({ op: "open", room: next });
  };
  const cancelEdit = () => {
    setEdit(null);
    setReply(null);
    if (edit) setText(drafts.current.get(id) || "");
  };
  const back = () => {
    if (
      sheet === "verification" &&
      ["waiting", "incoming", "confirming", "compare"].includes(verification?.step)
    )
      verify("cancel");
    else if (sheet) close();
    else if (recording) send({ op: "audioStop" });
    else if (emoji) setEmoji(false);
    else if (edit || reply) cancelEdit();
    else if (id) open(null);
    else if (search) {
      setSearch(false);
      setQuery("");
    } else if (route.path.length) navigate({ ...route, path: route.path.slice(0, -1) });
    else if (route.tab !== "chats") navigate(start);
    else if (methods) setMethods(null);
    else return false;
    return true;
  };
  useEffect(() => {
    const b = BackHandler.addEventListener("hardwareBackPress", back);
    return () => b.remove();
  });
  const handler = useRef();
  handler.current = (state) => {
    switch (state.type) {
      case "audio":
        setAudio(state);
        if (state.state === "failed")
          Alert.alert(t("Could not play or record audio", "ضبط یا پخش صدا انجام نشد"));
        if (state.state === "limit")
          Alert.alert(
            t(
              "Recording discarded at the 10 minute limit",
              "زمان ضبط از ۱۰ دقیقه گذشت و فایل حذف شد",
            ),
          );
        break;
      case "settings":
        setPrefs(state);
        break;
      case "verification":
        setVerification(state);
        setSheet("verification");
        if (state.step === "done") send({ op: "settings" });
        break;
      case "notice":
        noticed.current = state.room;
        if (data.rooms.some((r) => r.id === state.room)) {
          noticed.current = null;
          open(state.room);
        }
        break;
      case "ring":
        if (!locked)
          Alert.alert(
            t("Incoming call", "تماس ورودی"),
            data.rooms.find((r) => r.id === state.room)?.name || "",
            [
              { text: t("Dismiss", "بستن") },
              { text: t("View call", "نمایش تماس"), onPress: () => open(state.room) },
            ],
          );
        break;
      case "data":
        if (!data.user) {
          send({ op: "settings" });
          send({ op: "notification" });
        }
        if (noticed.current && state.rooms.some((r) => r.id === noticed.current)) {
          open(noticed.current);
          noticed.current = null;
        }
        setBusy(false);
        setData(state);
        if (active.current && !state.rooms.some((r) => r.id === active.current)) {
          drafts.current.delete(active.current);
          active.current = null;
          setId(null);
          setReply(null);
          setEdit(null);
          setText("");
          close();
        }
        break;
      case "methods":
        setMethods(state);
        setBusy(false);
        break;
      case "auth":
        setBusy(false);
        setMethods(null);
        setPrefs({});
        setVerification(null);
        setAudio({});
        noticed.current = null;
        setData(empty);
        navigate(start);
        setDestination(null);
        setPage(null);
        setId(null);
        close();
        setReply(null);
        setEdit(null);
        setSearch(false);
        setQuery("");
        setText("");
        cache.clear();
        drafts.current.clear();
        pending.current = null;
        setSubmitting(false);
        active.current = null;
        break;
      case "waiting":
        setBusy(false);
        break;
      case "joined":
        setBusy(false);
        joined({ id: state.room, space: state.space });
        break;
      case "older":
        loading.current = false;
        break;
      case "uploaded":
        setReply(null);
        break;
      case "recovered":
      case "saved":
        close();
        setBusy(false);
        Alert.alert(
          state.type === "saved"
            ? t("Saved", "ذخیره شد")
            : t("Keys recovered", "کلیدها بازیابی شدند"),
        );
        break;
      case "thumb":
        if (cache.size > 98) cache.delete(cache.keys().next().value);
        cache.set(state.key, state.uri);
        DeviceEventEmitter.emit("nxThumb", state.key);
        break;
      case "ack": {
        const job = pending.current;
        if (!job || job.id !== state.id) break;
        pending.current = null;
        setSubmitting(false);
        if (!state.ok) {
          Alert.alert(t("Could not send", "پیام ارسال نشد"));
          break;
        }
        if (drafts.current.get(job.room) === job.text) drafts.current.delete(job.room);
        if (active.current === job.room) {
          setText((prev) =>
            prev === job.text ? (job.edit ? drafts.current.get(job.room) || "" : "") : prev,
          );
          setEdit(null);
          setReply((prev) => (prev?.id === job.reply ? null : prev));
        }
        break;
      }
      case "error": {
        setBusy(false);
        loading.current = false;
        const error = {
          discover: t(
            "Check your server address or connection.",
            "نشانی سرور و اتصال اینترنت را بررسی کنید.",
          ),
          password: t("Check your username and password.", "نام کاربری و گذرواژه را بررسی کنید."),
          upload: t(
            "Check the file and its size (16 MB maximum).",
            "فایل باید سالم و حداکثر ۱۶ مگابایت باشد.",
          ),
          call: t(
            "Call unavailable. Check MatrixRTC support and permissions. Calls require ARM or x86_64.",
            "تماس در دسترس نیست. پشتیبانی سرور از MatrixRTC و مجوزهای گوشی را بررسی کنید. تماس به ARM یا x86_64 نیاز دارد.",
          ),
          voiceStart: t("Microphone unavailable", "میکروفون در دسترس نیست"),
          voiceSend: t("Voice message not sent", "پیام صوتی ارسال نشد"),
          alerts: t(
            "Could not start notifications. Check Android settings.",
            "اعلان‌ها فعال نشدند. تنظیمات اندروید را بررسی کنید.",
          ),
          verify: t(
            "Could not verify. Check the other device and try again.",
            "تأیید انجام نشد. دستگاه دیگر را بررسی کنید و دوباره تلاش کنید.",
          ),
          recover: t("Check your recovery key.", "کلید بازیابی را بررسی کنید."),
          sync: t(
            "Could not restore your session. Restart to retry.",
            "بازیابی نشست انجام نشد. برنامه را دوباره باز کنید.",
          ),
        };
        Alert.alert(
          t("Nexora", "نکسورا"),
          error[state.op] ||
            t(
              "Could not complete this action. Check the connection and room permissions.",
              "درخواست انجام نشد. اتصال و دسترسی‌های گفت‌وگو را بررسی کنید.",
            ),
        );
        break;
      }
    }
  };
  useEffect(() => {
    const subs = [
      DeviceEventEmitter.addListener("nxLocked", () => setLocked(true)),
      DeviceEventEmitter.addListener("nxUnlocked", () => {
        setLocked(false);
        send({ op: "sync" });
        send({ op: "settings" });
        send({ op: "notification" });
      }),
      DeviceEventEmitter.addListener("matrixState", (raw) => handler.current(JSON.parse(raw))),
      DeviceEventEmitter.addListener("matrixCallback", (url) => send({ op: "callback", url })),
      DeviceEventEmitter.addListener("matrixUpload", (uri) =>
        send({ op: "upload", room: active.current, uri }),
      ),
      DeviceEventEmitter.addListener("matrixSave", (uri) =>
        send({ op: "save", room: active.current, uri }),
      ),
    ];
    if (!protectedStart) send({ op: "sync" });
    else
      bridge.locked().then((value) => {
        if (!value) {
          setLocked(false);
          send({ op: "sync" });
        }
      });
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  const bottom = useRef(true);
  const latest = messages.find((m) => !m.status)?.id;
  const mark = () => {
    if (latest && id && bottom.current && AppState.currentState === "active")
      send({ op: "read", event: latest, room: id });
  };
  useEffect(() => {
    bottom.current = true;
  }, [id]);
  useEffect(() => {
    mark();
    const sub = AppState.addEventListener("change", mark);
    return () => sub.remove();
  }, [latest, id]);
  const react = useCallback((item, key) => {
    close();
    send({ op: "react", room: active.current, event: item.id, key });
  }, []);
  const replyTo = useCallback((m) => {
    close();
    setEdit(null);
    setReply(m);
    setEmoji(false);
    setTimeout(() => input.current?.focus(), 120);
  }, []);
  const media = useCallback(
    (m) =>
      m.encrypted
        ? setSheet("recover")
        : send({ op: "download", room: active.current, event: m.id, name: m.text || "file" }),
    [],
  );
  const submit = () => {
    if (!text.trim() || pending.current || id !== data.active) return;
    const job = {
      op: "send",
      room: id,
      id: String(Date.now()),
      text,
      reply: reply?.id,
      edit: edit?.id,
    };
    pending.current = job;
    setSubmitting(true);
    send(job);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const { height } = useWindowDimensions();
  const drawer = sheet === "menu";
  const loadEarlier = () => {
    if (!loading.current && id && !data.historyDone && messages.length) {
      loading.current = true;
      send({ op: "older", room: id });
    }
  };
  const header = [row, { height: 56, backgroundColor: c.bar, paddingHorizontal: 4 }];
  const langLabel = fa ? "English" : "فارسی";
  const option = (icon, label, fn, danger = false) => (
    <Tap style={[row, { gap: 20, minHeight: 50, paddingHorizontal: 20 }]} onPress={fn}>
      <Icon name={icon} color={danger ? "#e45148" : c.muted} />
      <T style={[align, s.fill, danger && { color: "#e45148" }]}>{label}</T>
    </Tap>
  );
  const confirm = (op, label, extra = {}) =>
    Alert.alert(label, "", [
      { text: t("Cancel", "انصراف") },
      {
        text: t("Confirm", "تأیید"),
        style: "destructive",
        onPress: () => {
          close();
          send({ op, room: id, ...extra });
        },
      },
    ]);
  const more = typeof sheet === "object" && sheet;
  const icons = [
    "👍",
    "❤️",
    "🔥",
    "🥰",
    "👏",
    "😁",
    "😂",
    "🤔",
    "😢",
    "🎉",
    "👌",
    "🙏",
    "🤩",
    "😎",
    "😍",
    "😮",
    "🤝",
    "🥳",
    "🙌",
    "💯",
    "🌹",
    "💙",
    "😅",
    "😊",
  ];
  const emojis = (count, fn) => (
    <View style={[s.row, { flexWrap: "wrap", justifyContent: "space-evenly", paddingVertical: 7 }]}>
      {icons.slice(0, count).map((i) => (
        <Tap key={i} onPress={() => fn(i)} style={[s.center, { width: "16.66%", minHeight: 46 }]}>
          <Text style={{ fontSize: 26 }}>{i}</Text>
        </Tap>
      ))}
    </View>
  );
  if (locked) return <View style={[s.fill, { backgroundColor: "#182738" }]} />;
  return (
    <C.Provider value={ui}>
      <View style={[s.fill, { backgroundColor: c.bg, direction: "ltr" }]}>
        <StatusBar barStyle="light-content" />
        {!data.user ? (
          <Welcome {...{ methods, busy, invoke, back, switchLang }} />
        ) : !room ? (
          <Hub
            {...{
              data,
              route,
              navigate,
              open,
              dialog,
              header,
              search,
              setSearch,
              query,
              setQuery,
              back,
              refresh,
            }}
            menu={() => setSheet("menu")}
          />
        ) : (
          <View style={[s.fill, { backgroundColor: c.wall }]}>
            <Image
              source={{ uri: "nx_pattern" }}
              resizeMode="cover"
              style={[
                StyleSheet.absoluteFill,
                {
                  width: "100%",
                  height: "100%",
                  opacity: dark ? 0.16 : 0.13,
                  tintColor: c.pattern,
                },
              ]}
            />
            <View style={header}>
              <Tool
                name="arrow_left"
                flip={fa}
                label={t("Back", "بازگشت")}
                action={() => open(null)}
              />
              <Tap style={[row, s.fill, { gap: 10 }]} onPress={() => dialog("manage", room)}>
                <Avatar item={room} size={42} />
                <View style={s.fill}>
                  <T
                    style={[s.white, align, { fontSize: 17, fontWeight: "600" }]}
                    numberOfLines={1}
                  >
                    {room.name}
                  </T>
                  <T style={[align, { color: "#e1effb", fontSize: 13 }]} numberOfLines={1}>
                    {room.calling
                      ? t("Call in progress", "تماس در جریان است")
                      : room.direct
                        ? room.encrypted
                          ? t("Encrypted", "رمزگذاری‌شده")
                          : t("Direct chat", "گفت‌وگوی دونفره")
                        : !room.members
                          ? t("Group chat", "گفت‌وگوی گروهی")
                          : room.members.toLocaleString(fa ? "fa-IR" : "en") +
                            " " +
                            t("members", "عضو")}
                  </T>
                </View>
              </Tap>
              {data.writable && !recording && (
                <>
                  <Tool
                    name="phone"
                    color={room.calling ? "#baffb8" : "white"}
                    label={
                      room.calling ? t("Join audio", "پیوستن با صدا") : t("Voice call", "تماس صوتی")
                    }
                    action={() => call(false)}
                  />
                  <Tool
                    name="video"
                    color={room.calling ? "#baffb8" : "white"}
                    label={
                      room.calling
                        ? t("Join video", "پیوستن با تصویر")
                        : t("Video call", "تماس تصویری")
                    }
                    action={() => call(true)}
                  />
                </>
              )}
              <Tool
                name="ellipsis_vertical"
                label={t("Options", "گزینه‌ها")}
                action={() => dialog("manage", room)}
              />
            </View>
            <FlatList
              key={id}
              inverted
              ref={list}
              data={messages}
              keyExtractor={(m) => m.id}
              initialNumToRender={15}
              windowSize={7}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 6 }}
              onScroll={(e) => {
                const prev = bottom.current;
                const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
                bottom.current = contentOffset.y < 28;
                if (
                  contentOffset.y > 32 &&
                  contentOffset.y + layoutMeasurement.height > contentSize.height - 48
                )
                  loadEarlier();
                if (!prev && bottom.current) mark();
              }}
              scrollEventThrottle={120}
              onEndReachedThreshold={0.15}
              maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
              onEndReached={loadEarlier}
              renderItem={({ item, index }) => (
                <Bubble
                  roomId={id}
                  playing={audio.id === item.id}
                  recording={recording}
                  item={item}
                  own={item.sender === data.user}
                  direct={room.direct}
                  above={messages[index + 1]}
                  below={messages[index - 1]}
                  quoted={byId.get(item.reply)}
                  menu={setSheet}
                  reply={replyTo}
                  react={react}
                  media={media}
                />
              )}
            />
            {room.invited ? (
              <Action
                onPress={() => send({ op: "accept", room: id })}
                label={t("Join", "پیوستن")}
              />
            ) : data.active !== id ? (
              <ActivityIndicator style={{ height: 54 }} />
            ) : (
              <View style={{ backgroundColor: c.bg }}>
                {(reply || edit) && (
                  <View style={[row, { paddingHorizontal: 10, minHeight: 51, gap: 10 }]}>
                    <Icon name={edit ? "pencil" : "reply"} color={c.blue} />
                    <View style={s.fill}>
                      <T style={[align, { fontSize: 14, color: c.blue }]} numberOfLines={1}>
                        {edit ? t("Edit message", "ویرایش پیام") : reply.name}
                      </T>
                      <T style={[align, { fontSize: 14 }]} numberOfLines={1}>
                        {(edit || reply).text}
                      </T>
                    </View>
                    <Tool
                      name="x"
                      color={c.muted}
                      label={t("Cancel", "انصراف")}
                      action={cancelEdit}
                    />
                  </View>
                )}
                {recording ? (
                  <Recording
                    cancel={() => send({ op: "audioStop" })}
                    submit={() => send({ op: "voiceSend", room: id, reply: reply?.id })}
                  />
                ) : (
                  <View style={[s.row, { alignItems: "flex-end" }]}>
                    <Tool
                      name="smile"
                      color={c.muted}
                      label={t("Emoji", "شکلک")}
                      action={() => {
                        Keyboard.dismiss();
                        setEmoji(!emoji);
                      }}
                    />
                    <Entry
                      multiline
                      ref={input}
                      onFocus={() => setEmoji(false)}
                      value={text}
                      onChangeText={setText}
                      placeholder={t("Message", "پیام")}
                      style={[
                        s.fill,
                        {
                          maxHeight: Math.min(135, height * 0.24),
                          fontSize: 18,
                          paddingVertical: 10,
                        },
                      ]}
                    />
                    {submitting ? (
                      <ActivityIndicator style={s.tool} />
                    ) : text.trim() ? (
                      <Tool
                        name={edit ? "check" : "send_horizontal"}
                        label={t("Send", "ارسال")}
                        color={c.blue}
                        action={submit}
                      />
                    ) : (
                      <>
                        {!edit && (
                          <Tool
                            name="mic"
                            color={c.blue}
                            label={t("Record voice message", "ضبط پیام صوتی")}
                            action={record}
                          />
                        )}
                        <Tool
                          name="paperclip"
                          color={c.muted}
                          label={t("File", "فایل")}
                          action={() => send({ op: "attach", room: id, reply: reply?.id })}
                        />
                      </>
                    )}
                  </View>
                )}
                {emoji && (
                  <ScrollView style={{ maxHeight: height * 0.33 }}>
                    {emojis(24, (i) => setText((v) => v + i))}
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        )}
        <Modal transparent visible={!!sheet} animationType="fade" onRequestClose={back}>
          <View
            style={{
              flex: 1,
              backgroundColor: "#0006",
              justifyContent: "flex-end",
              alignItems: drawer ? (fa ? "flex-end" : "flex-start") : "stretch",
            }}
          >
            <Pressable
              accessibilityLabel={t("Close", "بستن")}
              style={StyleSheet.absoluteFill}
              onPress={back}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{
                flexGrow: 0,
                backgroundColor: c.bg,
                maxHeight: drawer ? "100%" : "90%",
                height: drawer ? "100%" : undefined,
                width: drawer ? "83%" : "100%",
                maxWidth: drawer ? 380 : undefined,
                borderTopLeftRadius: drawer ? 0 : 21,
                borderTopRightRadius: drawer ? 0 : 21,
              }}
              contentContainerStyle={{ paddingBottom: 14 }}
            >
              <View
                style={{
                  alignSelf: "center",
                  display: drawer ? "none" : "flex",
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  marginVertical: 9,
                  backgroundColor: c.line,
                }}
              />
              {sheet === "verification" && verification && (
                <View style={{ paddingHorizontal: 20, gap: 12 }}>
                  <T style={[s.title, { textAlign: "center" }]}>
                    {t("Device verification", "تأیید دستگاه")}
                  </T>
                  <T selectable style={{ textAlign: "center", color: c.muted }}>
                    {verification.label} {verification.device || prefs.device}
                  </T>
                  <T style={{ textAlign: "center" }}>
                    {
                      {
                        intro: prefs.verified
                          ? t("This session is verified", "این نشست تأیید شده است")
                          : t(
                              "Open another signed-in device you trust.",
                              "دستگاه دیگری را که قبلاً با همین حساب وارد شده‌اید باز کنید.",
                            ),
                        incoming: t(
                          "Only accept if you initiated this on your other device.",
                          "فقط اگر خودتان از دستگاه دیگر درخواست داده‌اید، آن را بپذیرید.",
                        ),
                        waiting: t("Continue on the other device…", "در دستگاه دیگر ادامه بدهید…"),
                        compare: t(
                          "Check every symbol or number in order on both devices.",
                          "همهٔ شکلک‌ها یا عددها را به‌ترتیب در هر دو دستگاه مقایسه کنید.",
                        ),
                        confirming: t("Waiting for confirmation…", "منتظر تأیید دستگاه دیگر…"),
                        failed: t("Verification failed", "تأیید انجام نشد"),
                        cancelled: t("Verification cancelled", "تأیید لغو شد"),
                        done: t("Device verified", "دستگاه تأیید شد"),
                      }[verification.step]
                    }
                  </T>
                  {verification.step === "compare" && (
                    <>
                      <View
                        style={{
                          flexDirection: "row",
                          direction: "ltr",
                          justifyContent: "space-evenly",
                        }}
                      >
                        {verification.values.map((v, i) => (
                          <Text key={i} style={{ color: c.ink, fontSize: 23 }}>
                            {v}
                          </Text>
                        ))}
                      </View>
                      <Action label={t("They match", "یکسان‌اند")} onPress={() => verify("yes")} />
                      <Action
                        label={t("They don't match", "متفاوت‌اند")}
                        onPress={() => verify("no")}
                      />
                    </>
                  )}
                  {verification.step === "intro" && !prefs.verified && (
                    <Action
                      label={t("Request verification", "درخواست تأیید")}
                      onPress={() => verify("request")}
                    />
                  )}
                  {verification.step === "incoming" && (
                    <Action label={t("Accept", "پذیرفتن")} onPress={() => verify("accept")} />
                  )}
                  <Action
                    label={
                      ["waiting", "incoming", "compare", "confirming"].includes(verification.step)
                        ? t("Cancel", "لغو")
                        : t("Close", "بستن")
                    }
                    onPress={back}
                  />
                </View>
              )}
              {sheet === "menu" && (
                <>
                  <View
                    style={{
                      backgroundColor: c.bar,
                      padding: 18,
                      alignItems: fa ? "flex-end" : "flex-start",
                      gap: 7,
                      marginBottom: 6,
                    }}
                  >
                    <Avatar item={{ name: data.user?.slice(1) }} size={64} />
                    <T style={[align, s.white, { fontWeight: "bold" }]}>
                      {data.user?.slice(1).split(":")[0]}
                    </T>
                    <T selectable style={[align, { fontSize: 14, color: "#e4eff9" }]}>
                      {data.user}
                    </T>
                  </View>
                  {option(
                    "lock",
                    prefs.locked
                      ? t("Disable PIN lock", "برداشتن رمز برنامه")
                      : t("Set app PIN", "رمز گذاشتن روی برنامه"),
                    () => {
                      close();
                      send({ op: "lock" });
                    },
                  )}
                  {option(
                    "bell",
                    prefs.alerts
                      ? t("Disable background alerts", "قطع اعلان‌های پس‌زمینه")
                      : t("Background notifications", "اعلان‌های پس‌زمینه"),
                    () =>
                      prefs.alerts
                        ? alerts()
                        : Alert.alert(
                            t("Background sync", "همگام‌سازی در پس‌زمینه"),
                            t(
                              "Keeps a notification visible while receiving messages. May use more battery.",
                              "برای دریافت پیام‌ها یک اعلان دائمی نمایش داده می‌شود. ممکن است مصرف باتری بیشتر شود.",
                            ),
                            [
                              { text: t("Cancel", "انصراف") },
                              { text: t("Enable", "فعال کردن"), onPress: alerts },
                            ],
                          ),
                  )}
                  {option(
                    "shield_check",
                    prefs.verified
                      ? t("Verified device", "دستگاه تأییدشده")
                      : t("Verify device", "تأیید دستگاه"),
                    () => {
                      setVerification({ step: "intro" });
                      setSheet("verification");
                    },
                  )}
                  {option("user_round", t("My profile", "پروفایل من"), () => dialog("account"))}
                  {option("ban", t("Ignored users", "افراد مسدودشده"), () => dialog("ignored"))}
                  {option("check_check", t("Mark all as read", "خواندن همه"), () =>
                    Alert.alert(t("Mark all as read?", "همه خوانده‌شده علامت بخورند؟"), "", [
                      { text: t("Cancel", "انصراف") },
                      {
                        text: t("Confirm", "تأیید"),
                        onPress: () => {
                          close();
                          ask("readAll").catch(() =>
                            Alert.alert(t("Action failed", "درخواست انجام نشد")),
                          );
                        },
                      },
                    ]),
                  )}
                  {option("pencil", t("New chat", "گفت‌وگوی جدید"), () => setSheet("new"))}
                  {option(
                    "key_round",
                    t("Recover encrypted history", "بازیابی پیام‌های رمزگذاری‌شده"),
                    () => setSheet("recover"),
                  )}
                  {option(
                    dark ? "sun" : "moon",
                    dark ? t("Light mode", "حالت روشن") : t("Dark mode", "حالت تاریک"),
                    () => {
                      bridge.theme(!dark, true);
                      setDark(!dark);
                    },
                  )}
                  {option("languages", langLabel, switchLang)}
                  {option(
                    "log_out",
                    t("Log out", "خروج از حساب"),
                    () =>
                      confirm(
                        "logout",
                        t("Have you saved your recovery key?", "کلید بازیابی‌تان را ذخیره کرده‌اید؟"),
                      ),
                    true,
                  )}
                </>
              )}
              {sheet === "hub" && page && (
                <Panel
                  key={page.kind + page.item?.id}
                  {...{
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
                  }}
                />
              )}
              {(sheet === "recover" || sheet === "new") && (
                <View style={{ paddingHorizontal: 20 }}>
                  <T style={s.title}>
                    {sheet === "new"
                      ? t("New chat", "گفت‌وگوی جدید")
                      : t("Recover history", "بازیابی پیام‌ها")}
                  </T>
                  <T style={[align, { color: c.muted }]}>
                    {sheet === "new"
                      ? t(
                          "Enter a Matrix user ID or room alias.",
                          "شناسهٔ کاربر یا نشانی اتاق را وارد کنید.",
                        )
                      : t(
                          "Enter your Matrix recovery key.",
                          "کلید بازیابی ماتریکس خود را وارد کنید.",
                        )}
                  </T>
                  <Entry
                    style={[s.line, { borderColor: c.blue, marginVertical: 14, textAlign: "left" }]}
                    autoFocus
                    autoCorrect={false}
                    secureTextEntry={sheet === "recover"}
                    value={value}
                    onChangeText={setValue}
                    placeholder={sheet === "new" ? "@name:matrix.org" : "•••• •••• ••••"}
                  />
                  <Action
                    disabled={
                      busy ||
                      !value.trim() ||
                      (sheet === "new" && !/^[@#!][^\s:]+:\S+$/.test(value.trim()))
                    }
                    onPress={() =>
                      invoke(
                        sheet === "new"
                          ? { op: "new", target: value.trim() }
                          : { op: "recover", key: value.trim() },
                      )
                    }
                    label={busy ? "…" : t("Continue", "ادامه")}
                  />
                </View>
              )}
              {more && (
                <>
                  {more.status === "not_sent" &&
                    option("refresh_cw", t("Retry", "ارسال دوباره"), () => {
                      close();
                      send({ op: "retry", room: id, event: more.id });
                    })}
                  {!more.status && emojis(6, (i) => react(more, i))}
                  <T
                    numberOfLines={2}
                    style={[align, { paddingHorizontal: 20, color: c.muted, fontSize: 14 }]}
                  >
                    {more.text}
                  </T>
                  {!more.status && option("reply", t("Reply", "پاسخ"), () => replyTo(more))}
                  {option("share_2", t("Share", "اشتراک‌گذاری"), () => {
                    close();
                    Share.share({ message: more.text });
                  })}
                  {more.sender !== data.user &&
                    option("user_round", t("Profile", "پروفایل"), () =>
                      dialog("person", { id: more.sender, name: more.name, avatar: more.avatar }),
                    )}
                  {!more.status &&
                    option(
                      "pin",
                      room?.pinIds?.includes(more.id)
                        ? t("Unpin", "برداشتن سنجاق")
                        : t("Pin", "سنجاق کردن"),
                      () => dialog("pin", { ...room, event: more.id }),
                    )}
                  {more.answers &&
                    !more.status &&
                    !more.ended &&
                    more.sender === data.user &&
                    option("circle_check", t("End poll", "پایان نظرسنجی"), () =>
                      Alert.alert(t("End poll?", "نظرسنجی پایان یابد؟"), "", [
                        { text: t("Cancel", "انصراف") },
                        {
                          text: t("Confirm", "تأیید"),
                          onPress: () => {
                            close();
                            ask("endPoll", {
                              room: id,
                              target: more.id,
                              text: t("Poll ended", "نظرسنجی به پایان رسید"),
                            }).catch(() => Alert.alert(t("Action failed", "درخواست انجام نشد")));
                          },
                        },
                      ]),
                    )}
                  {more.editable &&
                    !more.answers &&
                    !more.status &&
                    !more.media &&
                    option("pencil", t("Edit", "ویرایش"), () => {
                      drafts.current.set(id, text);
                      close();
                      setReply(null);
                      setEdit(more);
                      setText(more.text);
                      setTimeout(() => input.current?.focus(), 150);
                    })}
                  {more.sender === data.user &&
                    !more.status &&
                    option(
                      "trash_2",
                      t("Delete", "حذف"),
                      () =>
                        confirm("delete", t("Delete message?", "پیام حذف شود؟"), {
                          event: more.id,
                        }),
                      true,
                    )}
                </>
              )}
            </ScrollView>
          </View>
        </Modal>
      </View>
    </C.Provider>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1 },
  absolute: { position: "absolute", top: 0, left: 0 },
  row: { flexDirection: "row", alignItems: "center" },
  center: { alignItems: "center", justifyContent: "center" },
  tool: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  line: { borderBottomWidth: 1, fontSize: 17 },
  white: { color: "#fff", fontSize: 17 },
  title: { fontSize: 24, fontWeight: "600", textAlign: "center", marginTop: 16, marginBottom: 10 },
  badge: {
    borderRadius: 15,
    minWidth: 22,
    minHeight: 22,
    paddingHorizontal: 6,
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "81%",
    minWidth: 70,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingTop: 5,
    paddingBottom: 5,
    elevation: 1,
  },
  day: {
    alignSelf: "center",
    backgroundColor: "#243d557a",
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 18,
    marginVertical: 6,
  },
  quote: {
    borderLeftWidth: 3,
    paddingLeft: 7,
    paddingRight: 6,
    borderRadius: 4,
    marginVertical: 4,
    backgroundColor: "#5792c515",
  },
});
const { Hub, Panel } = makeDirectory({
  T,
  Tap,
  Icon,
  Tool,
  Avatar,
  Entry,
  Action,
  DialogRow,
  useUI,
  s,
});
AppRegistry.registerComponent("Nexora", () => App);
