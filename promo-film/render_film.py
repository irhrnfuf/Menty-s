"""
Menty — 30-Second Launch Film Renderer (Cinetic Studio 3.1 methodology)
1920x1080 H.264 MP4 + synthesized warm minimalist score & dry UI foley.
"""

import math
import os
import subprocess
import sys
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# ---------------------------------------------------------------------------
# Film Spec & Brand Tokens (from DESIGN.md — zero purple, zero mint)
# ---------------------------------------------------------------------------
W, H = 1920, 1080
FPS = 30
DURATION = 30.0
TOTAL_FRAMES = int(DURATION * FPS)

OUT_DIR = Path(__file__).resolve().parent
OUT_MP4 = OUT_DIR / "menty-launch-film.mp4"
OUT_WAV = OUT_DIR / "menty-score.wav"
OUT_SHEET = OUT_DIR / "contact-sheet.png"

# Brand Palette
C_BG_DARK = (23, 23, 23)        # #171717
C_SURFACE = (36, 35, 33)        # #242321
C_SURFACE_ALT = (30, 29, 27)    # #1E1D1B
C_BORDER = (58, 56, 52)         # #3A3834
C_BORDER_HI = (84, 80, 74)      # #54504A
C_INK = (241, 240, 237)         # #F1F0ED
C_INK_2 = (158, 154, 146)       # #9E9A92
C_INK_3 = (116, 112, 106)       # #74706A
C_PAPER = (247, 245, 240)       # #F7F5F0
C_PAPER_CARD = (253, 252, 249)  # #FDFCF9
C_PAPER_INK = (28, 25, 23)      # #1C1917
C_PAPER_SUB = (112, 105, 98)    # #706962
C_PAPER_LINE = (224, 219, 210)  # #E0DBD2
C_TERRACOTTA = (217, 121, 98)   # #D97962
C_TERRA_DEEP = (166, 77, 56)    # #A64D38
C_OCHRE = (216, 173, 96)        # #D8AD60
C_OCHRE_DEEP = (140, 94, 17)    # #8C5E11
C_STONE = (200, 176, 120)       # #C8B078
C_SLATE = (74, 90, 108)         # #4A5A6C
C_WARM_GRAY = (100, 94, 86)     # #645E56


# ---------------------------------------------------------------------------
# Easing & Cinetic Motion Curves (no linear ramps!)
# ---------------------------------------------------------------------------
def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def prog(t, start, dur):
    if dur <= 0:
        return 1.0 if t >= start else 0.0
    return clamp((t - start) / dur, 0.0, 1.0)


def ease_out_expo(p):
    p = clamp(p)
    return 1.0 if p >= 1.0 else 1.0 - math.pow(2.0, -10.0 * p)


def ease_in_out_cubic(p):
    p = clamp(p)
    return 4.0 * p * p * p if p < 0.5 else 1.0 - math.pow(-2.0 * p + 2.0, 3.0) / 2.0


def ease_out_back(p, s=1.15):
    p = clamp(p)
    u = p - 1.0
    return 1.0 + (s + 1.0) * (u ** 3) + s * (u ** 2)


def lerp(a, b, p):
    return a + (b - a) * p


def lerp_rgb(c1, c2, p):
    p = clamp(p)
    return (
        int(round(c1[0] + (c2[0] - c1[0]) * p)),
        int(round(c1[1] + (c2[1] - c1[1]) * p)),
        int(round(c1[2] + (c2[2] - c1[2]) * p)),
    )


# ---------------------------------------------------------------------------
# Fonts (Windows system fonts, cached)
# ---------------------------------------------------------------------------
FONT_CACHE = {}


