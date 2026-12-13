"""Процедурные иллюстрации вместо фотографий (плейсхолдеры).

Чтобы подменить на настоящие снимки, положите свои jpg в backend/seed_media/<slug>/
с теми же именами (cover.jpg, ad.jpg, visitor.jpg, archive-1.jpg, fresh-1.jpg …).
Композиция зависит только от seed, поэтому ad и visitor совпадают кадр в кадр.
"""
import math
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, H = 1200, 900
K = 1.5  # суперсэмплинг

PALETTES = {
    "cover": {"sky": ((92, 168, 205), (255, 226, 188)), "water": ((64, 178, 176), (13, 103, 112)), "sun": (255, 214, 130), "haze": 0.0, "people": 7},
    "fresh": {"sky": ((122, 176, 200), (242, 222, 196)), "water": ((84, 165, 160), (26, 98, 102)), "sun": (255, 224, 160), "haze": 0.05, "people": 11},
    "ad": {"sky": ((0, 128, 255), (170, 236, 255)), "water": ((0, 232, 240), (0, 130, 214)), "sun": (255, 238, 90), "haze": 0.0, "people": 0},
    "visitor": {"sky": ((154, 166, 176), (206, 204, 196)), "water": ((120, 138, 112), (76, 94, 74)), "sun": None, "haze": 0.28, "people": 58},
    "archive": {"sky": ((150, 176, 184), (240, 214, 178)), "water": ((108, 158, 148), (60, 100, 98)), "sun": (250, 214, 150), "haze": 0.16, "people": 5},
}
CLOTHES = [(236, 110, 76), (242, 180, 64), (60, 120, 170), (210, 70, 110), (250, 246, 236), (70, 140, 100), (130, 96, 170)]


def _mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def _s(v):
    return int(v * K)


def _gradient(draw, y0, y1, top, bottom, width):
    for y in range(y0, y1):
        draw.line([(0, y), (width, y)], fill=_mix(top, bottom, (y - y0) / max(1, y1 - y0)))


def _ridge(rng, base, amp, step):
    pts, y = [], base - rng.random() * amp
    for x in range(-step, W + step * 2, step):
        y = min(base, max(base - amp, y + (rng.random() - 0.5) * amp * 0.9))
        pts.append((x, y))
    return pts


def _poly(draw, pts, fill):
    draw.polygon([(_s(x), _s(y)) for x, y in pts], fill=fill)


def _ellipse(draw, x, y, rx, ry, fill):
    draw.ellipse([_s(x - rx), _s(y - ry), _s(x + rx), _s(y + ry)], fill=fill)


def _pine(draw, x, y, h, color):
    for i, (w, off) in enumerate(((0.42, 0.0), (0.34, 0.24), (0.25, 0.46))):
        _poly(draw, [(x - h * w, y - h * off), (x + h * w, y - h * off), (x, y - h * (off + 0.52))], _mix(color, (255, 255, 255), i * 0.05))


def _umbrella(draw, x, y, r, color):
    draw.line([(_s(x), _s(y)), (_s(x), _s(y - r * 1.2))], fill=(92, 72, 56), width=max(2, _s(r * 0.09)))
    box = [_s(x - r), _s(y - r * 1.75), _s(x + r), _s(y - r * 0.65)]
    draw.pieslice(box, 180, 360, fill=color)
    draw.pieslice([_s(x - r * 0.38), box[1], _s(x + r * 0.38), box[3]], 180, 360, fill=_mix(color, (255, 255, 255), 0.45))


def _topchan(draw, x, y, w, rng):
    wood = (122, 82, 52)
    for dx in (-w / 2, w / 2 - w * 0.07):
        draw.rectangle([_s(x + dx), _s(y), _s(x + dx + w * 0.07), _s(y + w * 0.22)], fill=wood)
        draw.rectangle([_s(x + dx), _s(y - w * 0.3), _s(x + dx + w * 0.05), _s(y)], fill=wood)
    draw.rounded_rectangle([_s(x - w / 2), _s(y - w * 0.06), _s(x + w / 2), _s(y + w * 0.07)], _s(6), fill=_mix(wood, (255, 255, 255), 0.12))
    colors = rng.sample(CLOTHES, 4)
    for i, c in enumerate(colors):
        cx = x - w / 2 + w * (0.08 + i * 0.22)
        draw.rounded_rectangle([_s(cx), _s(y - w * 0.14), _s(cx + w * 0.18), _s(y - w * 0.04)], _s(9), fill=c)


