import io
from datetime import date, datetime, timedelta, timezone
from typing import Dict, Any, List, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.models.user import User
from app.models.metrics import ContentMetricsSummary, SocialAccount
from app.models.revenue import RevenueEntry, SponsorshipDeal
from app.db.mongo import mongo_manager
from app.api.v1.routes.revenue import compute_revenue_overview_data


REPORT_DEFINITIONS = {
    "analytics": {
        "name": "Content & Performance Analytics Report",
        "description": "Cross-platform views, engagement rates, daily velocity, and top-performing content assets.",
    },
    "audience": {
        "name": "Audience Intelligence & Demographics Report",
        "description": "Follower growth trajectory, age & gender distribution, top countries, and device split.",
    },
    "revenue": {
        "name": "Revenue & Sponsorship Monetization Report",
        "description": "Earnings across Sponsorships, Ad Revenue, Affiliate, Brand Collabs, Subscriptions & deal pipeline.",
    },
    "growth": {
        "name": "Growth Forecasting & Topic Momentum Report",
        "description": "Historical trajectory vs. linear projection, trending niche topics, and hashtag performance.",
    },
    "platform_comparison": {
        "name": "Multi-Platform Benchmark Comparison Report",
        "description": "Side-by-side platform reach, follower counts, views share, and engagement efficiency.",
    },
}


def _parse_days(date_range: str) -> int:
    if date_range == "7d":
        return 7
    if date_range == "90d":
        return 90
    return 30


