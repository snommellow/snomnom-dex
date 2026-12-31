"""~/.venvs/card-cutouts/bin/python scripts/cutouts/test_cutout.py : the rules of the clean-up, without any model."""
import argparse, hashlib, os, sys, tempfile, unittest
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import cutout as c

W, H = 600, 840
def disk(x, y, r): yy, xx = np.mgrid[:H, :W]; return (xx - x) ** 2 + (yy - y) ** 2 < r * r
soft = lambda on: np.where(on, 255, 0).astype("uint8")

class Rules(unittest.TestCase):
    def test_islands_and_holes(self):
        body = disk(300, 300, 120); eye = disk(320, 260, 8); gap = disk(260, 330, 40); star = disk(90, 90, 10)
        on, large = c.tidy(soft((body & ~eye & ~gap) | star))
        self.assertFalse(on[90, 90]); self.assertTrue(on[260, 320]); self.assertEqual(large, 1)
        self.assertFalse(on[330, 260], "between an arm and a body one sees through")
    def test_two_of_a_tag_team_stay(self):
        on, large = c.tidy(soft(disk(180, 300, 90) | disk(420, 300, 80)))
        self.assertTrue(on[300, 180] and on[300, 420]); self.assertEqual(large, 2)
    def test_one_dot_off_but_whiskers_stay(self):
        body = disk(300, 300, 100); whisker = np.zeros((H, W), bool); whisker[299:301, 400:480] = True
        m = c.finish(body | whisker); edge = [(body[300, :300]).argmax(), (m[330, :300] > 127).argmax()]
        self.assertGreater(m[300, 450], 90); self.assertLess((m > 127).sum(), (body | whisker).sum()); self.assertLess(edge[1] - (body[330, :300]).argmax(), 3)
        self.assertTrue(((m > 20) & (m < 235)).any(), "the edge is soft")
    def test_what_looks_wrong(self):
        see = [21, 80, 579, 571]; hint = disk(300, 300, 100)
        self.assertEqual(c.doubts(hint, 1, see, W, H, hint), [])
        self.assertIn("whole-scene", c.doubts(np.ones((H, W), bool), 1, see, W, H, None))
        self.assertIn("parts-missing", c.doubts(disk(300, 300, 60), 1, see, W, H, hint))
        self.assertIn("too-much", c.doubts(disk(300, 320, 200), 1, see, W, H, hint))
        self.assertIn("several-parts", c.doubts(disk(150, 300, 60) | disk(450, 300, 60), 2, see, W, H, None))
        self.assertEqual(c.doubts(np.zeros((H, W), bool), 0, see, W, H, hint), ["nothing"])
        bolt = np.zeros((H, W), bool); bolt[H // 3:H // 3 + H // 10, W // 3:W // 3 + W // 10] = True
        self.assertIn("too-small", c.doubts(bolt, 1, see, W, H, None))
    def test_a_flame_comes_back_and_a_tower_does_not(self):
        body = disk(300, 300, 100); flame = disk(300, 180, 23); tower = np.zeros((H, W), bool); tower[390:560, 270:330] = True; leaf = disk(520, 300, 20); back = c.tips(body, body | flame | tower | leaf)
        self.assertFalse(back[300, 520], "what stands apart is somebody else")
        self.assertTrue(back[170, 300]); self.assertFalse(back[480, 300])
        self.assertTrue(c.tidy(soft(body | flame), body | flame)[0][170, 300])
    def test_a_line_of_the_frame_goes(self):
        bar = np.zeros((H, W), bool); bar[395:414, 60:560] = True; on, _ = c.tidy(soft(disk(300, 300, 100) | bar))
        self.assertFalse(on[399, 100] or on[399, 500]); self.assertTrue(on[300, 300] and on[380, 300])
    def test_background_at_the_edge(self):
        see = [21, 80, 579, 571]; hint = disk(300, 300, 130); corner = np.zeros((H, W), bool); corner[200:330, 21:300] = True
        self.assertEqual(c.doubts(hint | corner, 1, see, W, H, hint), ["background"])
        horn = np.zeros((H, W), bool); horn[290:310, 420:500] = True
        self.assertEqual(c.doubts(hint | horn, 1, see, W, H, hint), [], "a horn the hint had cut off is welcome")
    def test_a_hollow_tail_is_filled_if_the_hint_says_so(self):
        body = disk(300, 300, 80); tail = disk(300, 182, 45); line = tail & ~disk(300, 182, 41); line[179:183, 300:350] = False
        self.assertTrue(c.tidy(soft(body | line), body | tail)[0][182, 300]); self.assertFalse(c.tidy(soft(body | line), body)[0][182, 300])
    def test_border_name_and_attacks_are_never_seen(self):
        x0, y0, x1, y1 = c.window({"profile": "fullart"}, W, H, None)
        self.assertTrue(x0 > 0 and x1 < W and y0 > .09 * H and y1 < .7 * H)
        x0, y0, x1, y1 = c.window({"profile": "framed", "box": [.1, .12, .9, .5]}, W, H, disk(300, 250, 400))
        self.assertTrue(x0 >= 60 and y0 >= .12 * H and x1 <= 540 and y1 <= .5 * H)
    def test_a_hint_in_the_red_channel_is_read(self):
        with tempfile.TemporaryDirectory() as d:
            on = soft(disk(300, 300, 90)); Image.fromarray(np.dstack([on, on * 0, on * 0])).save(f"{d}/hint.png"); Image.new("RGB", (W, H), "red").save(f"{d}/card.png"); seen = []
            class Empty:
                def predict(self, im): seen.append(im.size); return [Image.new("L", im.size)]
            was, c.session = c.session, lambda name: Empty()
            try: _, mask, wrong, name = c.cut({"id": "x-2", "picture": f"{d}/card.png", "profile": "fullart", "hint": f"{d}/hint.png"}, argparse.Namespace(folder=d, model=None, careful=None))
            finally: c.session = was
            self.assertEqual(name, "hint"); self.assertGreater(mask[300, 300], 250); self.assertLess(seen[0][0], 330, "it looks from close by")
    def test_a_box_is_not_somebody(self):
        box = np.zeros((H, W), bool); box[100:400, 60:540] = True
        self.assertTrue(c.boxed(box)); self.assertFalse(c.boxed(disk(300, 300, 150))); self.assertFalse(c.boxed(np.zeros((H, W), bool)))
    def test_by_hand_wins_and_is_never_written_to(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(f"{d}/overrides"); mine = f"{d}/overrides/x-1.png"; Image.fromarray(soft(disk(300, 300, 50))).save(mine); Image.new("RGB", (W, H), "red").save(f"{d}/card.png")
            was = hashlib.md5(open(mine, "rb").read()).hexdigest()
            c.session = lambda name: self.fail("no model is asked")
            _, mask, wrong, name = c.cut({"id": "x-1", "picture": f"{d}/card.png", "profile": "fullart"}, argparse.Namespace(folder=d, model=None, careful=None))
            self.assertEqual((name, wrong, hashlib.md5(open(mine, "rb").read()).hexdigest()), ("by hand", [], was)); self.assertTrue(mask[300, 300] > 250 and mask[600, 300] < 5)
            clear = Image.new("RGBA", (W, H)); clear.paste((9, 9, 9, 255), (200, 200, 400, 400)); clear.save(mine)
            self.assertTrue(c.by_hand(mine, W, H)[300, 300] > 250 and c.by_hand(mine, W, H)[600, 300] < 5)

class Frames(unittest.TestCase):
    def test_the_badge_is_cut_out_of_the_picture_and_found(self):
        import frames as f
        rng = np.random.default_rng(3); box = [.08, .1, .92, .475]; cards = []; x0, y0, x1, y1 = (round(v * k) for v, k in zip(box, (f.W, f.H, f.W, f.H)))
        for _ in range(30):
            im = np.full((f.H, f.W, 3), 150, "float32"); im[y0:y1, x0:x1] = cv2.resize(rng.integers(0, 255, (14, 20, 3)).astype("float32"), (x1 - x0, y1 - y0))
            cv2.rectangle(im, (x0, y0), (x1, y1), (235, 235, 235), 3); cv2.circle(im, (60, 85), 36, (240, 240, 240), -1); cv2.circle(im, (60, 85), 32, (60, 60, 60), 3)
            # Somebody small on plain grey, each of another shape.
            for _ in range(16): cv2.circle(im, (int(rng.integers(40, 81)), int(rng.integers(65, 106))), int(rng.integers(3, 8)), [int(v) for v in rng.integers(0, 200, 3)], -1)
            cards.append(im)
        on, much, its = f.shape(cards, box)
        self.assertGreater(much, .85); self.assertEqual([on[85, 60], on[200, 240], its[85, 60], its[200, 240]], [0, 255, 255, 0])

unittest.main()