def get_font(kind, size):
    key = (kind, int(size))
    if key in FONT_CACHE:
        return FONT_CACHE[key]
    candidates = {
        "sans": [r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"],
        "semi": [r"C:\Windows\Fonts\seguisb.ttf", r"C:\Windows\Fonts\segoeuib.ttf"],
        "bold": [r"C:\Windows\Fonts\segoeuib.ttf", r"C:\Windows\Fonts\arialbd.ttf"],
        "serif": [r"C:\Windows\Fonts\georgia.ttf", r"C:\Windows\Fonts\times.ttf"],
        "mono": [r"C:\Windows\Fonts\consola.ttf", r"C:\Windows\Fonts\lucon.ttf"],
    }.get(kind, [r"C:\Windows\Fonts\segoeui.ttf"])
    for path in candidates:
        if os.path.exists(path):
            f = ImageFont.truetype(path, int(size))
            FONT_CACHE[key] = f
            return f
    f = ImageFont.load_default()
    FONT_CACHE[key] = f
    return f


def text_size(draw, text, font):
    bbox = draw.textbbox((0, 0), text, font=font)
    return bbox[2] - bbox[0], bbox[3] - bbox[1]


def draw_centered_text(draw, cx, y, text, font, fill):
    tw, th = text_size(draw, text, font)
    draw.text((cx - tw / 2, y), text, font=font, fill=fill)
    return tw, th


# ---------------------------------------------------------------------------
# Reusable Menty Visual Motifs
# ---------------------------------------------------------------------------
def draw_eyetracker(draw, cx, cy, size, look_x=0.0, look_y=0.0, blink=0.0, dark_body=False, alpha=1.0):
    """Menty's signature Bencho EyeTracker rounded cube with foreshortened spherical eyes."""
    if alpha <= 0.01:
        return
    half = size / 2.0
    r = size * 0.26
    body_fill = C_BG_DARK if dark_body else C_INK
    eye_fill = C_INK if dark_body else C_BG_DARK

    draw.rounded_rectangle(
        [cx - half, cy - half, cx + half, cy + half],
        radius=r,
        fill=body_fill,
    )

    # Sphere projection for the two slant eyes
    yaw = math.asin(clamp(look_x, -0.78, 0.78))
    pitch = -math.asin(clamp(look_y, -0.78, 0.78))
    cy_v, sy_v = math.cos(yaw), math.sin(yaw)
    cp_v, sp_v = math.cos(pitch), math.sin(pitch)
    lid = 1.0 - 0.88 * clamp(blink)
    gap = 0.21

    for x0 in (-gap, gap):
        z0 = math.sqrt(max(0.0, 1.0 - x0 * x0))
        x1 = x0 * cy_v + z0 * sy_v
        z1 = -x0 * sy_v + z0 * cy_v
        y2 = -z1 * sp_v
        z2 = z1 * cp_v
        if z2 < 0.05:
            continue
        near = clamp(z2, 0.0, 1.0)
        k = 0.48 + 0.52 * near
        sx = k * (0.72 + 0.28 * near)
        ew = size * 0.115 * sx
        eh = max(2.0, size * 0.205 * k * lid)
        ex = cx + x1 * (size * 0.44)
        ey = cy + y2 * (size * 0.44)
        er = min(ew / 2.0, eh / 2.0)
        draw.rounded_rectangle(
            [ex - ew / 2.0, ey - eh / 2.0, ex + ew / 2.0, ey + eh / 2.0],
            radius=er,
            fill=eye_fill,
        )


def draw_menty_emblem(draw, cx, cy, size, light_tile=True):
    """Menty's #5 condensed serif M inside a rounded square mark."""
    half = size / 2.0
    bg = C_INK if light_tile else C_BG_DARK
    fg = C_BG_DARK if light_tile else C_INK
    draw.rounded_rectangle([cx - half, cy - half, cx + half, cy + half], radius=size * 0.26, fill=bg)
    f = get_font("serif", int(size * 0.62))
    tw, th = text_size(draw, "M", f)
    draw.text((cx - tw / 2, cy - th / 2 - size * 0.08), "M", font=f, fill=fg)


def draw_check(draw, cx, cy, size, color, width=4):
    """Crisp vector checkmark (avoids font missing-glyph boxes)."""
    draw.line(
        [
            (cx - size * 0.45, cy + size * 0.02),
            (cx - size * 0.12, cy + size * 0.36),
            (cx + size * 0.48, cy - size * 0.34),
        ],
        fill=color,
        width=width,
        joint="curve",
    )


def draw_cursor(draw, x, y, press=0.0):
    """Clean crafted pointer cursor."""
    s = 1.0 - 0.14 * clamp(press)
    pts = [
        (x, y),
        (x, y + 30 * s),
        (x + 8 * s, y + 23 * s),
        (x + 14 * s, y + 34 * s),
        (x + 19 * s, y + 31 * s),
        (x + 13 * s, y + 20 * s),
        (x + 23 * s, y + 20 * s),
    ]
    draw.polygon(pts, fill=(255, 255, 255), outline=(20, 20, 20))


def blink_at(t, *times):
    for bt in times:
        dt = t - bt
        if 0.0 <= dt <= 0.18:
            return math.sin((dt / 0.18) * math.pi)
    return 0.0


# ---------------------------------------------------------------------------
# Precomputed Confetti for Beat 3 (Form 4B Submit)
# ---------------------------------------------------------------------------
CONFETTI_COLORS = [C_OCHRE, C_TERRACOTTA, C_STONE, C_PAPER_INK, (229, 193, 123), C_TERRA_DEEP]
CONFETTI = []
rng = np.random.default_rng(42)
for i in range(44):
    u = i / 43.0
    ox = 540 + u * 840
    oy = 760
    ang = -math.pi * 0.88 + u * (math.pi * 0.76) + float(rng.uniform(-0.24, 0.24))
    speed = float(rng.uniform(220, 520))
    CONFETTI.append(
        (
            ox,
            oy,
            math.cos(ang) * speed,
            math.sin(ang) * speed - 60,
            CONFETTI_COLORS[i % len(CONFETTI_COLORS)],
            float(rng.uniform(8, 15)),
            float(rng.uniform(6, 11)),
            i % 3 == 0,
        )
    )


# ---------------------------------------------------------------------------
# 6 Connected Beats (30.0 seconds total)
# ---------------------------------------------------------------------------
def render_beat_1(img, draw, t):
    """0.0–3.8s: Opening Hook — EyeTracker + 62% attendance drop vs 75% statutory line."""
    # Frame 0 is already moving (p starts at 0.18)
    ent = ease_out_expo(min(1.0, (t + 0.18) / 0.85))
    exit_p = ease_in_out_cubic(prog(t, 3.35, 0.45))
    drift_y = math.sin(t * 1.4) * 5.0

    # EyeTracker glides in at top-center, watches the bar drop
    eye_y = lerp(340, 285, ent) + drift_y - exit_p * 120
    look_x = lerp(-0.35, 0.25, ease_in_out_cubic(prog(t, 0.4, 1.5)))
    look_y = lerp(0.15, 0.42, ease_out_expo(prog(t, 0.6, 1.0)))
    b = blink_at(t, 1.85)
    draw_eyetracker(draw, W / 2, eye_y, 126, look_x=look_x, look_y=look_y, blink=b)

    # Attendance meter card (compact, single focal object)
    card_p = ease_out_expo(prog(t, 0.25, 0.75))
    cy = lerp(585, 535, card_p) + drift_y * 0.4 - exit_p * 90
    cw, ch = 840, 176
    x0, y0 = W / 2 - cw / 2, cy - ch / 2
    draw.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=24, fill=C_SURFACE, outline=C_BORDER, width=2)

    # Animated percentage dropping 78% -> 62%
    drop_p = ease_out_expo(prog(t, 0.55, 1.25))
    pct = int(round(lerp(78, 62, drop_p)))
    pct_color = lerp_rgb(C_INK, C_TERRACOTTA, drop_p)

    f_lbl = get_font("semi", 26)
    f_sub = get_font("sans", 22)
    f_num = get_font("mono", 52)
    draw.text((x0 + 38, y0 + 28), "Meera Nair · BCA Sem 4", font=f_lbl, fill=C_INK)
    draw.text((x0 + 38, y0 + 64), "Cumulative attendance", font=f_sub, fill=C_INK_2)
    pct_txt = f"{pct}%"
    tw, _ = text_size(draw, pct_txt, f_num)
    draw.text((x0 + cw - 38 - tw, y0 + 26), pct_txt, font=f_num, fill=pct_color)

    # Track + fill + 75% statutory threshold line
    tx0, ty0, tw_bar, th_bar = x0 + 38, y0 + 118, cw - 76, 18
    draw.rounded_rectangle([tx0, ty0, tx0 + tw_bar, ty0 + th_bar], radius=9, fill=C_SURFACE_ALT)
    fill_w = max(18, tw_bar * (pct / 100.0))
    draw.rounded_rectangle([tx0, ty0, tx0 + fill_w, ty0 + th_bar], radius=9, fill=pct_color)

    # 75% threshold marker
    thr_x = tx0 + tw_bar * 0.75
    draw.line([(thr_x, ty0 - 8), (thr_x, ty0 + th_bar + 8)], fill=C_OCHRE, width=3)
    f_thr = get_font("mono", 18)
    draw.text((thr_x - 34, ty0 + th_bar + 12), "75% min", font=f_thr, fill=C_OCHRE)

    # Clean editorial single-line statement below
    line_p = ease_out_expo(prog(t, 1.05, 0.75))
    if line_p > 0.02:
        f_stmt = get_font("sans", 54)
        stmt_y = lerp(770, 730, line_p) - exit_p * 70
        draw_centered_text(
            draw,
            W / 2,
            stmt_y,
            "One missed week shouldn't cost a semester.",
            f_stmt,
            lerp_rgb(C_BG_DARK, C_INK, line_p * (1.0 - exit_p)),
        )


