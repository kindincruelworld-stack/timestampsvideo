#!/usr/bin/env python3
"""Render a Timestamp Studio preset JSON to MP4 (hard-cut, no audio). Needs: pip install pillow; ffmpeg on PATH."""
import argparse, json, re, subprocess
from datetime import datetime
from PIL import Image, ImageDraw, ImageFont

RATIO = {"9:16": (1080, 1920), "16:9": (1920, 1080), "1:1": (1080, 1080), "4:5": (1080, 1350)}
EASE = {"linear": lambda x: x, "in": lambda x: x**3, "out": lambda x: 1-(1-x)**3,
        "inout": lambda x: 4*x**3 if x < .5 else 1-(-2*x+2)**3/2,
        "expo": lambda x: x if x in (0, 1) else (2**(20*x-10)/2 if x < .5 else (2-2**(-20*x+10))/2)}

def fmt(d, tpl, upper):
    h, n = d.hour, d.day
    ordn = "th" if 11 <= n % 100 <= 13 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    m = {"YYYY": d.year, "YY": f"{d.year%100:02}", "MMMM": d.strftime("%B"), "MMM": d.strftime("%b"), "MM": f"{d.month:02}",
         "DD": f"{n:02}", "D": n, "Do": f"{n}{ordn}", "dddd": d.strftime("%A"), "ddd": d.strftime("%a"), "HH": f"{h:02}",
         "hh": f"{h%12 or 12:02}", "mm": f"{d.minute:02}", "ss": f"{d.second:02}", "ms": f"{d.microsecond//1000:03}",
         "A": "AM" if h < 12 else "PM", "DOY": d.timetuple().tm_yday}
    s = re.sub(r"\{(\w+)\}", lambda k: str(m.get(k.group(1), k.group(0))), tpl).replace("\\n", "\n")
    return s.upper() if upper else s

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("preset"); ap.add_argument("-o", "--out", default="out.mp4"); ap.add_argument("--font", default=None)
    ap.add_argument("--fps", type=int, default=60)
    a = ap.parse_args()
    S = json.load(open(a.preset, encoding="utf-8"))
    W, H = RATIO[S.get("ratio", "9:16")]
    fs = int(S["size"] * min(W, H) / 1080)
    font = ImageFont.truetype(a.font, fs) if a.font else ImageFont.load_default(fs)
    t0, t1 = datetime.fromisoformat(S["start"]), datetime.fromisoformat(S["end"])
    dur, hs, he, N = S["dur"], S["hs"], S["he"], int(S["dur"] * a.fps)
    ff = subprocess.Popen(["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(a.fps), "-i", "-",
                           "-c:v", "libx264", "-crf", "12", "-preset", "slow", "-pix_fmt", "yuv420p", a.out], stdin=subprocess.PIPE)
    digit_w = max(font.getlength(c) for c in "0123456789")
    for i in range(N):
        t = i / a.fps
        p = 0 if t <= hs else 1 if t >= dur-he else EASE[S["ease"]]((t-hs)/max(.001, dur-hs-he))
        txt = fmt(t0 + (t1-t0)*p, S["tpl"], S.get("upper"))
        img = Image.new("RGB", (W, H), S["bg"]); dr = ImageDraw.Draw(img)
        lines = txt.split("\n")
        for li, ln in enumerate(lines):
            w = [digit_w if c.isdigit() else font.getlength(c) for c in ln]
            x, y = (W-sum(w))/2, H/2 + (li-(len(lines)-1)/2)*fs*S.get("lh", 1.2)
            for c, cw in zip(ln, w):
                dr.text((x+cw/2, y), c, font=font, fill=S["color"], anchor="mm"); x += cw
        ff.stdin.write(img.tobytes())
    ff.stdin.close(); ff.wait()

if __name__ == "__main__":
    main()
