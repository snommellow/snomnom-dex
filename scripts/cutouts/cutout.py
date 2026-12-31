#!/usr/bin/env python3
"""Cuts whoever is on a card out of its picture. scripts/generate-pop.ts runs it and hands it one card a line (JSON); it answers with a line for each.

  id       what the card is called: cutouts/overrides/<id>.png and cutouts/review/<id>.jpg
  picture  the card
  profile  "framed" (the picture lies in a frame, `box`), "popout" (they come out of that frame) or "fullart" (the picture fills the card)
  box      left, top, right, bottom of the frame, from 0 to 1
  person   a human being is on it, no Pokemon
  hint     a rough mask of who is meant, as wide and high as you like
  out      where the finished mask goes, grey, `--size` large

A mask one made by hand (cutouts/overrides/<id>.png, white on black or with a transparent background) always wins and is never written to.
"""
import argparse, json, os, sys, warnings
warnings.filterwarnings("ignore")
import cv2
import numpy as np
from PIL import Image

# The same for every card, so that every outline looks alike.
PEOPLE, POKEMON = "isnet-anime", "birefnet-general-lite"
HEADER, TEXT, SIDE = .095, .68, .035   # full art: where the name ends, the attacks take over and the border is
ISLAND, HOLE = .12, .02                # parts of the largest one: smaller ones go, smaller holes are filled
FEATHER = .8
WIDE = 600                             # all is worked out at this width: 1 px of it is a sixth of a hundredth of the card

sessions = {}
def session(name):
    """Each model is loaded once, whatever the number of cards."""
    if name not in sessions:
        from rembg import new_session
        # Apple's own way (CoreML) never gets done with birefnet.
        sessions[name] = new_session(name, providers=["CPUExecutionProvider"])
    return sessions[name]

def window(card, w, h, hint):
    """What the model gets to see: no border, no name, no attacks. With a hint only what is near that, so that they fill the picture."""
    if card["profile"] == "framed": l, t, r, b = card["box"]; inset = .006
    elif card["profile"] == "popout": l, t, r, b = SIDE, max(HEADER, card["box"][1] - .03), 1 - SIDE, min(TEXT, card["box"][3] + .08); inset = 0
    else: l, t, r, b = SIDE, HEADER, 1 - SIDE, TEXT; inset = 0
    x0, y0, x1, y1 = (l + inset) * w, (t + inset) * h, (r - inset) * w, (b - inset) * h
    if hint is not None and hint.any():
        ys, xs = np.where(hint); mx, my = .18 * np.ptp(xs) + .02 * w, .18 * np.ptp(ys) + .02 * w
        near = max(x0, xs.min() - mx), max(y0, ys.min() - my), min(x1, xs.max() + mx), min(y1, ys.max() + my)
        if near[2] - near[0] > .06 * w and near[3] - near[1] > .06 * w: x0, y0, x1, y1 = near
    return [int(round(v)) for v in (x0, y0, x1, y1)]

def parts(on):
    n, label, stats, _ = cv2.connectedComponentsWithStats(on.astype("uint8"), connectivity=8)
    return label, stats[:, cv2.CC_STAT_AREA], sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])

def tidy(soft, hint=None):
    """No islands, no small holes. Gives what is on, and how many large parts there were."""
    on = soft > 127
    # The line of a frame: long, straight and thin, and nobody is.
    a = on.astype("uint8"); long = max(9, int(.28 * on.shape[1]))
    bars = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((1, long), "uint8")) & (1 - cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((26, 1), "uint8")))
    if bars.any(): on = on & ~(cv2.dilate(bars, np.ones((3, 3), "uint8")) > 0)
    label, area, order = parts(on)
    if not order: return on, 0
    most = area[order[0]]
    keep = [i for i in order if area[i] >= ISLAND * most and (hint is None or i == order[0] or hint[label == i].mean() > .3) or hint is not None and area[i] > .004 * most and hint[label == i].mean() > .7]
    on = np.isin(label, keep)
    gaps, size, holes = parts(~on)
    rim = set(np.concatenate([gaps[0], gaps[-1], gaps[:, 0], gaps[:, -1]]))
    small = [i for i in holes if i not in rim and size[i] < HOLE * on.sum()]
    on = on | np.isin(gaps, small)
    if hint is not None:
        # A tail of which there is only the line round it: whatever that line all but closes is them, if the hint says so.
        shut = cv2.morphologyEx(on.astype("uint8"), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
        gaps, size, holes = parts(~shut); rim = set(np.concatenate([gaps[0], gaps[-1], gaps[:, 0], gaps[:, -1]]))
        full = [i for i in holes if i not in rim and hint[gaps == i].mean() > .6]
        if full: on = on | cv2.dilate(np.isin(gaps, full).astype("uint8"), np.ones((9, 9), "uint8")).astype(bool) & hint
    return on, len([i for i in order if area[i] >= .3 * most])

def sure(hint):
    """The part of a hint that is far from its edge."""
    return cv2.erode(hint.astype("uint8"), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)), borderType=cv2.BORDER_REPLICATE) > 0

