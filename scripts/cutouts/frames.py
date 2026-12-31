"""The shape of the picture on the cards of a time: where the badge of what it evolved from, the line beside it and the plate below cut into it.
All that belongs to the frame is in the same place on all of them, and what is in the pictures is somewhere else on each. So many are laid over each other: a line
that is there on nearly all is the frame's, and so is what has the same colour on all. The picture is what one gets to from its middle without crossing such a line.
One group a line in a file, as JSON: {"id", "pictures": [...], "box": [left, top, right, bottom], "out"}; scripts/generate-frames.ts asks."""
import json, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from PIL import Image

W, H = 480, 670

def load(path):
    return np.asarray(Image.open(path).convert("RGB").resize((W, H), Image.LANCZOS)).astype("float32")

def lines(im):
    """How sharply the colour changes there."""
    return np.maximum(*(np.abs(cv2.Sobel(im, cv2.CV_32F, a, b, ksize=3)).max(axis=2) for a, b in ((1, 0), (0, 1)))) / 4

def alike(ims):
    """Where a line is on how many of those that lie as most do, as some were cut a little differently when they were scanned; and on how many of all."""
    each = np.stack([cv2.dilate(lines(im), np.ones((3, 3), "uint8")) > 13 for im in ims])[:, :round(.6 * H)]; every = there = each.mean(axis=0)
    for _ in range(3):
        most = there > .7; fit = each[:, most].mean(axis=1) - .5 * each[:, ~most].mean(axis=1)
        own = np.argsort(-fit)[:max(8, round(.6 * len(ims)))]; there = each[own].mean(axis=0)
    there, every = (np.vstack([m, np.ones((H - len(m), W))]) for m in (there, every))
    return there, every

def badge(there, box):
    """Whom it evolved from, at the upper left: a room, round or nearly square, with a line about it that is there on all of them, and less of one within."""
    soft = cv2.GaussianBlur(there.astype("float32"), (0, 0), 1.2); turn = np.linspace(0, 2 * np.pi, 72, endpoint=False); best = (0,)
    ys, xs = np.mgrid[round(.05 * H):round(.52 * H):2, round(.055 * W):round(.24 * W):2]
    # It hangs on a corner of the picture, never within it.
    corner = (ys < (box[1] + .07) * H) | (ys > (box[3] - .02) * H)
    for power in (2, 4, 8):
        reach = (np.abs(np.cos(turn)) ** power + np.abs(np.sin(turn)) ** power) ** (-1 / power); way = np.stack([np.cos(turn), np.sin(turn)]) * reach
        at = lambda r: soft[np.clip((ys[..., None] + way[1] * r).round().astype(int), 0, H - 1), np.clip((xs[..., None] + way[0] * r).round().astype(int), 0, W - 1)]
        for r in range(22, 46):
            # The line has to be there nearly all the way round.
            # No line goes through it, that would be a corner of the frame or a name, and it isn't empty.
            line, within = at(r), np.concatenate([at(r * .5), at(r * .72)], axis=2)
            fit = np.percentile(line, 12, axis=2) - (at(r * .72).mean(axis=2) + at(r * .84).mean(axis=2)) / 2
            fit = np.where((np.percentile(within, 88, axis=2) < np.median(line, axis=2) - .03) & corner & (np.percentile(within, 8, axis=2) > .3), fit, 0)
            i = np.unravel_index(np.argmax(fit), fit.shape)
            if fit[i] > best[0]: best = (float(fit[i]), int(xs[i]), int(ys[i]), r, power)
    out = np.zeros((H, W), "uint8")
    if len(best) == 1: return out, 0.
    _, x, y, r, power = best; yy, xx = np.mgrid[:H, :W]; r += 5
    out[(np.abs(xx - x) / r) ** power + (np.abs(yy - y) / r) ** power <= 1] = 255
    return out, best[0]

def shape(pictures, box):
    """White where the picture is, how much of its box that is, and where the badge is."""
    ims = np.stack(pictures); x0, y0, x1, y1 = (round(v * k) for v, k in zip(box, (W, H, W, H)))
    # Half a dot of difference between two prints doesn't matter: a line is as strong as the strongest beside it.
    near = np.ones((3, 3), "uint8"); best, there = alike(ims)
    # A line stands out from what is usual in the pictures.
    usual = np.median(there[y0 + 20:y1 - 20, x0 + 40:x1 - 40]); wall = there > max(.8, min(.93, usual + .3))
    same = np.median(np.abs(ims - np.median(ims, axis=0)), axis=0).max(axis=2) < 9
    wall |= cv2.morphologyEx(same.astype("uint8"), cv2.MORPH_OPEN, near) > 0
    room = np.zeros((H, W), bool); p = 3; room[y0 - p:y1 + p, x0 - p:x1 + p] = True
    wall = cv2.morphologyEx(wall.astype("uint8"), cv2.MORPH_CLOSE, np.ones((5, 5), "uint8")) > 0
    free = (room & ~wall).astype("uint8")
    # Narrow gaps in a line let nobody through.
    gap = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)); core = cv2.erode(free, gap)
    n, marks, stats, _ = cv2.connectedComponentsWithStats(core, connectivity=4)
    if n < 2: return np.zeros((H, W), "uint8"), 0., np.zeros((H, W), "uint8")
    big = marks == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    on = (cv2.dilate(big.astype("uint8"), gap) & free)
    # What a line in the middle of the picture left out is the picture's: only what hangs together with the frame isn't.
    n, marks = cv2.connectedComponents((1 - on).astype("uint8"), connectivity=4)
    on = (marks != marks[0, 0]) | (on > 0)
    on = cv2.medianBlur(on.astype("uint8") * 255, 7)
    return on, float((on[y0:y1, x0:x1] > 127).mean()), max((badge(m, box) for m in (best, there)), key=lambda b: b[1])[0]

def measure(line):
    job = json.loads(line); on, much, its = shape([load(p) for p in job["pictures"]], job["box"])
    # Those that evolved from nobody have none.
    if not job.get("badge"): its[:] = 0
    Image.fromarray(np.dstack([on, its, np.zeros_like(on)])).save(job["out"]); return json.dumps({"id": job["id"], "much": round(much, 3), "badge": round(float((its > 0).mean()), 4)})

if __name__ == "__main__":
    with ProcessPoolExecutor(4) as several:
        for answer in several.map(measure, open(sys.argv[1]).read().splitlines()): print(answer, flush=True)
