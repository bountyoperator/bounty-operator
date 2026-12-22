"""Pack the rendered vault film and the stills for the site.

    python scripts/build-film.py <folder of the renders>

The folder holds film/0001.png and on, day.png, inside.png, joint.png and
closed-night.png, as rendered from the Blender scene. Where the parts move fast
there are pictures in between: film/0046.500.png is half way from 46 to 47, and
a name that ends in w is for the wide film only, because a phone does not see
what moves there. The scene and the renders are not in the repository.

Writes web/public/film/vault-wide-N.bin and vault-tall-N.bin, and the stills
web/public/art/vault-*.webp. A pack is a count, then the place and the length of
each picture, then the pictures (WebP). All numbers are little-endian uint32,
and a place is in thousandths of a frame, from 0. Pack 0 holds every eighth
picture, and every 24th of the film comes first in it: a picture can be shown as
soon as it has arrived, so nine of them already cover the whole film. The
pictures in between come last. web/public/js/vault.mjs reads them.
"""
import io
import struct
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'web' / 'public'
PACK = 40
# Shown across a whole window: a picture is a little wider than a common screen, so it is never enlarged there.
WIDE = 2240
TALL = 1440


def tall(image, height):
    """The middle of a picture, for a phone held upright."""
    width = round(image.height * 0.58)
    left = (image.width - width) // 2
    middle = image.crop((left, 0, left + width, image.height))
    return middle if middle.height <= height else middle.resize((round(height * 0.58), height), Image.LANCZOS)


def fit(image, width):
    """Never larger than it was rendered."""
    return image if image.width <= width else image.resize((width, round(width * image.height / image.width)), Image.LANCZOS)


def webp(image, quality):
    out = io.BytesIO()
    image.save(out, 'WEBP', quality=quality, method=6)
    return out.getvalue()


def order(places):
    """The places of the film in packs. Each pack makes the whole film smoother: every eighth, fourth, second frame, all of them."""
    whole = [p for p in places if p % 1000 == 0]
    first = [p for p in whole if p % 8000 == 0 or p == whole[-1]]
    first.sort(key=lambda p: (p % 24000 != 0 and p != whole[-1], p))
    rest = sorted((p for p in whole if p not in first), key=lambda p: (0 if p % 4000 == 0 else 1 if p % 2000 == 0 else 2, p))
    rest += sorted(p for p in places if p % 1000)
    return [first] + [rest[i:i + PACK] for i in range(0, len(rest), PACK)]


def main(folder):
    frames = sorted((folder / 'film').glob('*.png'))
    if not frames:
        raise SystemExit(f'No pictures in {folder / "film"}')
    (ROOT / 'film').mkdir(exist_ok=True)
    (ROOT / 'art').mkdir(exist_ok=True)

    def both(path):
        """The place of a picture, and the picture in both shapes. The film rests on whole frames only, so the others are packed smaller."""
        place = round((float(path.stem.rstrip('w')) - 1) * 1000)
        less = 8 if place % 1000 else 0
        with Image.open(path) as image:
            image = image.convert('RGB')
            return place, webp(fit(image, WIDE), 86 - less), None if path.stem.endswith('w') else webp(tall(image, TALL), 84 - less)

    with ThreadPoolExecutor(8) as pool:
        made = list(pool.map(both, frames))
    for old in (ROOT / 'film').glob('vault-*.bin'):
        old.unlink()
    for side, name in enumerate(('wide', 'tall'), 1):
        film = {each[0]: each[side] for each in made if each[side]}
        total = 0
        for index, group in enumerate(order(sorted(film))):
            head = struct.pack('<I', len(group)) + b''.join(struct.pack('<II', place, len(film[place])) for place in group)
            body = head + b''.join(film[place] for place in group)
            (ROOT / 'film' / f'vault-{name}-{index}.bin').write_bytes(body)
            total += len(body)
        print(f'{name}: {len(film)} pictures, {total / 1e6:.1f} MB')

    for name in ('day', 'inside', 'joint', 'closed-night'):
        with Image.open(folder / f'{name}.png') as image:
            image = image.convert('RGB')
            (ROOT / 'art' / f'vault-{name}.webp').write_bytes(webp(image, 90))
            (ROOT / 'art' / f'vault-{name}-tall.webp').write_bytes(webp(tall(image, TALL), 88))
            print(name, image.size)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
