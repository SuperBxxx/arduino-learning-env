# -*- coding: utf-8 -*-
"""生成作品集 DOCX：问题 → 方案 → 联动证据 → 迭代 → 生成边界。"""

import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

INK = RGBColor(0x11, 0x18, 0x27)
GRAY = RGBColor(0x6B, 0x72, 0x80)
ACCENT = RGBColor(0x0F, 0x76, 0x6E)
FONT = "Microsoft YaHei"
HERE = os.path.dirname(os.path.abspath(__file__))
SHOT = os.path.join(HERE, "shots")
OUT = os.path.join(HERE, "Arduino_Learning_Environment_Portfolio.docx")


def cjk(run, name=FONT):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def para(text="", size=9.5, color=INK, bold=False, space_before=0, space_after=6,
         line=1.55, align=None, italic=False, indent_first=0):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    if indent_first:
        pf.first_line_indent = Cm(indent_first)
    if align:
        p.alignment = align
    if text:
        r = p.add_run(text)
        r.font.size = Pt(size)
        r.font.color.rgb = color
        r.bold = bold
        r.italic = italic
        cjk(r)
    return p


def rule(color="D8DCE2", before=6, after=10):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.space_after = Pt(after)
    pPr = p._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), color)
    bdr.append(bottom)
    pPr.append(bdr)
    return p


def section_no(num, title, en):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(2)
    r = p.add_run(num + "  ")
    r.font.size = Pt(9)
    r.font.color.rgb = ACCENT
    r.bold = True
    cjk(r)
    r2 = p.add_run(title)
    r2.font.size = Pt(15)
    r2.font.color.rgb = INK
    r2.bold = True
    cjk(r2)
    para(en, size=8, color=GRAY, space_after=4)
    rule(before=2, after=10)


def bullet(text, size=9.5):
    p = doc.add_paragraph(style="List Bullet")
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(3)
    pf.line_spacing = 1.5
    pf.left_indent = Cm(0.55)
    pf.first_line_indent = Cm(-0.3)
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.color.rgb = INK
    cjk(r)
    return p


def figure(name, width_cm, caption, space_before=4):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(3)
    p.add_run().add_picture(os.path.join(SHOT, name), width=Cm(width_cm))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(8)
    r = cap.add_run(caption)
    r.font.size = Pt(8)
    r.font.color.rgb = GRAY
    cjk(r)


def field(paragraph, instr):
    r = paragraph.add_run()
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), instr)
    r._r.addnext(fld)


doc = Document()

# 页面与默认样式
sec = doc.sections[0]
sec.page_width = Cm(21)
sec.page_height = Cm(29.7)
sec.left_margin = Cm(2.2)
sec.right_margin = Cm(2.2)
sec.top_margin = Cm(1.8)
sec.bottom_margin = Cm(1.8)

lb = doc.styles["List Bullet"]
lb.font.name = FONT
lb.font.size = Pt(9.5)
lb.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

normal = doc.styles["Normal"]
normal.font.name = FONT
normal.font.size = Pt(9.5)
normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

# 页眉页脚
hp = sec.header.paragraphs[0]
hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
hr = hp.add_run("三屏联动 · Arduino 学习环境")
hr.font.size = Pt(7.5)
hr.font.color.rgb = GRAY
cjk(hr)

fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("")
fr.font.size = Pt(8)
fr.font.color.rgb = GRAY
cjk(fr)
field(fp, "PAGE")

# ── 封面 ──
para("", space_before=64, space_after=0)
para("让代码的每一行，对上电路的那一根线", size=23, bold=True, line=1.35, space_after=8)
para("A three-pane learning environment for Arduino beginners",
     size=10.5, color=GRAY, italic=True, space_after=6)
rule(color="0F766E", before=2, after=14)

para("一个面向零基础学习者的 Arduino 学习环境：把「这一行代码」和「这一根线」"
     "用一张绑定表连起来，让学习者不接硬件也能自己定位错误。",
     size=10, line=1.7, space_after=26)

para("姓名　________　　　专业　________　　　2026 年 12 月",
     size=8.5, color=GRAY, space_after=18)
figure("p-plan.png", 16.6, "图 0 · 方案页：换模板、调参数都在同一屏完成，不必回到对话", space_before=0)

