# -*- coding: utf-8 -*-
"""English article version: continuous prose with inline figures."""

import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

INK = RGBColor(0x11, 0x18, 0x27)
GRAY = RGBColor(0x55, 0x5B, 0x66)
BODY = "Times New Roman"
HEAD = "Georgia"
HERE = os.path.dirname(os.path.abspath(__file__))
SHOT = os.path.join(HERE, "shots")
OUT = os.path.join(HERE, "Arduino_Learning_Environment_Article_EN.docx")

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(2.5)
sec.top_margin = Cm(2.3)
sec.bottom_margin = Cm(2.2)

normal = doc.styles["Normal"]
normal.font.name = BODY
normal.font.size = Pt(10.5)
normal.element.rPr.rFonts.set(qn("w:eastAsia"), BODY)
normal.paragraph_format.space_after = Pt(6)


def fonts(run, name):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def title(text, size=18):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.2
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.bold = True
    r.font.color.rgb = INK
    fonts(r, HEAD)


def subtitle(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.3
    r = p.add_run(text)
    r.font.size = Pt(11.5)
    r.italic = True
    r.font.color.rgb = GRAY
    fonts(r, HEAD)


def meta(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(14)
    r = p.add_run(text)
    r.font.size = Pt(9)
    r.font.color.rgb = GRAY
    fonts(r, BODY)


def rule():
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(12)
    pPr = p._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    b.set(qn("w:val"), "single"); b.set(qn("w:sz"), "4")
    b.set(qn("w:space"), "1"); b.set(qn("w:color"), "C9CDD4")
    bdr.append(b); pPr.append(bdr)


def h2(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.font.size = Pt(11.5)
    r.bold = True
    r.font.color.rgb = INK
    fonts(r, HEAD)


def body(text, size=10.5, indent=False):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.line_spacing = 1.42
    pf.space_after = Pt(6)
    if indent:
        pf.first_line_indent = Cm(0.7)
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.color.rgb = INK
    fonts(r, BODY)


def abstract(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.left_indent = Cm(0.7); pf.right_indent = Cm(0.7)
    pf.space_before = Pt(2); pf.space_after = Pt(12)
    pf.line_spacing = 1.38
    h = p.add_run("Abstract. ")
    h.bold = True
    h.font.size = Pt(9)
    h.font.color.rgb = GRAY
    fonts(h, HEAD)
    r = p.add_run(text)
    r.font.size = Pt(9)
    r.font.color.rgb = GRAY
    fonts(r, BODY)


def figure(name, width_cm, no, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(os.path.join(SHOT, name), width=Cm(width_cm))

    c = doc.add_paragraph()
    c.alignment = WD_ALIGN_PARAGRAPH.CENTER
    c.paragraph_format.space_after = Pt(10)
    c.paragraph_format.line_spacing = 1.2
    r1 = c.add_run("Figure %d. " % no)
    r1.font.size = Pt(8.5); r1.bold = True; r1.font.color.rgb = GRAY
    fonts(r1, HEAD)
    r2 = c.add_run(caption)
    r2.font.size = Pt(8.5); r2.font.color.rgb = GRAY
    fonts(r2, BODY)


def figure_pair(items):
    """两图并排，各自带编号与说明。"""
    t = doc.add_table(rows=1, cols=2)
    t.autofit = False
    for cell, (name, no, caption, w) in zip(t.rows[0].cells, items):
        cell.width = Cm(8.0)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(3)
        p.add_run().add_picture(os.path.join(SHOT, name), width=Cm(w))
        c = cell.add_paragraph()
        c.alignment = WD_ALIGN_PARAGRAPH.CENTER
        c.paragraph_format.space_after = Pt(10)
        c.paragraph_format.line_spacing = 1.15
        r1 = c.add_run("Figure %d. " % no)
        r1.font.size = Pt(8.5); r1.bold = True; r1.font.color.rgb = GRAY
        fonts(r1, HEAD)
        r2 = c.add_run(caption)
        r2.font.size = Pt(8.5); r2.font.color.rgb = GRAY
        fonts(r2, BODY)


fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = fp.add_run("")
run.font.size = Pt(8.5)
fonts(run, BODY)
fld = OxmlElement("w:fldSimple")
fld.set(qn("w:instr"), "PAGE")
run._r.addnext(fld)

title("Linking Every Line of Code to the Wire It Drives")
subtitle("A three-pane learning environment for Arduino beginners")
meta("Individual project  ·  December 2026")
rule()

abstract(
    "Introductory Arduino material separates wiring from code: the circuit appears in a diagram, "
    "the program in a listing, and nothing connects the two. When a build fails, the learner cannot tell "
    "whether the fault lies in the wire or in the line. This article describes a three-pane learning "
    "environment built on a single binding table that maps each step to its circuit elements and its "
    "lines of code, so that any step becomes visible on both sides at once. I set out three design "
    "constraints, document three rounds of problem-driven revision, and describe a generation path in "
    "which a model emits only a netlist while geometry is computed in code."
)

h2("1. The Problem")
body(
    "Almost every Arduino tutorial is organised the same way: a wiring diagram first, then a complete "
    "program, with a few sentences in between explaining that a resistor goes in series with the LED. "
    "The reader follows along. If the light comes on, the tutorial ends; if it does not, the tutorial "
    "has nothing further to say."
)
body(
    "The gap is not one of content but of information structure. A wiring diagram is static: it cannot "
    "answer which wire the line I just edited affects. A program listing is linear: it cannot answer "
    "which component on the diagram a given line belongs to. With no edge between the two, the learner "
    "can only test whole builds at a time, pulling every jumper out or reverting the code and flashing again."
)
body(
    "Hence the design question behind this project: if any line of code and any wire could point at each "
    "other, could a learner localise an error to a specific step without hardware at hand?"
)
body(
    "That question produced three constraints which governed nearly every decision that followed. First, "
    "consistency has to be checkable by machine rather than judged by eye. Second, the whole flow must "
    "work without a board, or the feedback loop stays as slow as before. Third, the interface has to "
    "behave like a tool rather than a product landing page, because it is consulted repeatedly rather than admired once."
)

h2("2. Design Argument: Making Consistency Structural")
body(
    "The system takes the form of three screens: stating a requirement, reviewing the plan and parts, "
    "and the three-pane build view. What actually holds it together, however, is not the screens but the "
    "binding table they share. Each row records one step together with the circuit element ids and the "
    "code lines it owns. Any highlight in any pane is a projection of that table."
)
body(
    "The decisive choice concerns where state lives. The panes do not each keep a current selection; the "
    "application holds exactly one active step. Synchronisation therefore never happens as an operation, "
    "and consequently cannot fail: consistency is not the result of keeping views aligned, it is a "
    "property the structure cannot violate. (Figure 1)"
)
figure("hd-work.png", 14.6, 1,
       "The three-pane view with step 6 selected: the whole loop lights up, lines 6 and 7 highlight "
       "in the listing, and the step shows its line range.")

body(
    "The same data also constrains how parameters are represented. The blink interval is stored once "
    "(500) and substituted into both the step text and the code at render time, rather than being "
    "written into two places. A validation script then asserts that referenced circuit elements exist, "
    "that no line of code is claimed by two steps, and that parameter values do not appear literally in "
    "text. Across the three templates the data now covers 27 steps, 42 lines and 40 circuit elements, "
    "with all three assertions passing."
)
body(
    "The point of that exercise is not completeness but provability. Adding templates or components "
    "later cannot silently break the linkage, because the assertion that guards it runs on the data."
)

h2("3. Three Rounds of Revision")
body(
    "The interface changed far more than the mechanism, and each change was triggered by a specific failure."
)
body(
    "The first round concerned behaving like a tool. The early version had a large heading, a centred "
    "layout and teal applied everywhere; it looked finished, but every screen competed for attention. "
    "The fix was subtraction: remove the heading, make the primary button ink black, reserve teal for "
    "state, and reduce the corner radius to 8 pixels. The interface moved from displaying a design back "
    "to carrying a task."
)
body(
    "The second round concerned whether conversation was possible at all. The early input produced only "
    "a confirmation card and could not answer a question. Adding a conversational layer forced an "
    "explicit boundary: the model writes prose only. It may explain a principle, judge difficulty, or "
    "declare a request out of scope, but it does not generate circuits or code. That boundary is a design "
    "choice rather than a technical limit, because a wrong generated circuit costs the learner more than "
    "no circuit at all. (Figures 2 and 3)"
)
figure_pair([
    ("hd-c-chat.png", 2, "The confirmation card: plan, parameters and caveat in one place.", 7.6),
    ("hd-c-talk.png", 3, "Asking what to build returns directions, not a plan.", 7.6),
])

body(
    "The third round concerned what switching language exposed about storage. In English mode the input "
    "field and send button still read Chinese, because they had been written into the DOM once when the "
    "conversation was created, and a language switch only repainted the screens; historical card titles "
    "had likewise been stored as rendered Chinese HTML. The fix was not more translation but a change of "
    "representation: cards record a title kind and the user's original words, and are rendered fresh in "
    "the current language. Bilingual support, it turned out, costs little in vocabulary and a great deal "
    "in whether the data retains what is needed to re-render."
)

h2("4. From Templates to Generation")
body(
    "Three templates can only teach three things. Allowing a learner's actual idea to be received "
    "requires a model. But letting the model draw the circuit is the wrong division of labour: it does "
    "not know which id in the drawing is the resistor's left leg, and a wrong drawing raises no error. "
    "It simply fails silently."
)
body(
    "The split therefore follows capability. The model emits a blueprint: what connects to what as a "
    "netlist, which parts are used, what each step does, and no coordinates. Geometry is computed in "
    "code, placing parts at their real pin positions, routing wires, and emitting both the SVG and the "
    "element ids. A validator stands at the gate: pins must exist, every line of code must belong to a "
    "step, a netlist may not be empty, and a blueprint that fails any check is discarded whole. The part "
    "library is drawn from Fritzing, and thirteen parts carry the pin names declared in their own "
    "definitions, so that a relay exposes COIL1 and C1 and a diode exposes anode and cathode, giving "
    "polarity a default direction. (Figure 4)"
)
figure("hd-relay.png", 14.6, 4,
       "A relay spanning two nets: coil on one, contacts on the other. The part is drawn once; each "
       "loop connects to different pins on it.")

h2("5. Limitations")
body(
    "The validator guarantees structural coherence, not electrical correctness. It can confirm that a pin "
    "exists; it cannot confirm that the resistor should be 220 ohms rather than 10k. That judgement still "
    "rests with whoever authorises the blueprint, human or model, and it is the clearest weakness in the system."
)
body(
    "Routing is still chain-based. When a part spans several nets it can be referenced correctly but not "
    "placed sensibly, so its wires take long detours. A genuine two-dimensional router would place parts "
    "first and route afterwards, which is an order of magnitude more work than the current implementation."
)
body(
    "The larger limitation concerns evidence. This article describes mechanisms and implementation, not "
    "use. Between localising an error to a step and learning faster from it lies a controlled study that "
    "has not been run, and that is the most important thing to add next."
)

h2("Conclusion")
body(
    "One thing this project settled for me: generation is not the hard part; making what is generated "
    "checkable is. The binding table, the single stored parameter, the validator, the separation of "
    "blueprint from geometry, all point at the same move, replacing looks right with can be shown to be "
    "right. For a teaching tool that difference is not fastidiousness; it is the condition of being "
    "worth trusting."
)

doc.save(OUT)
print("saved", OUT)
d = Document(OUT)
print("paragraphs", len(d.paragraphs), "| images", len(d.inline_shapes))