def finish(on):
    """One dot off all round, against the light that shines in from behind, and a soft edge. What is thinner than that, a whisker or a claw, stays as it is."""
    a = on.astype("uint8"); ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)); wide = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    thin = cv2.subtract(a, cv2.dilate(cv2.morphologyEx(a, cv2.MORPH_OPEN, wide), ring))
    less = cv2.bitwise_or(cv2.erode(a, ring, borderType=cv2.BORDER_REPLICATE), thin)
    return cv2.GaussianBlur(less * 255, (0, 0), FEATHER)

def tips(on, hint):
    """What the hint has and the model left out, if it is little: the flame of a tail, a hand, the end of a horn. Something larger is what the model was asked to take away."""
    label, area, order = parts(hint & (cv2.dilate(on.astype("uint8"), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) == 0)); own = hint.sum()
    label0, _, first = parts(on); near = cv2.dilate((label0 == first[0]).astype("uint8"), np.ones((13, 13), "uint8")) > 0 if first else on
    few = np.isin(label, [i for i in order if .003 * own < area[i] < .08 * own and near[label == i].any()])
    return cv2.dilate(few.astype("uint8"), np.ones((9, 9), "uint8")).astype(bool) & hint

def straight(on):
    """How long the straight edges of it are, upright or level."""
    n = 0
    for a in (on, on.T):
        a = np.ascontiguousarray(a).astype("uint8"); edge = a & (1 - cv2.erode(a, np.ones((1, 3), "uint8"), borderType=cv2.BORDER_CONSTANT, borderValue=0))
        runs = cv2.morphologyEx(cv2.dilate(edge, np.ones((1, 3), "uint8")), cv2.MORPH_OPEN, np.ones((int(.06 * WIDE), 1), "uint8")); n += int(runs.any(1).sum())
    return n

def boxed(on):
    """Not somebody but the picture they are in: it fills its own box, and with straight sides."""
    ys, xs = np.nonzero(on)
    if not len(xs): return False
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return bool(on[y0:y1, x0:x1].mean() > .84 and straight(on) > .5 * min(x1 - x0, y1 - y0))

def fills(on):
    """How much of its own box it fills, and how wide that is: over .7 and wide is a picture with ragged sides, or somebody very round."""
    ys, xs = np.nonzero(on)
    return (on[ys.min():ys.max() + 1, xs.min():xs.max() + 1].mean(), np.ptp(xs) / on.shape[1]) if len(xs) else (0, 0)

def doubts(on, large, see, w, h, hint):
    """What is wrong with a mask, if anything."""
    x0, y0, x1, y1 = see; inside = on[y0:y1, x0:x1]; out = []
    if on.sum() < .004 * w * h: return ["nothing"]
    # A bolt or a splash, not whoever the card is about; with a hint it is measured by that instead.
    if hint is None and on.sum() < .03 * w * h: out.append("too-small")
    if inside.mean() > .9: out.append("whole-scene")
    if large > 2 or (large == 2 and hint is None): out.append("several-parts")
    rim = np.concatenate([inside[0], inside[-1], inside[:, 0], inside[:, -1]]).mean()
    if rim > .45: out.append("edges")
    if hint is not None and hint.any():
        there = hint.copy(); there[:y0] = there[y1:] = False; there[:, :x0] = there[:, x1:] = False
        both = (on & there).sum()
        if there.any() and both < .7 * there.sum(): out.append("parts-missing")
        if both < .5 * on.sum(): out.append("too-much")
        # A piece of the background comes along: its edge is the one of the picture, dead straight, where the hint has nobody.
        elif straight(on & (cv2.dilate(hint.astype("uint8"), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) == 0)) > .1 * w: out.append("background")
    return out

def by_hand(path, w, h):
    im = Image.open(path)
    im = im.getchannel("A") if "A" in im.getbands() and im.getchannel("A").getextrema()[0] < 255 else im.convert("L")
    return np.asarray(im.resize((w, h), Image.LANCZOS))