doc.add_page_break()

# ── 01 问题 ──
section_no("01", "问题", "Problem")

para("入门教程通常把「怎么接线」和「怎么写代码」分成两张图、两段话。读者能照着做完，"
     "却说不清自己刚改的那一行到底影响了什么。我在自己学的时候卡在三个地方：", space_after=8)

bullet("图文是静态的 —— 知道这里要接电阻，不知道此刻改的那行代码对应哪根线。")
bullet("两层是分开的 —— 电路图和代码之间没有指认关系，出错只能全拔了重来。")
bullet("反馈是滞后的 —— 只有烧进板子才知道对错，中间没有任何可以自查的环节。")

para("于是有了这个项目的设计问题：", space_before=10, space_after=2, bold=True)

q = para("如果「任意一行代码」和「任意一根线」能互相指认，学习者能不能在没有硬件的条件下，"
         "自己把错误定位到某一步？", size=11, line=1.6, space_after=12)
q.paragraph_format.left_indent = Cm(0.5)
for r in q.runs:
    r.font.color.rgb = INK
# 引用块左侧竖线
pPr = q._p.get_or_add_pPr()
bdr = OxmlElement("w:pBdr")
left = OxmlElement("w:left")
left.set(qn("w:val"), "single")
left.set(qn("w:sz"), "18")
left.set(qn("w:space"), "8")
left.set(qn("w:color"), "0F766E")
bdr.append(left)
pPr.append(bdr)

para("三条约束决定了后面的取舍：", space_before=2, space_after=4, bold=True)
bullet("一致性必须能被机器检查，不能只靠「看起来对」。")
bullet("不接硬件也要能走完整个流程。")
bullet("界面要像工具，不像产品落地页。")

doc.add_page_break()

# ── 02 方案 ──
section_no("02", "方案", "Approach")

para("三个页面：说需求 → 方案与物件 → 三栏联动。", space_after=6)
para("但真正成立的不是三个页面，而是它们共用的一张表：", space_after=6)

tbl = doc.add_table(rows=2, cols=3)
tbl.alignment = WD_TABLE_ALIGNMENT.LEFT
tbl.autofit = False
widths = [Cm(4.2), Cm(6.0), Cm(6.4)]
cells = [("步骤", "步骤文本", "s1 … s7"),
         ("绑定", "电路元素 id ＋ 代码行区间", "c_led / 第 6–7 行")]
for i, row in enumerate(cells):
    for j, txt in enumerate(row):
        cell = tbl.cell(i, j)
        cell.width = widths[j]
        cell.text = ""
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run(txt)
        r.font.size = Pt(9)
        r.font.color.rgb = INK if j else GRAY
        r.bold = (j == 2)
        cjk(r)

para("任何一栏的高亮，都是这张表的一次投影。三栏不各自维护状态，全局只有一个 activeStep，"
     "所以它们不是「对齐」出来的，而是结构上做不到不一致。", space_before=10, space_after=8)

para("同一份数据也决定了参数只能有一处：闪烁间隔存一次（500），渲染时替换进步骤文本和代码，"
     "校验脚本再断言两者一致。", space_after=10)

figure("p-work.png", 15.4, "图 1 · 选中第 6 步：整条回路亮起，代码第 6–7 行同时高亮", space_before=2)

doc.add_page_break()

# ── 03 证据 ──
section_no("03", "联动与可验证性", "Linkage and verifiability")

para("三栏同时亮起只是结果，能不能被检验才是关键。", space_after=6)

para("三种触发方式，同一套状态：", space_after=4, bold=True)
bullet("悬停 —— 预览：指到哪一步，电路和代码先亮一下，不动上下文。")
bullet("点击 —— 锁定：选中某一步，另外两栏跟随，再点别处才松开。")
bullet("上下键 —— 逐步走：像单步调试，一次只前进一行。")

para("机器也能检查的部分：", space_before=8, space_after=4, bold=True)
bullet("参数只存一份，步骤与代码在渲染时替换 —— 改一次，两处同时变。")
bullet("校验脚本断言：步骤引用的电路元素必须存在、一行代码不能被两步同时认领、"
       "参数不能写死在文本里。")

para("当前数据规模：3 个模板 · 27 个步骤 · 42 行代码 · 40 个电路元素 · 3 项断言全部通过。",
     space_before=8, space_after=8, size=9)