def render_beat_2(img, draw, t):
    """3.8–8.8s: Menty Co-Pilot Card — inline prompt typing + grounded ordinance answer."""
    lt = t - 3.8
    ent = ease_out_expo(prog(lt, 0.0, 0.7))
    exit_p = ease_in_out_cubic(prog(lt, 4.5, 0.5))
    drift = math.sin(lt * 1.2) * 4.0

    # Framing headline at top
    f_top = get_font("sans", 44)
    draw_centered_text(
        draw,
        W / 2,
        lerp(105, 92, ent) - exit_p * 60,
        "Ask Menty Co-Pilot. Grounded in real university ordinances.",
        f_top,
        lerp_rgb(C_BG_DARK, C_INK, ent * (1.0 - exit_p)),
    )

    # Menty Co-Pilot Card (center stage)
    cw, ch = 1220, 620
    cx = W / 2 - exit_p * 1400
    cy = lerp(640, 560, ent) + drift
    x0, y0 = cx - cw / 2, cy - ch / 2
    draw.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=28, fill=C_SURFACE, outline=C_BORDER, width=2)

    # Top bar inside card
    f_meta = get_font("mono", 20)
    f_sub = get_font("sans", 22)
    draw.text((x0 + 40, y0 + 32), "Menty Co-Pilot  ·  Grounded · 4 courses", font=f_meta, fill=C_INK_2)

    # EyeTracker recessed well + Serif headline
    well_x, well_y = x0 + 40, y0 + 92
    draw.rounded_rectangle([well_x, well_y, well_x + 112, well_y + 112], radius=24, fill=C_SURFACE_ALT, outline=C_BORDER, width=2)
    look_y = lerp(0.35, 0.1, ease_out_expo(prog(lt, 2.3, 0.6)))
    draw_eyetracker(draw, well_x + 56, well_y + 56, 76, look_x=0.25, look_y=look_y, blink=blink_at(lt, 1.5, 3.6))

    f_serif = get_font("serif", 48)
    draw.text((well_x + 140, well_y + 10), "What should we tackle next?", font=f_serif, fill=C_INK)
    draw.text((well_x + 140, well_y + 70), "Live attendance math, Form 4B rules, and exam recovery.", font=f_sub, fill=C_INK_2)

    # Grounded response card (appears right after typing finishes at lt=2.25)
    ans_p = ease_out_expo(prog(lt, 2.25, 0.65))
    if ans_p > 0.02:
        ay0 = lerp(y0 + 272, y0 + 242, ans_p)
        ax0, aw, ah = x0 + 40, cw - 80, 210
        draw.rounded_rectangle(
            [ax0, ay0, ax0 + aw, ay0 + ah],
            radius=20,
            fill=lerp_rgb(C_SURFACE, C_SURFACE_ALT, ans_p),
            outline=lerp_rgb(C_SURFACE, C_OCHRE, ans_p * 0.65),
            width=2,
        )
        f_tag = get_font("mono", 20)
        f_body = get_font("sans", 26)
        f_bold = get_font("semi", 28)
        draw.text((ax0 + 28, ay0 + 24), "ORD-2026-§4.4  ·  Medical Condonation Eligible", font=f_tag, fill=C_OCHRE)
        draw.text((ax0 + 28, ay0 + 64), "At 62%, you qualify for Form 4B review with medical proof.", font=f_bold, fill=C_INK)
        draw.text((ax0 + 28, ay0 + 110), "Attend the next 8 consecutive classes + submit Form 4B within 5 days.", font=f_body, fill=C_INK_2)
        draw.text((ax0 + 28, ay0 + 154), "Citation accuracy: 34/34 verified · 0 hallucinated clauses", font=f_tag, fill=C_STONE)

    # Concentric bottom composer
    comp_x, comp_y, comp_w, comp_h = x0 + 40, y0 + ch - 112, cw - 80, 74
    typing_p = prog(lt, 0.55, 1.55)
    query = "How many consecutive classes do I need to reach 75%?"
    n_chars = int(round(len(query) * typing_p))
    typed = query[:n_chars]
    sent = lt >= 2.15

    comp_border = C_OCHRE if (0.5 <= lt <= 2.3) else C_BORDER_HI
    draw.rounded_rectangle([comp_x, comp_y, comp_x + comp_w, comp_y + comp_h], radius=20, fill=C_SURFACE_ALT, outline=comp_border, width=2)
    f_in = get_font("sans", 26)
    shown_text = typed if not sent else "How many consecutive classes do I need to reach 75%?"
    draw.text((comp_x + 24, comp_y + 20), shown_text, font=f_in, fill=C_INK if shown_text else C_INK_3)
    if 0.55 <= lt < 2.15 and int(lt * 4) % 2 == 0:
        tw, _ = text_size(draw, typed, f_in)
        draw.rectangle([comp_x + 26 + tw, comp_y + 20, comp_x + 29 + tw, comp_y + 54], fill=C_OCHRE)

    # Concentric Send button (12px radius inside 20px outer with 8px pad)
    btn_s = 56
    bx, by = comp_x + comp_w - btn_s - 9, comp_y + 9
    press = 1.0 if 2.08 <= lt <= 2.22 else 0.0
    btn_bg = C_OCHRE if (n_chars > 0 or sent) else C_INK
    draw.rounded_rectangle([bx, by, bx + btn_s, by + btn_s], radius=12, fill=btn_bg)
    f_arr = get_font("bold", 28)
    draw_centered_text(draw, bx + btn_s / 2, by + 10, "↑", f_arr, C_BG_DARK)

    # Crafted cursor moving to click Send
    if 1.4 <= lt <= 2.8:
        cp = ease_in_out_cubic(prog(lt, 1.4, 0.65))
        cur_x = lerp(comp_x + comp_w - 260, bx + 28, cp)
        cur_y = lerp(comp_y + 95, by + 28, cp)
        draw_cursor(draw, cur_x, cur_y, press=press)