def cut(card, a):
    picture = Image.open(card["picture"]).convert("RGB"); w, h = WIDE, round(WIDE * picture.height / picture.width)
    small = picture.resize((w, h), Image.LANCZOS); mine = os.path.join(a.folder, "overrides", card["id"] + ".png")
    if os.path.exists(mine): return small, by_hand(mine, w, h), [], "by hand"
    hint = None
    if card.get("hint"):
        hint, _ = tidy(np.asarray(Image.open(card["hint"]).convert("RGB").getchannel("R").resize((w, h), Image.BICUBIC)))
        if not hint.any(): hint = None
    # A hint that is only the picture's box says where they are, not who they are: the model is not measured by it.
    full, wide = fills(hint) if hint is not None else (0, 0); box = full > .7 and wide > .55
    see = window(card, w, h, hint); x0, y0, x1, y1 = see
    model = a.model or (PEOPLE if card.get("person") else POKEMON)
    tries = [model] + [m for m in ([POKEMON] if model != POKEMON else []) + ([a.careful] if a.careful else []) if m != model]
    first = None
    for name in tries:
        k = picture.width / w; got = session(name).predict(picture.crop([round(v * k) for v in see]))[0]
        soft = np.zeros((h, w), "uint8"); soft[y0:y1, x0:x1] = np.asarray(got.resize((x1 - x0, y1 - y0), Image.LANCZOS))
        if hint is not None:
            # What the model did not get to see, a horn before the name or a foot under the writing, is as the hint has it.
            if card["profile"] != "framed": soft[:y0][hint[:y0]] = 255; soft[y1:][hint[y1:]] = 255
        who = None if box else hint; on, large = tidy(soft, who); wrong = doubts(on, large, see, w, h, who)
        if box and boxed(on): wrong.append("box")
        if hint is None and card.get("hint"): wrong.append("no-hint")
        if who is not None and not wrong:
            # A belly or a forehead the model left out: well inside the hint it is them. The edge is the model's alone.
            on, large = tidy(np.where(on | sure(hint) | tips(on, hint), 255, 0).astype("uint8"), hint)
        if first is None or not wrong: first = (on, wrong, name)
        if not wrong: break
    on, wrong, name = first
    # Rough but right is better than fine but wrong.
    if wrong and hint is not None: on, name = hint, "hint"
    # A box without foil looks broken: then the foil is all over, until there is one by hand.
    if wrong and box: on, name, wrong = np.zeros_like(hint), "nobody", [*wrong, *([] if "box" in wrong else ["box"])]
    return small, finish(on), wrong, name

INK = (90, 0, 90)
def row(picture, mask, height=420):
    """original | mask | cutout overlay"""
    w = round(height * picture.width / picture.height); p = np.asarray(picture.resize((w, height), Image.LANCZOS)).astype(float)
    m = np.asarray(Image.fromarray(mask).resize((w, height), Image.LANCZOS)).astype(float)[..., None] / 255
    over = p * (.22 + .78 * m) + np.array(INK) * (1 - m); gap = np.full((height, 6, 3), 255.)
    return np.hstack([p, gap, np.repeat(m * 255, 3, 2), gap, over]).clip(0, 255).astype("uint8")

def sheet(rows, path, across=3):
    cells = []
    for r, text, bad in rows:
        c = np.full((r.shape[0] + 34, 930, 3), 255, "uint8"); c[34:, :r.shape[1]] = r[:, :930]
        cv2.putText(c, text[:78], (4, 23), cv2.FONT_HERSHEY_SIMPLEX, .6, (200, 0, 0) if bad else (20, 20, 40), 2 if bad else 1, cv2.LINE_AA); cells.append(c)
    while len(cells) % across: cells.append(np.full_like(cells[0], 255))
    high = max(c.shape[0] for c in cells); cells = [np.vstack([c, np.full((high - c.shape[0], c.shape[1], 3), 255, "uint8")]) for c in cells]
    Image.fromarray(np.vstack([np.hstack(cells[i:i + across]) for i in range(0, len(cells), across)])).save(path, quality=84)

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--folder", default="cutouts"); p.add_argument("--size", default="288x403"); p.add_argument("--model", help="use this one for every card")
    p.add_argument("--careful", help="a larger model for the cards that went wrong: birefnet-general"); p.add_argument("--name", default="sheet"); p.add_argument("--per-sheet", type=int, default=24)
    a = p.parse_args(); W, H = map(int, a.size.split("x")); rows, n = [], 0
    for d in ("overrides", "review", "sheets"): os.makedirs(os.path.join(a.folder, d), exist_ok=True)
    def lay():
        nonlocal rows, n
        if rows: sheet(rows, os.path.join(a.folder, "sheets", f"{a.name}-{n}.jpg")); rows, n = [], n + 1
    for line in sys.stdin:
        if not line.strip(): continue
        card = json.loads(line); look = os.path.join(a.folder, "review", card["id"] + ".jpg")
        try: picture, mask, wrong, name = cut(card, a)
        except Exception as e: print(json.dumps({"id": card["id"], "error": str(e)}), flush=True); continue
        Image.fromarray(mask).resize((W, H), Image.LANCZOS).save(card["out"])
        r = row(picture, mask); rows.append((r, f"{card['id']}  {name}  {' '.join(wrong)}", bool(wrong)))
        if wrong: Image.fromarray(r).save(look, quality=88)
        elif os.path.exists(look): os.remove(look)
        if len(rows) == a.per_sheet: lay()
        print(json.dumps({"id": card["id"], "model": name, "flags": wrong}), flush=True)
    lay()
if __name__ == "__main__": main()
