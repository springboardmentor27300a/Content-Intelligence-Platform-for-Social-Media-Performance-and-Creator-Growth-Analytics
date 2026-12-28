def test_report_types_and_history(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    res = client.get("/api/v1/reports/types", headers=headers)
    assert res.status_code == 200
    data = res.json()
    type_ids = {t["id"] for t in data["report_types"]}
    assert {"analytics", "audience", "revenue", "growth", "platform_comparison"}.issubset(type_ids)
    assert "pdf" in data["formats"]
    assert "xlsx" in data["formats"]


def test_generate_pdf_and_excel_reports(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}

    # 1. Generate PDF report
    pdf_res = client.post(
        "/api/v1/reports/generate",
        json={
            "report_type": "revenue",
            "format": "pdf",
            "platform": "All",
            "date_range": "30d",
        },
        headers=headers,
    )
    assert pdf_res.status_code == 200
    assert "application/pdf" in pdf_res.headers.get("content-type", "")
    assert "attachment;" in pdf_res.headers.get("content-disposition", "")
    assert pdf_res.content[:4] == b"%PDF"

    # 2. Generate Excel (.xlsx) report
    xlsx_res = client.post(
        "/api/v1/reports/generate",
        json={
            "report_type": "analytics",
            "format": "xlsx",
            "platform": "YouTube",
            "date_range": "30d",
        },
        headers=headers,
    )
    assert xlsx_res.status_code == 200
    assert "spreadsheetml.sheet" in xlsx_res.headers.get("content-type", "")
    assert "attachment;" in xlsx_res.headers.get("content-disposition", "")
    assert xlsx_res.content[:2] == b"PK"

    # 3. Verify ReportHistory logged & re-download works
    hist_res = client.get("/api/v1/reports/history", headers=headers)
    assert hist_res.status_code == 200
    history = hist_res.json()
    assert len(history) >= 2
    latest_id = history[0]["id"]

    dl_res = client.get(f"/api/v1/reports/history/{latest_id}/download", headers=headers)
    assert dl_res.status_code == 200
    assert len(dl_res.content) > 100


def test_report_schedule_save(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    res = client.post(
        "/api/v1/reports/schedule",
        json={
            "report_type": "revenue",
            "format": "xlsx",
            "platform": "All",
            "frequency": "monthly",
            "is_enabled": True,
        },
        headers=headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["frequency"] == "monthly"
    assert data["format"] == "xlsx"
    assert data["is_enabled"] is True