def render_beat_3(img, draw, t):
    """8.8–14.2s: Archival Paper Form 4B + Macro Slide-to-Submit + Confetti Burst."""
    lt = t - 8.8
    ent = ease_out_expo(prog(lt, 0.0, 0.55))
    exit_p = ease_in_out_cubic(prog(lt, 4.9, 0.5))

    # Ground shifts cleanly to archival paper #F7F5F0 for official Form 4B!
    bg = lerp_rgb(C_BG_DARK, C_PAPER, ent) if lt < 4.5 else lerp_rgb(C_PAPER, C_BG_DARK, exit_p)
    draw.rectangle([0, 0, W, H], fill=bg)

    if exit_p > 0.92:
        return

    # Official paper card
    cw, ch = 1040, 680
    cx = W / 2
    cy = lerp(620, 540, ent) - exit_p * 320
    x0, y0 = cx - cw / 2, cy - ch / 2
    draw.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=28, fill=C_PAPER_CARD, outline=C_PAPER_LINE, width=2)

    f_title = get_font("serif", 46)
    f_meta = get_font("mono", 20)
    f_lbl = get_font("semi", 24)
    f_val = get_font("sans", 24)

    draw.text((x0 + 48, y0 + 42), "Form 4B — Medical Condonation", font=f_title, fill=C_PAPER_INK)
    draw.text((x0 + 48, y0 + 104), "Ordinance ORD-2026-§4.4  ·  Roll 22BCA041  ·  Fall 2026", font=f_meta, fill=C_PAPER_SUB)
    draw.line([(x0 + 48, y0 + 148), (x0 + cw - 48, y0 + 148)], fill=C_PAPER_LINE, width=2)

    rows = [
        ("Student", "Meera Nair · BCA Semester 4"),
        ("Absence Window", "Nov 11 – Nov 18, 2026 (Viral Recovery)"),
        ("Medical Authority", "St. Jude Campus Clinic · Reg #MCI-48219"),
        ("Digital Signature", "Verified · Ready for Mentor & Dean Review"),
    ]
    for idx, (k, v) in enumerate(rows):
        ry = y0 + 178 + idx * 78
        draw.text((x0 + 48, ry), k, font=f_lbl, fill=C_PAPER_SUB)
        draw.text((x0 + 340, ry), v, font=f_val, fill=C_PAPER_INK)
        if idx < len(rows) - 1:
            draw.line([(x0 + 48, ry + 52), (x0 + cw - 48, ry + 52)], fill=(238, 234, 226), width=1)

    # Macro Slide-to-Submit Pill Track
    tx0, ty0, tw_track, th_track = x0 + 48, y0 + ch - 134, cw - 96, 86
    draw.rounded_rectangle([tx0, ty0, tx0 + tw_track, ty0 + th_track], radius=43, fill=(235, 231, 223), outline=C_PAPER_LINE, width=2)

    slide_p = ease_in_out_cubic(prog(lt, 1.0, 1.15))
    committed = lt >= 2.2
    unfurl_p = ease_out_expo(prog(lt, 2.2, 0.42)) if committed else 0.0

    pad = 7
    grip = th_track - pad * 2
    travel = tw_track - pad * 2 - grip

    if not committed:
        hx = tx0 + pad + travel * slide_p
        # Label fades as thumb slides
        if slide_p < 0.75:
            f_sl = get_font("semi", 26)
            draw_centered_text(
                draw,
                tx0 + tw_track / 2,
                ty0 + 26,
                "Slide to submit Form 4B",
                f_sl,
                lerp_rgb(C_PAPER_SUB, (235, 231, 223), slide_p / 0.75),
            )
        draw.rounded_rectangle([hx, ty0 + pad, hx + grip, ty0 + pad + grip], radius=grip / 2, fill=C_PAPER_INK)
        draw_centered_text(draw, hx + grip / 2, ty0 + 22, "→", get_font("bold", 30), C_PAPER_CARD)
    else:
        # Handle unfurls leftward to fill the entire track!
        right_edge = tx0 + tw_track - pad
        left_edge = lerp(tx0 + pad + travel, tx0 + pad, unfurl_p)
        pill_color = lerp_rgb(C_PAPER_INK, C_OCHRE_DEEP, unfurl_p)
        draw.rounded_rectangle([left_edge, ty0 + pad, right_edge, ty0 + pad + grip], radius=grip / 2, fill=pill_color)
        if unfurl_p > 0.35:
            f_done = get_font("semi", 28)
            label = "Submitted for Mentor & Dean Review"
            tw, _ = text_size(draw, label, f_done)
            start_x = tx0 + tw_track / 2 - (tw + 38) / 2
            draw_check(draw, start_x + 12, ty0 + th_track / 2, 22, C_PAPER_CARD, width=4)
            draw.text((start_x + 36, ty0 + 25), label, font=f_done, fill=C_PAPER_CARD)

    # Instant celebratory confetti burst right when committed!
    if committed:
        ct = lt - 2.2
        if 0.0 <= ct <= 1.55:
            alpha = 1.0 - prog(ct, 0.95, 0.6)
            for ox, oy, vx, vy, col, pw, ph, is_round in CONFETTI:
                px = ox + vx * ct * 0.75
                py = oy + vy * ct * 0.75 + 420 * (ct ** 2)
                c_draw = lerp_rgb(C_PAPER, col, alpha)
                if is_round:
                    draw.ellipse([px - pw / 2, py - pw / 2, px + pw / 2, py + pw / 2], fill=c_draw)
                else:
                    draw.rounded_rectangle([px - pw / 2, py - ph / 2, px + pw / 2, py + ph / 2], radius=2, fill=c_draw)

    # Crafted cursor dragging the thumb
    if 0.55 <= lt <= 2.6:
        if lt < 1.0:
            ap = ease_out_expo(prog(lt, 0.55, 0.45))
            cur_x = lerp(tx0 + 180, tx0 + pad + grip / 2, ap)
            cur_y = lerp(ty0 + 120, ty0 + th_track / 2, ap)
            draw_cursor(draw, cur_x, cur_y, press=0.0)
        elif lt < 2.2:
            cur_x = tx0 + pad + grip / 2 + travel * slide_p
            cur_y = ty0 + th_track / 2
            draw_cursor(draw, cur_x, cur_y, press=1.0)
        else:
            ap = ease_out_expo(prog(lt, 2.2, 0.4))
            cur_x = lerp(tx0 + tw_track - pad - grip / 2, tx0 + tw_track + 40, ap)
            cur_y = lerp(ty0 + th_track / 2, ty0 + th_track + 40, ap)
            draw_cursor(draw, cur_x, cur_y, press=0.0)


