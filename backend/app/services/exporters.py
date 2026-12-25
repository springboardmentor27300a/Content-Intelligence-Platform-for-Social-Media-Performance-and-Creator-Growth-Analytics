"""PDF (reportlab) and Excel (openpyxl) export of report documents."""
import io
import re
from xml.sax.saxutils import escape
from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether

VIOLET = colors.HexColor("#7967ed")


def _fmt(v):
    if isinstance(v, bool) or v is None:
        return "" if v is None else str(v)
    if isinstance(v, int):
        return f"{v:,}"
    if isinstance(v, float):
        return f"{v:,.2f}"
    return str(v)


def _numeric_chart_data(sec):
    labels, vals = [], []
    for r in sec["rows"]:
        if len(r) >= 2 and isinstance(r[1], (int, float)) and not isinstance(r[1], bool):
            labels.append(str(r[0])[:12]); vals.append(float(r[1]))
    return labels, vals


def to_pdf(doc: dict) -> bytes:
    buf = io.BytesIO()
    wide = any(len(s["columns"]) > 6 for s in doc["sections"])
    page = landscape(A4) if wide else A4
    pdf = SimpleDocTemplate(buf, pagesize=page, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=15 * mm, bottomMargin=15 * mm,
                            title=f"CreatorIQ - {doc['title']}", author="CreatorIQ")
    ss = getSampleStyleSheet()
    h1 = ParagraphStyle("h1", parent=ss["Title"], textColor=VIOLET, alignment=0, fontSize=22)
    h2 = ParagraphStyle("h2", parent=ss["Heading2"], textColor=colors.HexColor("#161824"), fontSize=13, spaceBefore=10)
    small = ParagraphStyle("small", parent=ss["Normal"], fontSize=8.5, textColor=colors.HexColor("#555566"))
    note = ParagraphStyle("note", parent=ss["Normal"], fontSize=9, textColor=colors.HexColor("#8a4b00"), backColor=colors.HexColor("#fff4e0"), borderPadding=5, spaceBefore=3)
    cell = ParagraphStyle("cell", parent=ss["Normal"], fontSize=8, leading=10)
    cellh = ParagraphStyle("cellh", parent=cell, textColor=colors.white, fontName="Helvetica-Bold")
    width = page[0] - 30 * mm
    story = [Paragraph(f"CreatorIQ - {escape(doc['title'])}", h1),
             Paragraph(f"Period: last {doc['days']} days &nbsp;|&nbsp; Generated: {escape(doc['generated_at'])} &nbsp;|&nbsp; For: {escape(doc['generated_for'])}", small), Spacer(1, 4)]
    for n in doc["notes"]:
        story.append(Paragraph(escape("Note: " + n), note))
    for sec in doc["sections"]:
        block = [Paragraph(escape(sec["title"]), h2)]
        if not sec["rows"]:
            block.append(Paragraph("No data available for this section.", small)); story.append(KeepTogether(block)); continue
        data = [[Paragraph(escape(c), cellh) for c in sec["columns"]]] + [[Paragraph(escape(_fmt(v)), cell) for v in r] for r in sec["rows"]]
        t = Table(data, colWidths=[width / len(sec["columns"])] * len(sec["columns"]), repeatRows=1)
        t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), VIOLET), ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f4f2fb")]),
                               ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#d9d5ea")), ("VALIGN", (0, 0), (-1, -1), "TOP")]))
        block.append(t)
        if sec.get("chart"):
            labels, vals = _numeric_chart_data(sec)
            if len(vals) >= 2 and max(vals) > 0:
                d = Drawing(width, 140)
                c = VerticalBarChart(); c.x, c.y, c.width, c.height = 40, 25, width - 60, 100
                c.data = [vals]; c.categoryAxis.categoryNames = labels; c.bars[0].fillColor = VIOLET
                c.categoryAxis.labels.fontSize = 6.5; c.categoryAxis.labels.angle = 30 if len(labels) > 6 else 0
                c.categoryAxis.labels.boxAnchor = "ne" if len(labels) > 6 else "n"
                c.valueAxis.labels.fontSize = 7; c.valueAxis.valueMin = 0
                d.add(c); block += [Spacer(1, 4), d]
        story.append(KeepTogether(block[:2]))
        story += block[2:]
    pdf.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buf.getvalue()