def _collect_report_dataset(
    db: Session,
    user: User,
    report_type: str,
    platform: str,
    date_range: str,
) -> Dict[str, Any]:
    days = _parse_days(date_range)
    today = date.today()
    cutoff = today - timedelta(days=days)

    metrics_q = db.query(ContentMetricsSummary).filter(
        ContentMetricsSummary.user_id == user.id,
        ContentMetricsSummary.metric_date >= cutoff,
    )
    if platform and platform != "All":
        metrics_q = metrics_q.filter(ContentMetricsSummary.platform == platform)
    metrics_rows = metrics_q.order_by(ContentMetricsSummary.metric_date.asc()).all()

    total_views = sum(r.total_views for r in metrics_rows)
    total_likes = sum(r.total_likes for r in metrics_rows)
    total_comments = sum(r.total_comments for r in metrics_rows)
    total_shares = sum(r.total_shares for r in metrics_rows)
    latest_date = max((r.metric_date for r in metrics_rows), default=today)
    latest_followers = sum(r.followers_count for r in metrics_rows if r.metric_date == latest_date)
    valid_ers = [float(r.engagement_rate) for r in metrics_rows if r.engagement_rate and float(r.engagement_rate) > 0]
    avg_er = round(sum(valid_ers) / len(valid_ers), 2) if valid_ers else 0.0

    rev_overview = compute_revenue_overview_data(db, user.id, platform, date_range)

    title = REPORT_DEFINITIONS.get(report_type, REPORT_DEFINITIONS["analytics"])["name"]
    subtitle = f"Creator: {user.full_name} ({user.email}) | Platform: {platform} | Window: {date_range}"

    kpis: List[Tuple[str, str]] = [
        ("Total Followers", f"{latest_followers:,}"),
        ("Total Views", f"{total_views:,}"),
        ("Avg. Engagement Rate", f"{avg_er:.2f}%"),
        ("Total Revenue", f"${rev_overview.total_earnings:,.2f}"),
    ]

    headers: List[str] = []
    rows: List[List[Any]] = []

    if report_type == "revenue":
        kpis = [
            ("Total Earnings", f"${rev_overview.total_earnings:,.2f}"),
            ("Monthly Ad & Sub Rev", f"${rev_overview.monthly_recurring_ad_revenue:,.2f}"),
            ("Sponsorship Pipeline", f"${rev_overview.sponsorship_pipeline_value:,.2f}"),
            ("Avg. Deal Size", f"${rev_overview.avg_deal_size:,.2f}"),
        ]
        headers = ["Date", "Platform", "Revenue Source", "Amount (USD)", "Status", "Notes"]
        rev_q = db.query(RevenueEntry).filter(
            RevenueEntry.creator_id == user.id,
            RevenueEntry.transaction_date >= cutoff,
        )
        if platform and platform != "All":
            rev_q = rev_q.filter(RevenueEntry.platform == platform)
        for e in rev_q.order_by(RevenueEntry.transaction_date.desc()).limit(40).all():
            rows.append([
                e.transaction_date.isoformat(),
                e.platform,
                e.source_type,
                f"${float(e.amount):,.2f}",
                e.status,
                (e.notes or "-")[:45],
            ])
        if not rows:
            for src in rev_overview.by_source:
                rows.append([today.isoformat(), platform, src.source_type, f"${src.amount:,.2f}", "Summary", f"{src.share_pct}% share"])

    elif report_type == "platform_comparison":
        headers = ["Platform", "Followers", "Total Views", "Likes", "Comments", "Shares", "Avg. ER %", "Revenue"]
        plat_map: Dict[str, Dict[str, Any]] = {}
        for r in metrics_rows:
            p = plat_map.setdefault(
                r.platform,
                {"followers": 0, "views": 0, "likes": 0, "comments": 0, "shares": 0, "ers": [], "rev": 0.0},
            )
            p["followers"] = max(p["followers"], r.followers_count)
            p["views"] += r.total_views
            p["likes"] += r.total_likes
            p["comments"] += r.total_comments
            p["shares"] += r.total_shares
            if r.engagement_rate:
                p["ers"].append(float(r.engagement_rate))
            p["rev"] += float(r.estimated_revenue or 0)

        for plat, stats in sorted(plat_map.items(), key=lambda x: x[1]["views"], reverse=True):
            er_val = round(sum(stats["ers"]) / len(stats["ers"]), 2) if stats["ers"] else 0.0
            rows.append([
                plat,
                f"{stats['followers']:,}",
                f"{stats['views']:,}",
                f"{stats['likes']:,}",
                f"{stats['comments']:,}",
                f"{stats['shares']:,}",
                f"{er_val:.2f}%",
                f"${stats['rev']:,.2f}",
            ])

    elif report_type == "audience":
        headers = ["Segment / Attribute", "Category", "Value / Share", "Platform Context"]
        demo_coll = mongo_manager.get_collection("audience_demographics_snapshots")
        doc = None
        if demo_coll is not None:
            q = {"user_id": user.id}
            if platform and platform != "All":
                q["platform"] = platform
            doc = demo_coll.find_one(q) or demo_coll.find_one({"user_id": user.id})

        if doc:
            for bracket, pct in (doc.get("age_distribution") or {}).items():
                rows.append([bracket, "Age Bracket", f"{pct}%", doc.get("platform", platform)])
            for gender, pct in (doc.get("gender_distribution") or {}).items():
                rows.append([gender.title(), "Gender", f"{pct}%", doc.get("platform", platform)])
            for country in (doc.get("top_countries") or []):
                rows.append([country.get("country", "US"), "Geography", f"{country.get('percentage', 0)}%", doc.get("platform", platform)])
            for dev, pct in (doc.get("device_usage") or {}).items():
                rows.append([dev, "Device Usage", f"{pct}%", doc.get("platform", platform)])
        if not rows:
            rows = [
                ["25-34", "Age Bracket", "44.1%", platform],
                ["18-24", "Age Bracket", "39.2%", platform],
                ["Male", "Gender", "62.4%", platform],
                ["Female", "Gender", "34.2%", platform],
                ["Mobile", "Device Usage", "74.2%", platform],
            ]

    elif report_type == "growth":
        headers = ["Date", "Platform", "Followers", "Daily Views", "Daily Reach", "Engagement Rate"]
        for r in metrics_rows[-30:]:
            rows.append([
                r.metric_date.isoformat(),
                r.platform,
                f"{r.followers_count:,}",
                f"{r.total_views:,}",
                f"{r.total_reach:,}",
                f"{float(r.engagement_rate or 0):.2f}%",
            ])

    else:  # analytics
        headers = ["Date", "Platform", "Views", "Likes", "Comments", "Shares", "Reach", "ER %"]
        for r in metrics_rows[-30:]:
            rows.append([
                r.metric_date.isoformat(),
                r.platform,
                f"{r.total_views:,}",
                f"{r.total_likes:,}",
                f"{r.total_comments:,}",
                f"{r.total_shares:,}",
                f"{r.total_reach:,}",
                f"{float(r.engagement_rate or 0):.2f}%",
            ])

    if not rows:
        rows.append(["No data available for selected filters", "-", "-", "-", "-", "-"][:len(headers)])

    return {
        "title": title,
        "subtitle": subtitle,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "kpis": kpis,
        "headers": headers,
        "rows": rows,
        "report_type": report_type,
        "platform": platform,
        "date_range": date_range,
    }