def render_beat_4(img, draw, t):
    """14.2–19.6s: Mentor Action Queue (Prof. Arjun Kumar) — One-Click Recommend."""
    lt = t - 14.2
    ent = ease_out_expo(prog(lt, 0.0, 0.65))
    exit_p = ease_in_out_cubic(prog(lt, 4.9, 0.5))
    drift = math.sin(lt * 1.1) * 4.0

    f_top = get_font("sans", 44)
    draw_centered_text(
        draw,
        W / 2,
        lerp(106, 92, ent) - exit_p * 60,
        "Mentors act in seconds — never buried in spreadsheets.",
        f_top,
        lerp_rgb(C_BG_DARK, C_INK, ent * (1.0 - exit_p)),
    )

    cw, ch = 1280, 620
    cx = W / 2
    cy = lerp(650, 565, ent) + drift
    scale = 1.0 - 0.16 * exit_p
    x0, y0 = cx - (cw * scale) / 2, cy - (ch * scale) / 2
    draw.rounded_rectangle([x0, y0, x0 + cw * scale, y0 + ch * scale], radius=28, fill=C_SURFACE, outline=C_BORDER, width=2)

    if exit_p > 0.7:
        return

    f_meta = get_font("mono", 20)
    f_h = get_font("serif", 44)
    draw.text((x0 + 44, y0 + 34), "Prof. Arjun Kumar  ·  Faculty Mentor Workspace", font=f_meta, fill=C_INK_2)
    draw.text((x0 + 44, y0 + 72), "2 mentees need a check-in today.", font=f_h, fill=C_INK)

    clicked = lt >= 2.25
    rec_p = ease_out_expo(prog(lt, 2.25, 0.55)) if clicked else 0.0

    # Row 1: Meera Nair (highlighted)
    r1x, r1y, r1w, r1h = x0 + 44, y0 + 166, cw - 88, 162
    r1_border = lerp_rgb(C_TERRACOTTA, C_OCHRE, rec_p)
    draw.rounded_rectangle([r1x, r1y, r1x + r1w, r1y + r1h], radius=20, fill=C_SURFACE_ALT, outline=r1_border, width=2)

    draw.text((r1x + 28, r1y + 26), "Meera Nair  ·  BCA Semester 4", font=get_font("semi", 28), fill=C_INK)
    draw.text((r1x + 28, r1y + 68), "Form 4B Medical Condonation received · St. Jude Clinic verified", font=get_font("sans", 22), fill=C_INK_2)
    draw.text((r1x + 28, r1y + 108), "Attendance: 62%  ·  Next sync: 2:00 PM IST", font=get_font("mono", 20), fill=C_TERRACOTTA if not clicked else C_OCHRE)

    # Action Button
    bx, by, bw, bh = r1x + r1w - 308, r1y + 48, 276, 64
    press = 1.0 if 2.15 <= lt <= 2.30 else 0.0
    btn_fill = lerp_rgb(C_INK, C_OCHRE, rec_p)
    draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=32, fill=btn_fill)
    if clicked:
        f_btn = get_font("semi", 24)
        label = "Recommended"
        tw, _ = text_size(draw, label, f_btn)
        sx = bx + bw / 2 - (tw + 30) / 2
        draw_check(draw, sx + 10, by + bh / 2, 18, C_BG_DARK, width=3)
        draw.text((sx + 28, by + 17), label, font=f_btn, fill=C_BG_DARK)
    else:
        draw_centered_text(draw, bx + bw / 2, by + 17, "Recommend to Dean", get_font("semi", 24), C_BG_DARK)

    # Row 2: Aakash Verma (secondary)
    r2x, r2y, r2w, r2h = x0 + 44, y0 + 354, cw - 88, 118
    draw.rounded_rectangle([r2x, r2y, r2x + r2w, r2y + r2h], radius=20, fill=C_SURFACE_ALT, outline=C_BORDER, width=1)
    draw.text((r2x + 28, r2y + 24), "Aakash Verma  ·  BCA Semester 4", font=get_font("semi", 25), fill=C_INK)
    draw.text((r2x + 28, r2y + 64), "71% attendance  ·  1-on-1 recovery check-in scheduled for 4:15 PM IST", font=get_font("sans", 21), fill=C_INK_2)

    # Confirmation pill sliding in cleanly after click
    if clicked:
        tp = ease_out_expo(prog(lt, 2.35, 0.55))
        ty = lerp(y0 + 530, y0 + 498, tp)
        draw.rounded_rectangle([x0 + 44, ty, x0 + cw - 44, ty + 78], radius=16, fill=(44, 39, 29), outline=C_OCHRE, width=1)
        draw.text((x0 + 72, ty + 24), "Forwarded to Dr. Sarah Jenkins (Dean) · Audit trail logged", font=get_font("semi", 23), fill=C_OCHRE)

    # Cursor glides to click Recommend
    if 1.1 <= lt <= 3.0:
        cp = ease_in_out_cubic(prog(lt, 1.1, 0.95))
        cur_x = lerp(x0 + 560, bx + bw / 2, cp)
        cur_y = lerp(y0 + 460, by + bh / 2, cp)
        draw_cursor(draw, cur_x, cur_y, press=press)