para("这一步的意义不是「功能做完了」，而是：一致性有了一条可执行的判据。"
     "后面再加模板、再加元件，只要断言还是绿的，就不会悄悄坏掉。", space_after=4)

doc.add_page_break()

# ── 04 迭代 ──
section_no("04", "三轮迭代", "Iteration")

para("做的时候，界面比机制改得更多。", space_after=8)

para("第一轮：像落地页，不像工具", space_before=2, space_after=3, bold=True)
para("大标题、居中、青色铺满、圆角很大。看上去完整，但每屏都在喊「看我」，压过了内容。"
     "删掉大标题、把主按钮换成墨黑、青色只留给状态、圆角收到 8px。", space_after=8)

para("第二轮：只有表单，不能聊天", space_before=2, space_after=3, bold=True)
para("输入需求只弹一张确认卡。加了对话层之后，模型只负责写字（解释原理、判断难易、指出超纲），"
     "永远不生成电路和代码——那条边界是有意画的。", space_after=8)

para("第三轮：中英切换暴露的结构问题", space_before=2, space_after=3, bold=True)
para("切到英文时，输入框和发送按钮仍是中文：它们是创建对话时一次性写进 DOM 的，"
     "切换只重绘了屏幕。历史卡片的标题同样被存成了中文 HTML。修法是把「存成品」改成「存结构」，"
     "重绘时按当前语言现场生成。", space_after=10)

t = doc.add_table(rows=1, cols=2)
t.autofit = False
for j, (img, cap) in enumerate([
        ("c-chat.png", "图 2 · 说完需求：一张卡给出方案、参数和注意"),
        ("c-talk.png", "图 3 · 「我不知道做什么」：给方向，不给方案")]):
    cell = t.cell(0, j)
    cell.width = Cm(8.0)
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.add_run().add_picture(os.path.join(SHOT, img), width=Cm(7.6))
    c = cell.add_paragraph()
    c.alignment = WD_ALIGN_PARAGRAPH.CENTER
    c.paragraph_format.space_after = Pt(2)
    r = c.add_run(cap)
    r.font.size = Pt(7.5)
    r.font.color.rgb = GRAY
    cjk(r)

doc.add_page_break()

# ── 05 边界 ──
section_no("05", "从模板到生成，以及边界", "From templates to generation")

para("三个模板只能教三件事。要让学习者的真实想法也能被接住，就得让模型参与。"
     "但让模型画电路是错的——它不知道图里哪个 id 是电阻的左脚，写错了不会报错，只会静默失效。",
     space_after=6)

para("所以分工是这样切的：", space_after=4, bold=True)
bullet("模型输出蓝图：谁和谁怎么连（网表），用哪些元件，每一步做什么。")
bullet("代码计算几何：按引脚真实坐标排版、布线、生成 SVG 与元素 id。")
bullet("校验器把关：引脚必须真实存在，代码每一行必须归属到某一步，网表不能为空。")

figure("p-relay.png", 13.8, "图 4 · 继电器跨两条网表：线圈一组、触点一组，元件只画一次", space_before=4)

para("元件库 19 件，取自 Fritzing（CC BY-SA 3.0），其中 13 件的引脚名来自器件定义本身，"
     "例如继电器的 COIL1/C1/C2，二极管的 anode/cathode——极性有默认方向，不会装反。",
     space_before=6, space_after=8)

para("还没解决的：", space_before=2, space_after=4, bold=True)
bullet("校验器只能保证结构自洽，保证不了「这个电阻该接 220 而不是 10k」。")
bullet("布线是链式的：一件元件跨多条网表时，线会绕很远。真正的二维布线器还没做。")

rule(color="D8DCE2", before=8, after=8)
para("这个项目让我确认了一件事：生成不难，难的是让生成出来的东西可被检验。"
     "我做的每一步——绑定表、参数只存一份、校验器、蓝图与几何分离——都是在把「看起来对」换成「能证明对」。",
     size=9.5, line=1.7, space_after=4)

doc.save(OUT)
print("saved", OUT)

# 复检：段落数、图片数、页数近似
d = Document(OUT)
print("paragraphs", len(d.paragraphs))
print("inline shapes", len(d.inline_shapes))