def _footer(canvas, doc):
    canvas.saveState(); canvas.setFont("Helvetica", 7.5); canvas.setFillColor(colors.HexColor("#777788"))
    canvas.drawString(15 * mm, 8 * mm, "CreatorIQ analytics report"); canvas.drawRightString(doc.pagesize[0] - 15 * mm, 8 * mm, f"Page {doc.page}")
    canvas.restoreState()


def _sheet_name(title, used):
    base = re.sub(r"[\[\]\*\?/\\:]", "", title)[:28] or "Sheet"
    name, i = base, 2
    while name in used:
        name = f"{base[:26]} {i}"; i += 1
    used.add(name)
    return name


def to_xlsx(doc: dict) -> bytes:
    wb = Workbook(); ws = wb.active; ws.title = "Overview"
    hfont, hfill = Font(bold=True, color="FFFFFF"), PatternFill("solid", fgColor="7967ED")
    ws["A1"] = f"CreatorIQ - {doc['title']}"; ws["A1"].font = Font(bold=True, size=16, color="7967ED")
    for i, (k, v) in enumerate([("Period", f"Last {doc['days']} days"), ("Generated", doc["generated_at"]), ("For", doc["generated_for"])], start=3):
        ws.cell(i, 1, k).font = Font(bold=True); ws.cell(i, 2, v)
    r = 7
    for n in doc["notes"]:
        ws.cell(r, 1, "Note").font = Font(bold=True, color="8A4B00"); ws.cell(r, 2, n); r += 1
    ws.cell(r + 1, 1, "Sheets").font = Font(bold=True)
    ws.column_dimensions["A"].width = 18; ws.column_dimensions["B"].width = 100
    used = {"Overview"}
    for sec in doc["sections"]:
        name = _sheet_name(sec["title"], used)
        ws.cell(r + 2, 1, name); ws.cell(r + 2, 2, sec["title"]); r += 1
        sh = wb.create_sheet(name)
        sh.append(sec["columns"])
        for c in range(1, len(sec["columns"]) + 1):
            cell = sh.cell(1, c); cell.font, cell.fill = hfont, hfill; cell.alignment = Alignment(horizontal="center")
        for row in sec["rows"]:
            sh.append(row)
        for ci in range(1, len(sec["columns"]) + 1):
            width = max([len(str(sec["columns"][ci - 1]))] + [len(_fmt(rw[ci - 1])) for rw in sec["rows"] if ci - 1 < len(rw)])
            sh.column_dimensions[get_column_letter(ci)].width = min(max(width + 3, 12), 60)
            for ro in range(2, len(sec["rows"]) + 2):
                c = sh.cell(ro, ci)
                if isinstance(c.value, float):
                    c.number_format = "#,##0.00"
                elif isinstance(c.value, int) and not isinstance(c.value, bool):
                    c.number_format = "#,##0"
        sh.freeze_panes = "A2"
        if sec.get("chart"):
            labels, vals = _numeric_chart_data(sec)
            if len(vals) >= 2:
                ch = BarChart(); ch.type = "col"; ch.title = sec["title"]; ch.legend = None; ch.height, ch.width = 8, 16
                ch.add_data(Reference(sh, min_col=2, min_row=1, max_row=len(sec["rows"]) + 1), titles_from_data=True)
                ch.set_categories(Reference(sh, min_col=1, min_row=2, max_row=len(sec["rows"]) + 1))
                sh.add_chart(ch, f"{get_column_letter(len(sec['columns']) + 2)}2")
    out = io.BytesIO(); wb.save(out)
    return out.getvalue()