def render_beat_5(img, draw, t):
    """19.6–25.4s: Dean Cohort Treemap Spectacle (Dr. Sarah Jenkins) + Scale Readout."""
    lt = t - 19.6
    ent = ease_out_expo(prog(lt, 0.0, 0.65))
    exit_p = ease_in_out_cubic(prog(lt, 5.2, 0.6))

    f_top = get_font("sans", 44)
    draw_centered_text(
        draw,
        W / 2,
        lerp(92, 74, ent) - exit_p * 60,
        "Full institutional clarity across every school and department.",
        f_top,
        lerp_rgb(C_BG_DARK, C_INK, ent * (1.0 - exit_p)),
    )

    # Treemap bounding box
    mx0, my0, mw, mh = 160, 168, 1600, 660
    tiles = [
        # (x, y, w, h, name, pct, count, color, delay)
        (0.00, 0.00, 0.39, 0.58, "School of Computing", "86%", "12,400 students", C_TERRA_DEEP, 0.05),
        (0.402, 0.00, 0.34, 0.58, "Engineering & Systems", "81%", "11,850 students", C_OCHRE_DEEP, 0.14),
        (0.754, 0.00, 0.246, 0.58, "Business", "89%", "8,920 students", C_SLATE, 0.22),
        (0.00, 0.60, 0.54, 0.40, "Humanities & Design", "91%", "6,480 students", C_WARM_GRAY, 0.30),
        (0.552, 0.60, 0.448, 0.40, "Applied Sciences", "78%", "5,350 students", (124, 94, 36), 0.38),
    ]

    for rx, ry, rw, rh, title, pct, sub, col, delay in tiles:
        tp = ease_out_expo(prog(lt, delay, 0.65))
        if tp <= 0.01:
            continue
        tx = mx0 + rx * mw
        ty = my0 + ry * mh
        tw = rw * mw
        th = rh * mh

        # Converge cleanly toward center on exit
        cx_t = lerp(tx + tw / 2, W / 2, exit_p)
        cy_t = lerp(ty + th / 2, H / 2, exit_p)
        cur_w = tw * lerp(0.92, 1.0, tp) * (1.0 - 0.88 * exit_p)
        cur_h = th * lerp(0.92, 1.0, tp) * (1.0 - 0.88 * exit_p)

        x1, y1 = cx_t - cur_w / 2, cy_t - cur_h / 2
        draw.rounded_rectangle([x1, y1, x1 + cur_w, y1 + cur_h], radius=22, fill=lerp_rgb(C_BG_DARK, col, tp))

        if exit_p < 0.35 and cur_w > 200:
            draw.text((x1 + 30, y1 + 26), title, font=get_font("semi", 28), fill=C_INK)
            draw.text((x1 + 30, y1 + 64), sub, font=get_font("sans", 21), fill=(235, 230, 222))
            draw.text((x1 + 30, y1 + cur_h - 86), pct, font=get_font("mono", 54), fill=C_INK)

    # Bottom metrics bar (verified real benchmarks from today!)
    bar_p = ease_out_expo(prog(lt, 0.75, 0.65))
    if bar_p > 0.02 and exit_p < 0.7:
        by = lerp(910, 882, bar_p) + exit_p * 80
        stats = [
            ("45,000+", "Students ready"),
            ("34 / 34", "Policy checks passed"),
            ("3 ms", "Median response"),
            ("0.00%", "Errors at 1,000 VUs"),
        ]
        col_w = mw / 4.0
        for i, (num, lbl) in enumerate(stats):
            sx = mx0 + i * col_w + col_w / 2
            draw_centered_text(draw, sx, by, num, get_font("mono", 38), lerp_rgb(C_BG_DARK, C_INK, bar_p * (1.0 - exit_p)))
            draw_centered_text(draw, sx, by + 48, lbl, get_font("sans", 21), lerp_rgb(C_BG_DARK, C_INK_2, bar_p * (1.0 - exit_p)))


