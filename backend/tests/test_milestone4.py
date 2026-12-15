"""Milestone 4 Automated Test Suite: End-to-End API & Workflow Validation."""

import unittest
from fastapi.testclient import TestClient

from app.main import app
from app.user_db import get_db


class TestCreatorIQMilestone4(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.creator_email = "m4_creator_test@example.com"
        cls.admin_email = "m4_admin_test@example.com"
        cls.password = "TestPass@123"

        # Clean up any leftover test rows before starting
        with get_db() as conn:
            for tbl in ("users", "user_platform_handles", "tracked_handles", "agency_deliverables", "marketing_campaigns", "sponsorship_deals"):
                col = "email" if tbl == "users" else "user_email"
                conn.execute(f"DELETE FROM {tbl} WHERE {col} IN (?, ?)", (cls.creator_email, cls.admin_email))
            conn.commit()

        # Register Creator & Admin test accounts
        r1 = cls.client.post("/api/register", json={
            "name": "M4 Creator",
            "email": cls.creator_email,
            "password": cls.password,
            "role": "Creator",
        })
        assert r1.status_code in (200, 201), r1.text
        cls.creator_token = r1.json()["access_token"]

        r2 = cls.client.post("/api/register", json={
            "name": "M4 Admin",
            "email": cls.admin_email,
            "password": cls.password,
            "role": "Administrator",
        })
        assert r2.status_code in (200, 201), r2.text
        cls.admin_token = r2.json()["access_token"]

    @classmethod
    def tearDownClass(cls):
        with get_db() as conn:
            for tbl in ("users", "user_platform_handles", "tracked_handles", "agency_deliverables", "marketing_campaigns", "sponsorship_deals"):
                col = "email" if tbl == "users" else "user_email"
                conn.execute(f"DELETE FROM {tbl} WHERE {col} IN (?, ?)", (cls.creator_email, cls.admin_email))
            conn.commit()

    def test_01_health_and_milestones(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "online")

        ms = self.client.get("/api/milestones")
        self.assertEqual(ms.status_code, 200)
        data = ms.json()
        for key in ("milestone_1", "milestone_2", "milestone_3", "milestone_4"):
            self.assertIn(key, data)

    def test_02_rbac_blocks_non_admin_from_api_control(self):
        res = self.client.post(
            "/api/social/connect/YouTube",
            json={"api_key_or_token": "fake"},
            headers={"Authorization": f"Bearer {self.creator_token}"},
        )
        self.assertEqual(res.status_code, 403)

    def test_03_admin_toggles_instagram_without_key(self):
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        res = self.client.post("/api/social/connect/Instagram", json={}, headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["platform"]["requires_user_token"])

    def test_04_revenue_and_reports_workflow(self):
        headers = {"Authorization": f"Bearer {self.creator_token}"}
        # Create sponsorship deal
        d = self.client.post(
            "/api/revenue/deal",
            json={
                "brand_name": "M4 Brand",
                "campaign_title": "Launch Video",
                "platform": "YouTube",
                "deal_value": 45000,
                "source": "Sponsorships",
            },
            headers=headers,
        )
        self.assertEqual(d.status_code, 200)
        deal_id = d.json()["id"]

        # Update status
        upd = self.client.patch(
            f"/api/revenue/deal/{deal_id}/status",
            json={"status": "Payment Received"},
            headers=headers,
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["status"], "Payment Received")

        # Summary reflects real deal
        summary = self.client.get("/api/revenue/summary", headers=headers)
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(summary.json()["payouts_cleared"], 45000.0)

        # Report summary & CSV export
        rep = self.client.get("/api/reports/summary", headers=headers)
        self.assertEqual(rep.status_code, 200)
        self.assertEqual(rep.json()["total_revenue_inr"], 45000.0)

        csv_res = self.client.get("/api/reports/export/csv?dataset=revenue", headers=headers)
        self.assertEqual(csv_res.status_code, 200)
        self.assertIn("M4 Brand", csv_res.text)

        # Delete deal
        dl = self.client.delete(f"/api/revenue/deal/{deal_id}", headers=headers)
        self.assertEqual(dl.status_code, 200)

    def test_05_agency_and_marketing_workflows(self):
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        # Agency deliverable
        deliv = self.client.post(
            "/api/social/agency/deliverables",
            json={
                "creator_handle": "@mrbeast",
                "brand_name": "TestBrand",
                "deliverable": "1x Integration",
                "deal_value_inr": 100000,
                "commission_pct": 15,
            },
            headers=headers,
        )
        self.assertEqual(deliv.status_code, 200)
        deliv_id = deliv.json()["id"]
        self.assertEqual(self.client.delete(f"/api/social/agency/deliverables/{deliv_id}", headers=headers).status_code, 200)

        # Marketing campaign
        camp = self.client.post(
            "/api/social/marketing/campaigns",
            json={
                "campaign_name": "M4 PR Drop",
                "campaign_type": "PR Launch",
                "target_handle": "@mkbhd",
                "budget_inr": 75000,
            },
            headers=headers,
        )
        self.assertEqual(camp.status_code, 200)
        camp_id = camp.json()["id"]
        self.assertEqual(self.client.delete(f"/api/social/marketing/campaigns/{camp_id}", headers=headers).status_code, 200)


if __name__ == "__main__":
    unittest.main()
