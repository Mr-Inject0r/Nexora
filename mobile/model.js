function server(raw) {
  const input = raw.trim().toLowerCase().replace(/\/$/, "");
  const host = input.replace(/^https:\/\//, "");
  const m = host.match(/^([a-z0-9.-]+)(?::([0-9]{1,5}))?$/);
  if (
    !m ||
    m[1].length > 253 ||
    m[1].split(".").some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
  )
    return null;
  if (m[2] && (+m[2] < 1 || +m[2] > 65535)) return null;
  return input;
}
function group(a, b) {
  return (
    !!a &&
    !!b &&
    a.sender === b.sender &&
    Math.abs(a.ts - b.ts) < 300000 &&
    new Date(a.ts).toDateString() === new Date(b.ts).toDateString()
  );
}
module.exports = { server, group };