def render_beat_6(img, draw, t):
    """25.4–30.0s: Brand Lockup — Menty M + EyeTracker + Claim + Clean Breathing Hold."""
    lt = t - 25.4
    ent = ease_out_expo(prog(lt, 0.0, 0.75))
    claim_p = ease_out_expo(prog(lt, 0.65, 0.75))
    breath = math.sin(lt * 1.3) * 2.5

    # Menty M mark + EyeTracker side-by-side lockup
    mark_size = int(round(lerp(96, 118, ent)))
    gap = lerp(24, 34, ent)
    cy = 415 + breath

    draw_menty_emblem(draw, W / 2 - mark_size / 2 - gap / 2, cy, mark_size, light_tile=True)
    draw_eyetracker(
        draw,
        W / 2 + mark_size / 2 + gap / 2,
        cy,
        mark_size,
        look_x=lerp(-0.3, 0.0, ent),
        look_y=0.0,
        blink=blink_at(lt, 2.2),
    )

    # Wordmark + Claim
    f_brand = get_font("serif", 82)
    f_claim = get_font("sans", 38)
    draw_centered_text(draw, W / 2, lerp(540, 514, ent), "Menty", f_brand, lerp_rgb(C_BG_DARK, C_INK, ent))
    if claim_p > 0.02:
        draw_centered_text(
            draw,
            W / 2,
            lerp(648, 622, claim_p),
            "Academic advising, without the blind spots.",
            f_claim,
            lerp_rgb(C_BG_DARK, C_INK_2, claim_p),
        )


def render_frame(frame_idx):
    t = frame_idx / FPS
    img = Image.new("RGB", (W, H), C_BG_DARK)
    draw = ImageDraw.Draw(img)

    if t < 3.8:
        render_beat_1(img, draw, t)
    elif t < 8.8:
        render_beat_2(img, draw, t)
    elif t < 14.2:
        render_beat_3(img, draw, t)
    elif t < 19.6:
        render_beat_4(img, draw, t)
    elif t < 25.4:
        render_beat_5(img, draw, t)
    else:
        render_beat_6(img, draw, t)

    return img