def _person(draw, x, y, size, color):
    _ellipse(draw, x, y - size * 1.15, size * 0.28, size * 0.28, (188, 134, 100))
    draw.rounded_rectangle([_s(x - size * 0.32), _s(y - size * 0.9), _s(x + size * 0.32), _s(y)], _s(size * 0.25), fill=color)


def render(scene: str, variant: str, seed: int) -> Image.Image:
    """scene: lake | pool | mountain | river."""
    p = PALETTES[variant]
    rng = random.Random(seed)
    crowd = random.Random(seed + 99)
    img = Image.new("RGB", (_s(W), _s(H)))
    d = ImageDraw.Draw(img)
    horizon = 440 + rng.randint(-30, 30)
    top, bottom = p["sky"]
    _gradient(d, 0, _s(horizon + 40), top, bottom, _s(W))

    sun_x = rng.randint(180, 1020)
    if p["sun"]:
        r = 62 if variant == "ad" else 48
        glow = Image.new("RGB", img.size, (0, 0, 0))
        _ellipse(ImageDraw.Draw(glow), sun_x, 140, r * 2.2, r * 2.2, _mix((0, 0, 0), p["sun"], 0.45))
        img = ImageChops.screen(img, glow.filter(ImageFilter.GaussianBlur(_s(36))))
        d = ImageDraw.Draw(img)
        _ellipse(d, sun_x, 140, r, r, p["sun"])

    for _ in range(3 if variant == "visitor" else 2):
        cx, cy = rng.randint(80, 1120), rng.randint(70, 230)
        color = _mix(bottom, (255, 255, 255), 0.7 if variant != "visitor" else 0.25)
        for i in range(4):
            _ellipse(d, cx + i * 44, cy + rng.randint(-10, 10), rng.randint(46, 68), rng.randint(20, 32), color)

    haze = (200, 202, 196)
    ridges = (
        (horizon - 40, 250, 110, (134, 152, 178), True),
        (horizon, 165, 80, (92, 128, 120), False),
        (horizon + 26, 92, 60, (52, 100, 76), False),
    )
    for base, amp, step, color, snow in ridges:
        pts = _ridge(rng, base, amp, step)
        c = _mix(color, haze, p["haze"])
        if variant == "ad":
            c = _mix(c, (40, 150, 90), 0.25)
        _poly(d, pts + [(W + 200, horizon + 60), (-200, horizon + 60)], c)
        if snow:
            for i in range(1, len(pts) - 1):
                (x0, y0), (x1, y1), (x2, y2) = pts[i - 1], pts[i], pts[i + 1]
                if y1 < y0 and y1 < y2 and base - y1 > amp * 0.55:
                    _poly(d, [(x1, y1), (x1 + (x2 - x1) * 0.32, y1 + (y2 - y1) * 0.32), (x1 + 8, y1 + (y2 - y1) * 0.22),
                              (x1 - 10, y1 + (y0 - y1) * 0.34), (x1 - (x1 - x0) * 0.28, y1 + (y0 - y1) * 0.28)], (240, 244, 248))

    sand = _mix((226, 196, 150), haze, p["haze"])
    grass = _mix((116, 156, 90), haze, p["haze"])
    w_top, w_bottom = p["water"]
    ground = horizon + 30
    _gradient(d, _s(ground), _s(H), grass if scene in ("mountain", "river") else sand,
              _mix(grass if scene in ("mountain", "river") else sand, (60, 45, 25), 0.18), _s(W))

    water_poly = None
    if scene == "lake":
        water_poly = [(-20, ground), (W + 20, ground), (W + 20, 660), (850, 690), (520, 650), (220, 700), (-20, 670)]
    elif scene == "pool":
        d.rectangle([0, _s(ground), _s(W), _s(H)], fill=_mix((222, 206, 186), haze, p["haze"]))
        water_poly = [(230, ground + 70), (975, ground + 70), (1110, 790), (95, 790)]
        _poly(d, [(212, ground + 56), (993, ground + 56), (1138, 808), (67, 808)], _mix((250, 246, 238), haze, p["haze"]))
    elif scene == "river":
        water_poly = [(560, ground), (660, ground), (640, 560), (820, 660), (760, 780), (960, H + 10),
                      (330, H + 10), (470, 770), (420, 660), (600, 570)]

    if water_poly:
        mask = Image.new("L", img.size, 0)
        _poly(ImageDraw.Draw(mask), water_poly, 255)
        water = Image.new("RGB", img.size)
        wd = ImageDraw.Draw(water)
        _gradient(wd, _s(ground), _s(H), w_top, w_bottom, _s(W))
        for _ in range(150):
            x, y = rng.randint(0, W), rng.randint(ground + 5, H)
            length = rng.randint(14, 90)
            wd.line([(_s(x), _s(y)), (_s(x + length), _s(y))], fill=_mix(w_top, (255, 255, 255), 0.22 if variant == "visitor" else 0.45), width=_s(2.4))
        img.paste(water, (0, 0), mask)
        d = ImageDraw.Draw(img)
        if scene == "pool":
            d.line([(_s(x), _s(y)) for x, y in water_poly + [water_poly[0]]], fill=(236, 250, 250), width=_s(5))
    else:
        for _ in range(500):
            x, y = rng.randint(0, W), rng.randint(ground + 8, H)
            d.line([(_s(x), _s(y)), (_s(x + rng.randint(-4, 4)), _s(y - rng.randint(5, 14)))], fill=_mix(grass, (40, 70, 30), 0.25), width=_s(2))

    pine = _mix((38, 82, 62), haze, p["haze"])
    for _ in range(22 if scene == "mountain" else 11):
        side = rng.choice((rng.randint(0, 210), rng.randint(990, W)))
        x = rng.randint(0, W) if scene == "mountain" and rng.random() < 0.5 else side
        _pine(d, x, rng.randint(ground + 4, ground + 70), rng.randint(60, 130), pine)

    if scene == "mountain":
        for i in range(3):
            x, y, s = 300 + i * 270 + rng.randint(-40, 40), ground + 130 + rng.randint(-20, 40), 130
            wall = _mix((168, 110, 70), haze, p["haze"])
            d.rectangle([_s(x - s / 2), _s(y - s * 0.55), _s(x + s / 2), _s(y)], fill=wall)
            _poly(d, [(x - s * 0.66, y - s * 0.52), (x, y - s), (x + s * 0.66, y - s * 0.52)], _mix((110, 58, 44), haze, p["haze"]))
            for dx in (-0.26, 0.12):
                d.rectangle([_s(x + s * dx), _s(y - s * 0.36), _s(x + s * (dx + 0.15)), _s(y - s * 0.16)], fill=(255, 214, 130))

    bright = [(240, 96, 66), (250, 186, 56), (24, 150, 140)]
    if variant == "visitor":
        bright = [_mix(c, (150, 146, 138), 0.45) for c in bright]
    spots = [(95, 800), (1100, 775)] if scene == "pool" else [(180, 790), (1010, 810)]
    for i, (x, y) in enumerate(spots):
        _umbrella(d, x + 40, y + 20, 92, bright[i])
    for x, y, w in ((300, 846, 230), (890, 856, 250)):
        _topchan(d, x, y, w, rng)

    for _ in range(p["people"]):
        y = crowd.randint(ground + 60, H - 20)
        x = crowd.randint(20, W - 20)
        color = crowd.choice(CLOTHES)
        if variant == "visitor":
            color = _mix(color, (130, 128, 122), 0.25)
        _person(d, x, y, 16 + (y - ground) * 0.075, color)

    if variant == "visitor":
        for _ in range(90):
            x, y = crowd.randint(0, W), crowd.randint(760, H)
            _ellipse(d, x, y, crowd.randint(3, 9), crowd.randint(2, 5), crowd.choice(((232, 232, 228), (80, 130, 190), (190, 80, 60), (90, 80, 70))))

    img = img.resize((W, H), Image.LANCZOS)
    grain = Image.effect_noise((W, H), 14 if variant in ("visitor", "archive") else 7).convert("RGB")
    img = Image.blend(img, ImageChops.overlay(img, grain), 0.5)
    if p["haze"]:
        img = Image.blend(img, Image.new("RGB", (W, H), haze), p["haze"] * 0.45)
    if variant == "archive":
        img = Image.blend(img, Image.new("RGB", (W, H), (196, 160, 110)), 0.14)
    vignette = Image.radial_gradient("L").resize((W, H)).point(lambda v: max(0, v - 120) // 2)
    return Image.composite(Image.new("RGB", (W, H), (12, 24, 22)), img, vignette)
