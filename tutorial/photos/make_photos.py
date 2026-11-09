# Makes the maker photos of the course (tutorial/photos/*.webp) from the makers' own data sheets and catalogues, saved
# with their links in Documents/Mechanical Design References/Web pages (note PneuLab_maker_photos_2026-11-09.md there).
# Each photo is the product picture the PDF embeds, taken out at its own resolution, put on white, trimmed and made WebP.
# Run once when a photo changes: python tutorial/photos/make_photos.py   (needs PyMuPDF and Pillow); build.js inlines the .webp
import io, os
import fitz
from PIL import Image, ImageChops

KB = os.path.join(os.path.expanduser("~"), "Documents", "Mechanical Design References", "Web pages")
OUT = os.path.dirname(os.path.abspath(__file__))
MAXW = 900           # shown at up to about 420 px wide, so twice that for sharp screens
# name: (PDF in the KB, page, width and height of the embedded picture)
PHOTOS = {
    "service_ms6lfr": ("Festo_MS6-LFR_526490_datasheet_2026-11-09.pdf", 1, 260, 366),
    "cyl_dsbc125": ("Festo_DSBC-125-320_8165674_datasheet_2026-11-09.pdf", 1, 488, 339),
    "terminal_vtug": ("Festo_VUVG-VTUG-F1A_catalogue_2025-09_2026-11-09.pdf", 1, 1595, 1264),
    "roller_vmef": ("Festo_VMEF_catalogue_2025-10_2026-11-09.pdf", 1, 423, 1063),
    "gripper_dhps16": ("Festo_DHPS-16-A_1254043_datasheet_2026-11-09.pdf", 1, 192, 366),
    "cup_spb1": ("Schmalz_SPB1-80_10.01.06.03071_datasheet_2026-11-09.pdf", 1, 600, 400),
}


def picture(pdf, page, w, h):
    doc = fitz.open(os.path.join(KB, pdf))
    for img in doc[page - 1].get_images(full=True):
        x = doc.extract_image(img[0])
        if (x["width"], x["height"]) == (w, h) and x["colorspace"] >= 3:
            pix = fitz.Pixmap(doc, img[0])
            if pix.alpha:
                pix = fitz.Pixmap(pix, 0)
            if pix.colorspace.n != 3:                   # the catalogue pictures are CMYK
                pix = fitz.Pixmap(fitz.csRGB, pix)
            return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    raise SystemExit("no %dx%d colour picture on page %d of %s" % (w, h, page, pdf))


def trim(im, pad=12):
    # cut the white border down to a small even margin (anything lighter than 245 counts as white)
    bg = Image.new("RGB", im.size, (255, 255, 255))
    diff = ImageChops.difference(im, bg).convert("L").point(lambda v: 255 if v > 10 else 0)
    box = diff.getbbox()
    if not box:
        return im
    l, t, r, b = box
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


if __name__ == "__main__":
    for name, (pdf, page, w, h) in PHOTOS.items():
        im = trim(picture(pdf, page, w, h))
        if im.width > MAXW:
            im = im.resize((MAXW, round(im.height * MAXW / im.width)), Image.LANCZOS)
        f = os.path.join(OUT, name + ".webp")
        im.save(f, "WEBP", quality=82, method=6)
        print("%-16s %4d x %-4d %6.1f KB  from %s p. %d" % (name, im.width, im.height, os.path.getsize(f) / 1000, pdf, page))