# ---------------------------------------------------------------------------
# Synthesized Warm Minimalist Ambient Score + Quiet Dry UI Clicks (48 kHz)
# ---------------------------------------------------------------------------
def build_audio(wav_path):
    sr = 48000
    n = int(DURATION * sr)
    ts = np.arange(n, dtype=np.float64) / sr
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    # Warm minimalist electric-piano / pad progression (no bells/chimes!)
    chords = [
        (0.0, 5.0, [130.81, 196.00, 246.94, 293.66]),   # Cmaj9
        (5.0, 9.0, [110.00, 164.81, 220.00, 261.63]),   # Am7
        (9.0, 14.2, [174.61, 220.00, 261.63, 329.63]),  # Fmaj7 (bright paper shift)
        (14.2, 19.6, [146.83, 220.00, 261.63, 329.63]), # Dm9
        (19.6, 25.4, [130.81, 196.00, 261.63, 329.63]), # Cmaj7 lift
        (25.4, 30.0, [130.81, 196.00, 246.94, 329.63]), # Cmaj9 resolve & ring out
    ]

    for start, end, freqs in chords:
        i0 = int(start * sr)
        i1 = min(n, int((end + 0.8) * sr))
        seg_t = ts[i0:i1] - start
        dur = end - start
        env = np.minimum(1.0, seg_t / 0.35) * np.exp(-np.maximum(0.0, seg_t - dur) * 2.6)
        if end >= 29.5:
            env *= np.clip((30.0 - ts[i0:i1]) / 1.8, 0.0, 1.0)
        pad = np.zeros_like(seg_t)
        for k, f in enumerate(freqs):
            pad += (0.28 / (1 + k * 0.25)) * np.sin(2.0 * math.pi * f * seg_t)
            pad += 0.05 * np.sin(2.0 * math.pi * f * 2.0 * seg_t)
        left[i0:i1] += pad * env * 0.30
        right[i0:i1] += pad * env * 0.30

    # Gentle soft sub-pulse at 100 BPM (0.6s) during beats 2–5
    beat_interval = 0.6
    bt = 3.8
    while bt < 25.2:
        i0 = int(bt * sr)
        length = int(0.18 * sr)
        i1 = min(n, i0 + length)
        st_t = np.arange(i1 - i0) / sr
        kick_freq = 72.0 * np.exp(-st_t * 16.0) + 46.0
        pulse = np.sin(2.0 * math.pi * np.cumsum(kick_freq) / sr) * np.exp(-st_t * 18.0) * 0.16
        left[i0:i1] += pulse
        right[i0:i1] += pulse
        bt += beat_interval

    # Quiet dry tactile clicks on exact visual UI impacts (never on the ending!)
    for click_t in [5.95, 11.0, 16.45]:
        i0 = int(click_t * sr)
        length = int(0.025 * sr)
        i1 = min(n, i0 + length)
        ct = np.arange(i1 - i0) / sr
        click = np.sin(2.0 * math.pi * 680.0 * ct) * np.exp(-ct * 160.0) * 0.18
        left[i0:i1] += click
        right[i0:i1] += click

    # Soft normalize to -14 LUFS headroom
    peak = max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6)
    gain = min(0.75 / peak, 1.0)
    pcm = np.stack([left * gain, right * gain], axis=1)
    pcm16 = np.clip(pcm * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    print(f"[cinetic] Using FFmpeg: {ffmpeg_exe}")
    print(f"[cinetic] Synthesizing score -> {OUT_WAV}")
    build_audio(OUT_WAV)

    cmd = [
        ffmpeg_exe,
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{W}x{H}",
        "-pix_fmt", "rgb24",
        "-r", str(FPS),
        "-i", "-",
        "-i", str(OUT_WAV),
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "17",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        str(OUT_MP4),
    ]

    print(f"[cinetic] Rendering {TOTAL_FRAMES} frames ({DURATION}s @ {FPS}fps, {W}x{H})...")
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    # Also save a 6-frame contact sheet (one hero frame per beat) for visual inspection!
    sample_frames = {45, 210, 345, 510, 675, 840}
    thumbs = []

    for f in range(TOTAL_FRAMES):
        img = render_frame(f)
        proc.stdin.write(img.tobytes())
        if f in sample_frames:
            thumbs.append(img.resize((640, 360), Image.Resampling.LANCZOS))
        if (f + 1) % 150 == 0 or f == TOTAL_FRAMES - 1:
            print(f"  rendered {f + 1}/{TOTAL_FRAMES} frames")

    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        sys.exit(f"[cinetic] FFmpeg failed with exit code {ret}")

    # Compose 3x2 contact sheet
    if thumbs:
        sheet = Image.new("RGB", (640 * 3, 360 * 2), C_BG_DARK)
        for idx, th in enumerate(thumbs[:6]):
            sheet.paste(th, ((idx % 3) * 640, (idx // 3) * 360))
        sheet.save(OUT_SHEET)
        print(f"[cinetic] Contact sheet -> {OUT_SHEET}")

    size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"[cinetic] DONE -> {OUT_MP4} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
