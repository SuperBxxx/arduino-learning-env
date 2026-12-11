# -*- coding: utf-8 -*-
"""从 DOCX 生成 HTML 文章，再交给浏览器打印 PDF（图片保持原像素，不被降采样）。"""

import os, re
from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "Arduino_Learning_Environment_Article_EN.docx")
OUT = os.path.join(HERE, "article_en.html")

doc = Document(SRC)
BLIP = "{http://schemas.openxmlformats.org/drawingml/2006/main}blip"
EMBED = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
EXTENT = "{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}extent"

state = {"n": 0, "html": []}


def picture(p):
    """返回 (图片在文档中的宽度 cm) 并把图片落盘。"""
    ids = [b.get(EMBED) for b in p._p.iter(BLIP)]
    if not ids:
        return None
    part = doc.part.related_parts[ids[0]]
    name = "auto-%02d.png" % state["n"]
    state["n"] += 1
    with open(os.path.join(HERE, "shots", name), "wb") as f:
        f.write(part.blob)
    w = 14.6
    for e in p._p.iter(EXTENT):
        if e.get("cx"):
            w = int(e.get("cx")) / 360000.0
            break
    return name, w


def emit(p):
    text = p.text.strip()
    pic = picture(p)

    if pic:
        name, w = pic
        state["html"].append('<figure><img src="shots/%s" style="width:%.2fcm">' % (name, w))
        return

    if not text:
        return

    first = p.runs[0] if p.runs else None
    size = first.font.size.pt if (first and first.font.size) else 10.5
    bold = bool(first and first.bold)
    italic = bool(first and first.italic)

    if text.startswith("Figure "):
        no, cap = text.split(".", 1)
        state["html"].append("<figcaption><b>%s.</b>%s</figcaption></figure>" % (no, cap))
    elif size >= 17:
        state["html"].append("<h1>%s</h1>" % text)
    elif size >= 11.5 and bold:
        state["html"].append("<h2>%s</h2>" % text)
    elif italic and size > 10.5:
        state["html"].append('<p class="sub">%s</p>' % text)
    elif text.startswith("Abstract."):
        state["html"].append('<p class="abs">%s</p>' % text)
    elif re.match(r"^Individual project", text):
        state["html"].append('<p class="meta">%s</p>' % text)
    else:
        state["html"].append("<p>%s</p>" % text)


for child in doc.element.body.iterchildren():
    tag = child.tag.split("}")[-1]
    if tag == "p":
        emit(Paragraph(child, doc))
    elif tag == "tbl":
        table = Table(child, doc)
        cells = []
        for cell in table.rows[0].cells:
            buf = []
            for p in cell.paragraphs:
                saved = state["html"], state["n"]
                state["html"] = []
                emit(p)
                buf += state["html"]
                state["html"] = saved[0]
                state["n"] = state["n"]
            cells.append("".join(buf))
        state["html"].append('<div class="pair">%s</div>' % "".join(cells))

css = """
@page { size: A4; margin: 2.5cm 2.5cm 2.2cm; }
* { box-sizing: border-box; }
body { font-family: "Times New Roman", serif; font-size: 10.5pt; line-height: 1.42;
       color: #111827; margin: 0; -webkit-print-color-adjust: exact; }
h1 { font-family: Georgia, serif; font-size: 18pt; text-align: center; margin: 0 0 2mm; line-height: 1.2; }
p.sub { font-family: Georgia, serif; font-size: 11.5pt; font-style: italic; color: #555B66;
        text-align: center; margin: 0 0 2mm; }
p.meta { font-size: 9pt; color: #555B66; text-align: center; margin: 0 0 6mm; }
p.abs { font-size: 9pt; color: #555B66; line-height: 1.38; margin: 0 7mm 8mm; text-align: justify; }
h2 { font-family: Georgia, serif; font-size: 11.5pt; margin: 6mm 0 2mm; page-break-after: avoid; }
p { margin: 0 0 2.2mm; text-align: justify; }
figure { margin: 4mm 0; text-align: center; page-break-inside: avoid; }
figure img { max-width: 100%; }
figcaption { font-size: 8.5pt; color: #555B66; line-height: 1.25; margin: 1.5mm 0 0; }
.pair { display: flex; gap: 6mm; page-break-inside: avoid; margin: 4mm 0; }
.pair figure { flex: 1; margin: 0; }
"""

page = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Linking Every Line of Code to the Wire It Drives</title>
<style>%s</style></head><body>
%s
</body></html>""" % (css, "\n".join(state["html"]))

open(OUT, "w", encoding="utf-8").write(page)
print("wrote", OUT, "images", state["n"], "blocks", len(state["html"]))