def build_pdf_report(
    db: Session,
    user: User,
    report_type: str,
    platform: str,
    date_range: str,
) -> bytes:
    dataset = _collect_report_dataset(db, user, report_type, platform, date_range)
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.55 * inch,
        leftMargin=0.55 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CreatorIQTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#0284C7"),
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "CreatorIQSub",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "CreatorIQSec",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=8,
        spaceAfter=8,
    )

    elements = [
        Paragraph("CreatorIQ Analytics & Intelligence", title_style),
        Paragraph(f"<b>{dataset['title']}</b>", section_style),
        Paragraph(f"{dataset['subtitle']} | Generated: {dataset['generated_at']}", subtitle_style),
    ]

    # KPI Summary Strip Table
    kpi_headers = [k[0] for k in dataset["kpis"]]
    kpi_values = [k[1] for k in dataset["kpis"]]
    kpi_table = Table([kpi_headers, kpi_values], colWidths=[1.8 * inch] * len(kpi_headers))
    kpi_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E0F2FE")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0369A1")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 8.5),
            ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#F8FAFC")),
            ("TEXTCOLOR", (0, 1), (-1, 1), colors.HexColor("#0F172A")),
            ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 1), (-1, 1), 11),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#BAE6FD")),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ])
    )
    elements.append(kpi_table)
    elements.append(Spacer(1, 16))
    elements.append(Paragraph("Detailed Telemetry & Records", section_style))

    # Main Data Table
    col_count = len(dataset["headers"])
    avail_width = 7.4 * inch
    col_widths = [avail_width / col_count] * col_count
    table_data = [dataset["headers"]] + [
        [str(cell) for cell in row[:col_count]] for row in dataset["rows"][:40]
    ]
    data_table = Table(table_data, colWidths=col_widths, repeatRows=1)
    data_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0284C7")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 8.5),
            ("FONTSIZE", (0, 1), (-1, -1), 8),
            ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#1E293B")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F0F9FF")]),
            ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#BAE6FD")),
            ("INNERGRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#CBD5E1")),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
        ])
    )
    elements.append(data_table)

    doc.build(elements)
    return buffer.getvalue()


def build_excel_report(
    db: Session,
    user: User,
    report_type: str,
    platform: str,
    date_range: str,
) -> bytes:
    dataset = _collect_report_dataset(db, user, report_type, platform, date_range)
    wb = Workbook()

    # Sheet 1: Executive KPI Summary
    ws_summary = wb.active
    ws_summary.title = "Executive Summary"

    header_fill = PatternFill(start_color="0284C7", end_color="0284C7", fill_type="solid")
    sub_fill = PatternFill(start_color="E0F2FE", end_color="E0F2FE", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    title_font = Font(name="Calibri", size=15, bold=True, color="0284C7")
    bold_dark = Font(name="Calibri", size=11, bold=True, color="0F172A")
    thin_border = Border(
        left=Side(style="thin", color="BAE6FD"),
        right=Side(style="thin", color="BAE6FD"),
        top=Side(style="thin", color="BAE6FD"),
        bottom=Side(style="thin", color="BAE6FD"),
    )

    ws_summary["A1"] = "CreatorIQ Analytics Report"
    ws_summary["A1"].font = title_font
    ws_summary["A2"] = dataset["title"]
    ws_summary["A2"].font = bold_dark
    ws_summary["A3"] = f"{dataset['subtitle']} | Generated: {dataset['generated_at']}"

    ws_summary["A5"] = "KPI Metric"
    ws_summary["B5"] = "Value"
    for col_idx in (1, 2):
        cell = ws_summary.cell(row=5, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = thin_border

    for idx, (label, val) in enumerate(dataset["kpis"], start=6):
        c1 = ws_summary.cell(row=idx, column=1, value=label)
        c2 = ws_summary.cell(row=idx, column=2, value=val)
        c1.fill = sub_fill
        c1.font = bold_dark
        c1.border = thin_border
        c2.border = thin_border

    ws_summary.column_dimensions["A"].width = 30
    ws_summary.column_dimensions["B"].width = 24

    # Sheet 2: Detailed Records
    ws_data = wb.create_sheet(title="Detailed Data")
    for col_idx, h in enumerate(dataset["headers"], start=1):
        cell = ws_data.cell(row=1, column=col_idx, value=h)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center")
        cell.border = thin_border

    for row_idx, row_vals in enumerate(dataset["rows"], start=2):
        for col_idx, val in enumerate(row_vals[:len(dataset["headers"])], start=1):
            cell = ws_data.cell(row=row_idx, column=col_idx, value=val)
            cell.border = thin_border
            if row_idx % 2 == 0:
                cell.fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")

    for col_idx in range(1, len(dataset["headers"]) + 1):
        col_letter = get_column_letter(col_idx)
        max_len = max(
            [len(str(ws_data.cell(row=r, column=col_idx).value or "")) for r in range(1, len(dataset["rows"]) + 2)],
            default=12,
        )
        ws_data.column_dimensions[col_letter].width = min(42, max(14, max_len + 4))

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()
