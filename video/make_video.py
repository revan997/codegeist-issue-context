#!/usr/bin/env python3
"""Render captioned demo slides + mp4. Slide 3/4 are LOCAL MOCKS (labelled
on-screen) using sample data scored by the real buildBrief() code.
Replace those scenes with a live screen recording after deployment."""
import json
import os
import subprocess
import textwrap

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "assets")
os.makedirs(ASSETS, exist_ok=True)
W, H = 1920, 1080
BG = (13, 27, 62)
CARD = (255, 255, 255)
INK = (23, 43, 77)
MUTED = (94, 108, 132)
ACCENT = (0, 101, 255)
RED = (222, 53, 11)
AMBER = (255, 153, 31)
GREEN = (0, 135, 90)

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def font(size, bold=False):
    return ImageFont.truetype(BOLD if bold else REG, size)


def wrap(draw, text, fnt, max_width):
    lines = []
    for para in text.split("\n"):
        words, line = para.split(), ""
        for word in words:
            trial = f"{line} {word}".strip()
            if draw.textlength(trial, font=fnt) <= max_width:
                line = trial
            else:
                lines.append(line)
                line = word
        lines.append(line)
    return lines


def draw_text(draw, xy, text, fnt, fill, max_width, leading=1.35):
    x, y = xy
    for line in wrap(draw, text, fnt, max_width):
        draw.text((x, y), line, font=fnt, fill=fill)
        y += int(fnt.size * leading)
    return y


def slide(title, caption):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([0, H - 190, W, H], fill=(5, 12, 32))
    draw_text(d, (90, H - 160), caption, font(40), (255, 255, 255), W - 180, 1.3)
    if title:
        draw_text(d, (90, 70), title, font(64, True), (255, 255, 255), W - 180)
    return img, d


def bullets(d, items, y=230, size=42, color=(220, 230, 250)):
    for item in items:
        d.ellipse([100, y + 16, 122, y + 38], fill=ACCENT)
        y = draw_text(d, (150, y), item, font(size), color, W - 260) + 26
    return y


brief = json.load(open(os.path.join(ASSETS, "sample-brief.json")))
slides = []  # (image, seconds)

# 1 — Title
img, d = slide("", "Issue Context Brief for Jira — a Forge app built for Codegeist 2026.")
draw_text(d, (90, 300), "Issue Context Brief", font(110, True), (255, 255, 255), W - 180)
draw_text(d, (90, 450), "for Jira", font(110, True), (120, 180, 255), W - 180)
draw_text(d, (90, 640), "One panel that tells you, in five seconds, whether an issue needs you — and why.",
          font(44), (220, 230, 250), W - 180)
slides.append((img, 14))

# 2 — Problem
img, d = slide("The problem", "Opening an issue means hunting through status, dates, links and comments to answer one question: does this need me now?")
bullets(d, [
    "Deadline risk is scattered: due date here, blockers there, last comment somewhere else.",
    "Stale, unassigned or blocked work is invisible until it is already late.",
    "AI summaries cost money and can hallucinate. The signals are already in Jira.",
])
slides.append((img, 20))

# 3 — Panel mock
img, d = slide("The panel (local mock, sample data)",
               "The panel shows an attention score, the single next step, and the facts behind it. This slide is a local mock with sample data, scored by the real code.")
d.rounded_rectangle([420, 190, 1500, 850], 24, fill=CARD)
y = 230
y = draw_text(d, (480, y), f"Attention score: {brief['attention']['score']}/100   [{brief['attention']['level']}]",
              font(48, True), RED, 960) + 8
d.rounded_rectangle([480, y, 1440, y + 26], 13, fill=(223, 225, 230))
d.rounded_rectangle([480, y, 480 + int(960 * brief['attention']['score'] / 100), y + 26], 13, fill=RED)
y += 56
y = draw_text(d, (480, y), brief["nextStep"], font(40, True), INK, 960) + 18
rows = [
    ("Issue", f"{brief['key']} · {brief['issueType']} · {brief['project']}"),
    ("Status", brief["status"]),
    ("Assignee", brief["assignee"] or "Unassigned"),
    ("Priority", brief["priority"]),
    ("Due date", f"{brief['dueDate']} ({abs(brief['dueInDays'])}d overdue)"),
    ("Last update", f"{brief['updatedDaysAgo']} day(s) ago"),
    ("Subtasks", f"{brief['subtasks']['open']} open / {brief['subtasks']['total']} total"),
]
for label, value in rows:
    d.text((480, y), f"{label}:", font=font(38, True), fill=MUTED)
    d.text((760, y), value, font=font(38), fill=INK)
    y += 56
slides.append((img, 26))

# 4 — Why this score
img, d = slide("Every point is explained",
               "No black box. Each point names the exact signal, and the latest comment is quoted so you can judge for yourself.")
y = 220
for reason in brief["attention"]["reasons"]:
    d.text((150, y), f"+{reason['points']}", font=font(44, True), fill=AMBER)
    y = draw_text(d, (300, y), reason["label"], font(44), (255, 255, 255), W - 420) + 18
y += 10
lc = brief["lastComment"]
draw_text(d, (150, y), f"Latest comment — {lc['author']}, {lc['daysAgo']} days ago: “{lc['excerpt']}”",
          font(38), (180, 200, 230), W - 300)
slides.append((img, 24))

# 5 — How it works
img, d = slide("How it works", "Forge UI Kit panel, a resolver calling the Jira REST API as the viewing user, and deterministic scoring. No paid LLM, no data leaves Atlassian.")
bullets(d, [
    "jira:issuePanel module + Forge UI Kit (render: native).",
    "Resolver reads the issue and latest comment via @forge/api, as the viewing user.",
    "Only one scope: read:jira-work. Nothing is stored, nothing is sent anywhere.",
    "Scoring is plain, unit-tested code — overdue, blocked, unassigned, stale, priority.",
])
slides.append((img, 24))

# 6 — Testing / close
img, d = slide("Try it in two minutes", "Install from the link on the submission page, open any Jira issue, and open the Issue Context Brief panel. Thank you!")
bullets(d, [
    "1. Open the installation link as a Jira site admin and install.",
    "2. Open any issue — try one overdue, unassigned or blocked.",
    "3. Open the “Issue Context Brief” panel on the right side of the issue.",
    "4. Change the due date or assignee, hit Refresh brief, watch the score move.",
])
slides.append((img, 22))

paths = []
for i, (img, seconds) in enumerate(slides, 1):
    path = os.path.join(ASSETS, f"slide-{i}.png")
    img.save(path)
    paths.append((path, seconds))
    print(path, seconds, "s")

concat = os.path.join(ASSETS, "concat.txt")
with open(concat, "w") as fh:
    for path, seconds in paths:
        fh.write(f"file '{path}'\nduration {seconds}\n")
    fh.write(f"file '{paths[-1][0]}'\n")

out = os.path.join(HERE, "issue-context-brief-demo.mp4")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat,
    "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium",
    "-crf", "20", "-t", str(sum(sec for _, sec in paths)),
    "-movflags", "+faststart", out,
], check=True, capture_output=True, text=True)
probe = subprocess.run(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration,size",
     "-of", "default=noprint_wrappers=1", out],
    capture_output=True, text=True)
print(out)
print(probe.stdout)
