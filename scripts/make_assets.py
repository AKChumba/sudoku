"""Generates the original Kitocha Sudoku icon, splash art and sound effects.

Run with `npm run assets`. Requires Pillow.
The mark is a 3x3 Sudoku box whose filled cells spell a K.
"""
import math
import struct
import wave
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "assets" / "images"
SOUNDS = ROOT / "assets" / "sounds"

TEAL = (15, 94, 90, 255)
PAPER = (246, 241, 231, 255)
MARIGOLD = (233, 162, 59, 255)
FAINT = (246, 241, 231, 46)
K_CELLS = {(0, 0), (0, 1), (0, 2), (2, 0), (1, 1), (2, 2)}  # (column, row)
SCALE = 4


def mark(size, box, filled, joint, empty, background=None):
    """Draws the K mark, `box` wide, centred on a `size` canvas."""
    big = size * SCALE
    image = Image.new("RGBA", (big, big), background or (0, 0, 0, 0))
    layer = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    width = box * SCALE
    gap = width * 0.055
    cell = (width - 2 * gap) / 3
    origin = (big - width) / 2
    for col in range(3):
        for row in range(3):
            x = origin + col * (cell + gap)
            y = origin + row * (cell + gap)
            colour = empty if (col, row) not in K_CELLS else joint if (col, row) == (1, 1) else filled
            if colour:
                draw.rounded_rectangle([x, y, x + cell, y + cell], radius=cell * 0.24, fill=colour)
    image.alpha_composite(layer)
    return image.resize((size, size), Image.LANCZOS)


def tone(name, notes, volume=0.35):
    rate = 22050
    samples = []
    for freq, seconds in notes:
        count = int(rate * seconds)
        for i in range(count):
            envelope = min(1, i / 110) * (1 - i / count) ** 2.2
            t = i / rate
            value = math.sin(2 * math.pi * freq * t) + 0.25 * math.sin(4 * math.pi * freq * t)
            samples.append(int(32767 * volume * envelope * value / 1.25))
    with wave.open(str(SOUNDS / name), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes(struct.pack(f"<{len(samples)}h", *samples))


def main():
    IMAGES.mkdir(parents=True, exist_ok=True)
    SOUNDS.mkdir(parents=True, exist_ok=True)
    mark(1024, 640, PAPER, MARIGOLD, FAINT, TEAL).convert("RGB").save(IMAGES / "icon.png")
    # Adaptive icon: the mark stays inside the central safe zone.
    mark(1024, 500, PAPER, MARIGOLD, FAINT).save(IMAGES / "adaptive-foreground.png")
    mark(1024, 500, PAPER, PAPER, None).save(IMAGES / "adaptive-monochrome.png")
    mark(1024, 620, TEAL, MARIGOLD, (15, 94, 90, 30)).save(IMAGES / "splash.png")
    mark(1024, 620, PAPER, MARIGOLD, FAINT).save(IMAGES / "splash-dark.png")

    store = ROOT / "store"
    store.mkdir(exist_ok=True)
    mark(512, 320, PAPER, MARIGOLD, FAINT, TEAL).convert("RGB").save(store / "play-icon-512.png")

    tone("tap.wav", [(660, 0.07)])
    tone("note.wav", [(990, 0.045)], 0.22)
    tone("error.wav", [(220, 0.11), (175, 0.16)])
    tone("win.wav", [(523, 0.12), (659, 0.12), (784, 0.12), (1047, 0.42)])


if __name__ == "__main__":
    main()
