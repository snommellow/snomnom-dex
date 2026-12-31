// The owner's page, at /review: which names everyone may see.
export const REVIEW_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Shared nicknames</title>
<style>
* { box-sizing: border-box; } body { margin: 0; background: #1a1630; color: #fff; font: 16px/1.35 "Trebuchet MS", Verdana, sans-serif; }
main { max-width: 860px; margin: 0 auto; padding: 24px 16px 60px; } h1 { margin: 0 0 18px; font-size: 28px; }
button, input { min-height: 44px; border: 3px solid #1a1630; border-radius: 8px; font: 700 16px/1 inherit; font-family: inherit; color: #1a1630; } button { padding: 0 16px; background: #fff; cursor: pointer; } button:hover { background: #ffeb9a; }
button:focus-visible, input:focus-visible { outline: 3px solid #ffd21f; outline-offset: 2px; } button[aria-pressed=true], .yes { background: #ffd21f; }
form { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; } label { display: grid; gap: 6px; flex: 1 1 240px; } input { padding: 0 12px; width: 100%; }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; } ul { display: grid; gap: 8px; margin: 0 0 16px; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; padding: 6px 10px; border-radius: 10px; background: #fff; color: #1a1630; } li img { width: 60px; height: 60px; object-fit: contain; }
li div { flex: 1; min-width: 0; overflow-wrap: anywhere; } li b { display: block; font-size: 20px; } li button { flex: none; } .bad { color: #b3142c; font-weight: 700; } [hidden] { display: none !important; }
@media (max-width: 520px) { li { flex-wrap: wrap; } li div { flex-basis: calc(100% - 80px); } li button { flex: 1; } }
</style></head><body><main><h1>Shared nicknames</h1>
<form id="door"><label>Your owner key<input id="key" type="password" autocomplete="current-password" required></label><button class="yes">Open</button></form>
<div id="room" hidden><nav id="tabs"></nav><ul id="list"></ul><button id="all" class="yes">Show all of these on the site</button></div><p id="says" role="status"></p></main>
<script>
var $ = function (id) { return document.getElementById(id); }, key = sessionStorage.getItem("key") || "", state = "waiting", shown = [];
var TABS = [["waiting", "Waiting"], ["yes", "On the site"], ["no", "Turned down"]];
function ask(path, body) { return fetch(path, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).then(function (r) {
  if (r.status === 401) throw Error("That key doesn't fit."); if (r.status === 429) throw Error("Too fast. Wait a minute and try again."); if (!r.ok) throw Error("That didn't work. Try again."); return r.json(); }); }
function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
function decide(ids, to) { ask("/review/decide", { ids: ids, state: to }).then(load).catch(trouble); }
function trouble(e) { $("says").textContent = e.message; if (/key/.test(e.message)) { sessionStorage.removeItem("key"); $("door").hidden = false; $("room").hidden = true; } }
function load() { return ask("/review/list?state=" + state).then(function (d) {
  sessionStorage.setItem("key", key); $("door").hidden = true; $("room").hidden = false; shown = d.names;
  $("tabs").replaceChildren.apply($("tabs"), TABS.map(function (t) { var b = el("button", t[1] + " (" + (d.counts[t[0]] || 0) + ")"); b.setAttribute("aria-pressed", t[0] === state); b.onclick = function () { state = t[0]; load().catch(trouble); }; return b; }));
  $("list").replaceChildren.apply($("list"), shown.map(function (n) { var li = el("li"), img = el("img"), div = el("div");
    img.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/" + n.pokemon + ".png"; img.alt = "No. " + n.pokemon; li.append(img, div);
    div.append(el("b", n.name), el("span", "Given by " + n.givers)); if (n.reports) div.append(el("span", ", reported by " + n.reports, "bad"));
    if (state !== "yes") { var y = el("button", "Show", "yes"); y.setAttribute("aria-label", "Show " + n.name); y.onclick = function () { decide([n.id], "yes"); }; li.append(y); }
    if (state !== "no") { var x = el("button", "Turn down"); x.setAttribute("aria-label", "Turn down " + n.name); x.onclick = function () { decide([n.id], "no"); }; li.append(x); } return li; }));
  $("all").hidden = state !== "waiting" || shown.length < 2; $("says").textContent = shown.length ? "" : state === "waiting" ? "Nothing to look at. You're all caught up." : "Nothing here yet."; }); }
$("door").onsubmit = function (e) { e.preventDefault(); key = $("key").value; load().catch(trouble); };
// Reported ones are looked at one by one.
$("all").onclick = function () { decide(shown.filter(function (n) { return !n.reports; }).slice(0, 50).map(function (n) { return n.id; }), "yes"); };
if (key) load().catch(trouble);
</script></body></html>`;
