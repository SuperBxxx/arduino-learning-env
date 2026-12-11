# -*- coding: utf-8 -*-
"""文章体：连续正文 + 嵌入式插图，导出 DOCX。"""

import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

INK = RGBColor(0x11, 0x18, 0x27)
GRAY = RGBColor(0x55, 0x5B, 0x66)
BODY_FONT = "SimSun"     # 宋体正文
HEAD_FONT = "Microsoft YaHei"
HERE = os.path.dirname(os.path.abspath(__file__))
SHOT = os.path.join(HERE, "shots")
OUT = os.path.join(HERE, "Arduino_Learning_Environment_Article.docx")

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(2.5)
sec.top_margin = Cm(2.4)
sec.bottom_margin = Cm(2.2)

normal = doc.styles["Normal"]
normal.font.name = BODY_FONT
normal.font.size = Pt(10.5)
normal.element.rPr.rFonts.set(qn("w:eastAsia"), BODY_FONT)
normal.paragraph_format.line_spacing = 1.54
normal.paragraph_format.space_after = Pt(4)


def fonts(run, name):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def title(text, size=17):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.35
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.bold = True
    r.font.color.rgb = INK
    fonts(r, HEAD_FONT)
    return p


def meta(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(16)
    r = p.add_run(text)
    r.font.size = Pt(9)
    r.font.color.rgb = GRAY
    fonts(r, BODY_FONT)


def h2(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(13)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.font.size = Pt(11.5)
    r.bold = True
    r.font.color.rgb = INK
    fonts(r, HEAD_FONT)
    return p


def body(text, indent=True, size=10.5, space_after=4):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.line_spacing = 1.54
    pf.space_after = Pt(space_after)
    if indent:
        pf.first_line_indent = Pt(size * 2)
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.color.rgb = INK
    fonts(r, BODY_FONT)
    return p


def abstract(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.left_indent = Cm(0.6)
    pf.right_indent = Cm(0.6)
    pf.space_before = Pt(2)
    pf.space_after = Pt(14)
    pf.line_spacing = 1.48
    head = p.add_run("摘要　")
    head.bold = True
    head.font.size = Pt(9)
    head.font.color.rgb = GRAY
    fonts(head, HEAD_FONT)
    r = p.add_run(text)
    r.font.size = Pt(9)
    r.font.color.rgb = GRAY
    fonts(r, BODY_FONT)
    return p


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
    r1 = c.add_run("图 %d　" % no)
    r1.font.size = Pt(8.5)
    r1.bold = True
    r1.font.color.rgb = GRAY
    fonts(r1, HEAD_FONT)
    r2 = c.add_run(caption)
    r2.font.size = Pt(8.5)
    r2.font.color.rgb = GRAY
    fonts(r2, BODY_FONT)


# ── 页脚页码 ──
fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = fp.add_run("")
run.font.size = Pt(8.5)
fonts(run, BODY_FONT)
fld = OxmlElement("w:fldSimple")
fld.set(qn("w:instr"), "PAGE")
run._r.addnext(fld)

# ── 标题 ──
title("让代码的每一行，对上电路的那一根线")
title("——一个面向 Arduino 入门者的三栏联动学习环境", size=12.5)
meta("个人项目　|　2026 年 12 月")

abstract(
    "面向零基础学习者的 Arduino 教学材料，普遍把「怎么接线」与「怎么写代码」拆成两套彼此独立的描述："
    "电路印在图上，代码印在清单里，两者之间没有指认关系。学习者一旦做错，无法判断问题出在线上还是码上。"
    "本文描述一个三屏联动的学习环境，它以一张「步骤—电路元素—代码行」的绑定表为唯一数据源，"
    "使任意一步在电路与代码两侧同时可见。文章给出三条设计约束，记录三轮由问题驱动的界面修正，"
    "并提出「模型只输出网表、几何由代码计算」的生成路径及其边界。"
)

# ── 1 ──
h2("一、问题的提出")
body(
    "绝大多数 Arduino 入门教程采用同一种组织方式：先给一张接线图，再给一段完整代码，"
    "中间用几句自然语言交代「把电阻串在 LED 上」。读者照着做完，灯亮了，教程结束；"
    "灯不亮，教程帮不上忙。"
)
body(
    "这种断裂不是内容不够，而是信息结构的问题。接线图是静态的，它无法回答「我现在改的这行代码影响哪根线」；"
    "代码清单是线性的，它无法回答「这一行对应图上哪个元件」。两层之间缺少一条可被指认的边，"
    "于是学习者只能整体地试错：全拔了重插，或者把代码改回去再烧一次。"
)
body(
    "由此形成本项目的设计问题：如果让「任意一行代码」与「任意一根线」互相指认，"
    "学习者是否能在没有硬件的条件下，把错误定位到具体的某一步？"
)
body(
    "这个问题带来三条约束，它们决定了后面几乎全部取舍：其一，一致性必须能被机器检查，不能只靠「看起来对」；"
    "其二，不接硬件也要能走完整个流程，否则反馈环节仍然滞后；其三，界面要像工具而不是产品落地页，"
    "因为它的使用场景是反复查阅，而不是被观看。"
)

# ── 2 ──
h2("二、设计判断：把一致性变成结构约束")
body(
    "系统的形态是三个页面：说需求、方案与物件、三栏联动。但真正成立的并不是三个页面，"
    "而是它们共用的一张绑定表。表中每一行记录一个步骤，以及它对应的电路元素 id 与代码行区间。"
    "任何一栏的高亮，都只是这张表的一次投影。"
)
body(
    "关键在于状态的归属。三个栏目不各自维护「当前选中项」，全局只有一个 activeStep。"
    "因此它们之间不存在「同步」这个动作，也就不会不同步——一致性不是被对齐出来的，而是结构上做不到不一致。"
    "（图 1）"
)
figure("p-work.png", 14.2, 1, "三栏联动：选中第 6 步时，整条回路亮起，代码第 6–7 行同时高亮，步骤右侧标出对应行号。")

body(
    "同一份数据也约束了参数的表示。闪烁间隔只在数据中存一份（500），渲染时替换进步骤文本与代码，"
    "而不是分别写死在两处。校验脚本随后断言：步骤引用的电路元素必须存在、一行代码不能被两步同时认领、"
    "参数不得直接出现在文本里。当前三个模板共 27 个步骤、42 行代码、40 个电路元素，三项断言全部通过。"
)
body(
    "这一步的意义不在于功能完成，而在于一致性有了一条可执行的判据。之后无论是增加模板还是增加元件，"
    "只要断言仍然通过，系统就不会在无提示的情况下坏掉。"
)

# ── 3 ──
h2("三、三轮修正")
body(
    "实现过程中界面改动远多于机制改动，而每一次改动都由一个具体问题触发。"
)
body(
    "第一轮针对「像不像工具」。最初版本有大标题、居中版面和铺满屏幕的青色，看上去完整，"
    "但每一屏都在争夺注意力。修改方式是做减法：删掉大标题，主按钮改为墨黑，青色只保留给状态，"
    "圆角收至 8 像素。界面从「展示设计」退回到「承载任务」。"
)
body(
    "第二轮针对「能不能正常对话」。早期的输入只产出确认卡片，无法回答问题。引入对话层后，"
    "边界被明确切开：模型只负责写字，可以解释原理、判断难易、指出超出范围，但不生成电路和代码。"
    "这条边界并非技术限制，而是有意为之——生成错误电路的成本，比不生成更高。（图 2、图 3）"
)
figure("c-chat.png", 7.6, 2, "说完需求后给出的确认卡：方案、参数与注意事项在同一处。")
figure("c-talk.png", 7.6, 3, "「我不知道做什么」时的应答：给方向，不给方案。")

body(
    "第三轮针对「切换语言时暴露的存储结构问题」。切到英文后，输入框与发送按钮仍显示中文，"
    "因为它们是创建对话时一次性写进 DOM 的，而切换只重绘了屏幕；历史卡片的标题同样被存成了中文 HTML。"
    "修法不是补翻译，而是把「存成品」改成「存结构」：卡片记录标题类型与用户原文，重绘时按当前语言现场生成。"
    "这件事说明，双语支持真正的成本不在词表，而在数据是否保留了重新渲染所需的信息。"
)

# ── 4 ──
h2("四、从模板到生成")
body(
    "三个模板只能覆盖三件事。要让学习者的真实想法被接住，就需要模型参与。但让模型直接画电路是错的："
    "它不知道图中哪个 id 是电阻的左脚，写错了不会报错，只会静默失效。"
)
body(
    "因此分工按能力边界切开。模型输出蓝图：谁和谁怎么连、用哪些元件、每一步做什么，但不含坐标。"
    "几何由代码计算：按引脚的真实位置排版、布线，生成 SVG 与元素 id。校验器负责把关："
    "引脚必须真实存在，每一行代码必须归属到某一步，网表不能为空；不合格的蓝图整份丢弃。"
    "在此基础上，元件库取自 Fritzing，13 件元件的引脚名来自器件定义本身，"
    "例如继电器的 COIL1 与 C1、二极管的 anode 与 cathode，极性因此有默认方向。（图 4）"
)
figure("p-relay.png", 14.2, 4, "继电器跨两条网表：线圈一组、触点一组。同一元件只绘制一次，两条回路分别接到它的不同引脚。")

# ── 5 ──
h2("五、局限")
body(
    "校验器能保证结构自洽，却保证不了语义正确。它能确认「这个引脚存在」，不能确认「这个电阻该接 220 而不是 10k」。"
    "后者目前仍依赖蓝图作者——人或模型——的判断，这是该系统最明确的缺口。"
)
body(
    "布线也仍是链式的。当一件元件跨越多条网表时，它可以被正确引用但无法被合理摆放，导线会绕很远。"
    "真正的二维布线器需要先放置元件再走线，工作量比当前实现大一个量级。"
)
body(
    "更重要的局限在验证层面：本文讨论的是机制与实现，尚未有真实学习者使用的数据。"
    "「能定位到某一步」与「因此学得更快」之间还隔着一项对照实验，这是下一步最该补的证据。"
)

h2("结语")
body(
    "这个项目让我确认了一件事：生成不难，难的是让生成出来的东西可被检验。"
    "绑定表、参数只存一份、校验器、蓝图与几何的分离——这些决定看似分散，"
    "指向的其实是同一个动作：把「看起来对」换成「能证明对」。对一个教学工具来说，这个差别不是工程洁癖，"
    "而是它是否值得被信任的前提。"
)

doc.save(OUT)
print("saved", OUT)

d = Document(OUT)
print("paragraphs", len(d.paragraphs), "| images", len(d.inline_shapes))
