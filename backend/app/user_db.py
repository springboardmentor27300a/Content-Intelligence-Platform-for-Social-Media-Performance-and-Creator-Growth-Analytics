"""SQLite persistence, PBKDF2 hashing, per-user INR plans, and payment approvals."""

from pathlib import Path
import datetime
import hashlib
import json
import secrets
import sqlite3
from typing import Optional, Dict, Any, List

DATABASE_PATH = Path(__file__).resolve().parent.parent / "users.db"

ALL_PLATFORMS: List[str] = [
    "YouTube",
    "Instagram",
    "TikTok",
    "Facebook",
    "X (Twitter)",
    "LinkedIn",
]

# Monthly API pricing in INR
PLATFORM_PRICES: Dict[str, int] = {
    "YouTube": 1499,
    "Instagram": 1499,
    "TikTok": 1499,
    "Facebook": 999,
    "X (Twitter)": 999,
    "LinkedIn": 1499,
}


def get_db() -> sqlite3.Connection:
    connection = sqlite3.connect(str(DATABASE_PATH))
    connection.row_factory = sqlite3.Row
    return connection


def init_users_table() -> None:
    """Create users & payment_requests tables and safely migrate columns."""
    with get_db() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL
            )
            """
        )
        existing_cols = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(users)").fetchall()
        }
        optional_cols = {
            "role": "TEXT DEFAULT 'Creator'",
            "channel_name": "TEXT DEFAULT ''",
            "bio": "TEXT DEFAULT 'Building shortform stories & tracking creator growth.'",
            "tier": "TEXT DEFAULT 'No Active Plan'",
            "plan": "TEXT DEFAULT 'No Active Plan'",
            "monthly_spend": "INTEGER DEFAULT 0",
            "unlocked_platforms": "TEXT DEFAULT '[]'",
        }
        for col_name, col_def in optional_cols.items():
            if col_name not in existing_cols:
                connection.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS payment_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                user_name TEXT NOT NULL,
                user_role TEXT NOT NULL,
                request_type TEXT NOT NULL,
                requested_platforms TEXT NOT NULL,
                requested_plan TEXT NOT NULL,
                amount_inr INTEGER NOT NULL,
                payment_reference TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending',
                created_at TEXT NOT NULL,
                reviewed_at TEXT,
                reviewed_by TEXT
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS live_api_configs (
                platform TEXT PRIMARY KEY,
                api_key_or_token TEXT NOT NULL DEFAULT '',
                enabled INTEGER NOT NULL DEFAULT 1,
                last_live_status TEXT NOT NULL DEFAULT 'Not configured',
                updated_at TEXT NOT NULL DEFAULT ''
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS user_platform_handles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                platform TEXT NOT NULL,
                handle TEXT NOT NULL DEFAULT '',
                followers_count INTEGER NOT NULL DEFAULT 0,
                views_count INTEGER NOT NULL DEFAULT 0,
                last_live_status TEXT NOT NULL DEFAULT '',
                last_synced TEXT NOT NULL DEFAULT '',
                videos_json TEXT NOT NULL DEFAULT '[]',
                UNIQUE(user_email, platform)
            )
            """
        )
        handle_cols = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(user_platform_handles)").fetchall()
        }
        if "videos_json" not in handle_cols:
            connection.execute("ALTER TABLE user_platform_handles ADD COLUMN videos_json TEXT NOT NULL DEFAULT '[]'")
        if "access_token" not in handle_cols:
            connection.execute("ALTER TABLE user_platform_handles ADD COLUMN access_token TEXT NOT NULL DEFAULT ''")

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS tracked_handles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                platform TEXT NOT NULL,
                handle TEXT NOT NULL,
                label TEXT NOT NULL DEFAULT '',
                followers_count INTEGER NOT NULL DEFAULT 0,
                views_count INTEGER NOT NULL DEFAULT 0,
                avg_engagement REAL NOT NULL DEFAULT 0.0,
                peak_time TEXT NOT NULL DEFAULT '',
                last_live_status TEXT NOT NULL DEFAULT '',
                last_synced TEXT NOT NULL DEFAULT '',
                videos_json TEXT NOT NULL DEFAULT '[]',
                UNIQUE(user_email, platform, handle)
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS agency_deliverables (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                creator_handle TEXT NOT NULL,
                brand_name TEXT NOT NULL,
                deliverable TEXT NOT NULL,
                deal_value_inr INTEGER NOT NULL DEFAULT 0,
                commission_pct INTEGER NOT NULL DEFAULT 15,
                due_date TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'In Progress',
                created_at TEXT NOT NULL DEFAULT ''
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS marketing_campaigns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                campaign_name TEXT NOT NULL,
                campaign_type TEXT NOT NULL DEFAULT 'PR Launch',
                target_handle TEXT NOT NULL DEFAULT '',
                budget_inr INTEGER NOT NULL DEFAULT 0,
                target_reach INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Active',
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT ''
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS sponsorship_deals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                brand_name TEXT NOT NULL,
                campaign_title TEXT NOT NULL,
                platform TEXT NOT NULL DEFAULT 'YouTube',
                deal_value REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'In Discussion',
                deliverables TEXT NOT NULL DEFAULT '',
                due_date TEXT NOT NULL DEFAULT '',
                source TEXT NOT NULL DEFAULT 'Sponsorships',
                created_at TEXT NOT NULL DEFAULT ''
            )
            """
        )

        # Normalize legacy plan labels and USD-scale monthly_spend values
        rows = connection.execute("SELECT id, role, unlocked_platforms, monthly_spend, plan FROM users").fetchall()
        for r in rows:
            role = r["role"] or "Creator"
            unlocked = _parse_platforms(r["unlocked_platforms"], role)
            plan, inr_spend = compute_spend_and_plan(unlocked, role)
            if role == "Administrator":
                connection.execute(
                    "UPDATE users SET plan = ?, monthly_spend = 0, unlocked_platforms = ? WHERE id = ?",
                    (plan, json.dumps(ALL_PLATFORMS), r["id"]),
                )
            elif r["plan"] == "Free (No APIs)" or (r["monthly_spend"] is not None and 0 < r["monthly_spend"] < 100):
                connection.execute(
                    "UPDATE users SET plan = ?, monthly_spend = ?, tier = ? WHERE id = ?",
                    (plan, inr_spend, plan, r["id"]),
                )


def _parse_platforms(raw: Optional[str], role: str) -> List[str]:
    if role == "Administrator":
        return list(ALL_PLATFORMS)
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return [p for p in parsed if p in ALL_PLATFORMS]
    except Exception:
        pass
    return []


def compute_spend_and_plan(platforms: List[str], role: str) -> tuple[str, int]:
    if role == "Administrator":
        return "Administrator All-Access", 0
    count = len(platforms)
    if count == 0:
        return "No Active Plan", 0
    if count == len(ALL_PLATFORMS):
        return "Pro All-Access (6 APIs)", 6999
    if count == 3 and set(platforms) == {"YouTube", "Instagram", "TikTok"}:
        return "Growth Bundle (3 APIs)", 3999
    if count == 1:
        return f"{platforms[0]} Only", PLATFORM_PRICES.get(platforms[0], 1499)
    total = sum(PLATFORM_PRICES.get(p, 1499) for p in platforms)
    return f"Custom ({count} APIs)", total


init_users_table()


def hash_password(password: str, salt: str) -> str:
    """Hash password with PBKDF2-HMAC-SHA256 (200,000 iterations)."""
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        200000,
    ).hex()


def verify_user_password(plain_password: str, stored_hash: str, salt: str) -> bool:
    entered_hash = hash_password(plain_password, salt)
    return secrets.compare_digest(entered_hash, stored_hash)


def row_to_public_user(row: sqlite3.Row) -> Dict[str, Any]:
    data = dict(row)
    name = data.get("name") or "User"
    role = data.get("role") or "Creator"
    channel_name = data.get("channel_name") or f"{name} Studio"
    bio = data.get("bio") or "Digital creator tracking multi-platform growth and engagement."
    unlocked = _parse_platforms(data.get("unlocked_platforms"), role)
    computed_plan, computed_spend = compute_spend_and_plan(unlocked, role)
    plan = data.get("plan") or computed_plan
    monthly_spend = (
        0
        if role == "Administrator"
        else (data["monthly_spend"] if data.get("monthly_spend") is not None else computed_spend)
    )

    return {
        "id": data["id"],
        "name": name,
        "username": name,
        "email": data["email"],
        "role": role,
        "channel_name": channel_name,
        "bio": bio,
        "tier": data.get("tier") or plan,
        "plan": plan,
        "monthly_spend": monthly_spend,
        "unlocked_platforms": unlocked,
        "joined_at": "Active Member",
    }


def get_user_by_email(email: str) -> Optional[sqlite3.Row]:
    normalized = email.strip().lower()
    with get_db() as connection:
        return connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()


def create_user(
    name: str,
    email: str,
    password: str,
    role: str = "Creator",
    channel_name: Optional[str] = None,
    bio: Optional[str] = None,
    unlocked_platforms: Optional[List[str]] = None,
) -> Dict[str, Any]:
    clean_name = name.strip()
    clean_email = email.strip().lower()
    salt = secrets.token_hex(16)
    password_hash = hash_password(password, salt)
    resolved_channel = (channel_name or f"{clean_name} Studio").strip()
    resolved_bio = (bio or "Digital creator tracking multi-platform growth and engagement.").strip()

    if role == "Administrator":
        initial_platforms = list(ALL_PLATFORMS)
    elif unlocked_platforms is not None:
        initial_platforms = [p for p in unlocked_platforms if p in ALL_PLATFORMS]
    else:
        initial_platforms = []

    plan, monthly_spend = compute_spend_and_plan(initial_platforms, role)

    with get_db() as connection:
        cursor = connection.execute(
            """
            INSERT INTO users (
                name, email, password_hash, salt, role, channel_name, bio, tier,
                plan, monthly_spend, unlocked_platforms
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                clean_name,
                clean_email,
                password_hash,
                salt,
                role,
                resolved_channel,
                resolved_bio,
                plan,
                plan,
                monthly_spend,
                json.dumps(initial_platforms),
            ),
        )
        new_id = cursor.lastrowid
        row = connection.execute(
            "SELECT * FROM users WHERE id = ?",
            (new_id,),
        ).fetchone()
    return row_to_public_user(row)


def update_user_role(email: str, role: str) -> Optional[Dict[str, Any]]:
    normalized = email.strip().lower()
    with get_db() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()
        if not row:
            return None
        unlocked = _parse_platforms(row["unlocked_platforms"], role)
        plan, spend = compute_spend_and_plan(unlocked, role)
        connection.execute(
            """
            UPDATE users
            SET role = ?, unlocked_platforms = ?, plan = ?, monthly_spend = ?, tier = ?
            WHERE email = ?
            """,
            (role, json.dumps(unlocked), plan, spend, plan, normalized),
        )
        updated = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()
    return row_to_public_user(updated)


def update_user_access(
    email: str,
    unlocked_platforms: List[str],
    plan: Optional[str] = None,
    monthly_spend: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    normalized = email.strip().lower()
    with get_db() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()
        if not row:
            return None
        role = row["role"] or "Creator"
        clean_platforms = (
            list(ALL_PLATFORMS)
            if role == "Administrator"
            else [p for p in unlocked_platforms if p in ALL_PLATFORMS]
        )
        ordered_platforms = [p for p in ALL_PLATFORMS if p in clean_platforms]
        computed_plan, computed_spend = compute_spend_and_plan(ordered_platforms, role)
        resolved_plan = plan or computed_plan
        resolved_spend = monthly_spend if monthly_spend is not None else computed_spend

        connection.execute(
            """
            UPDATE users
            SET unlocked_platforms = ?, plan = ?, monthly_spend = ?, tier = ?
            WHERE email = ?
            """,
            (
                json.dumps(ordered_platforms),
                resolved_plan,
                resolved_spend,
                resolved_plan,
                normalized,
            ),
        )
        updated = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()
    return row_to_public_user(updated)


def update_user_profile(
    email: str, channel_name: Optional[str], bio: Optional[str]
) -> Optional[Dict[str, Any]]:
    normalized = email.strip().lower()
    with get_db() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()
        if not row:
            return None
        new_channel = channel_name if channel_name is not None else row["channel_name"]
        new_bio = bio if bio is not None else row["bio"]
        connection.execute(
            "UPDATE users SET channel_name = ?, bio = ? WHERE email = ?",
            (new_channel, new_bio, normalized),
        )
        updated = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized,),
        ).fetchone()
    return row_to_public_user(updated)


def list_users() -> List[Dict[str, Any]]:
    with get_db() as connection:
        rows = connection.execute(
            """
            SELECT id, name, email, role, channel_name, bio, tier, plan, monthly_spend, unlocked_platforms
            FROM users
            ORDER BY id DESC
            """
        ).fetchall()
    return [row_to_public_user(row) for row in rows]


# ---------- PAYMENT APPROVAL REQUESTS ----------

def _row_to_request(row: sqlite3.Row) -> Dict[str, Any]:
    data = dict(row)
    try:
        platforms = json.loads(data["requested_platforms"])
    except Exception:
        platforms = []
    return {
        "id": data["id"],
        "user_email": data["user_email"],
        "user_name": data["user_name"],
        "user_role": data["user_role"],
        "request_type": data["request_type"],
        "requested_platforms": platforms,
        "requested_plan": data["requested_plan"],
        "amount_inr": data["amount_inr"],
        "payment_reference": data["payment_reference"],
        "status": data["status"],
        "created_at": data["created_at"],
        "reviewed_at": data["reviewed_at"],
        "reviewed_by": data["reviewed_by"],
    }


def create_payment_request(
    user: Dict[str, Any],
    request_type: str,
    requested_platforms: List[str],
    requested_plan: str,
    amount_inr: int,
    payment_reference: Optional[str] = None,
) -> Dict[str, Any]:
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    ref = payment_reference or f"UPI-{secrets.token_hex(4).upper()}"
    with get_db() as connection:
        cursor = connection.execute(
            """
            INSERT INTO payment_requests (
                user_email, user_name, user_role, request_type,
                requested_platforms, requested_plan, amount_inr,
                payment_reference, status, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
            """,
            (
                user["email"],
                user["name"],
                user["role"],
                request_type,
                json.dumps(requested_platforms),
                requested_plan,
                amount_inr,
                ref,
                now_str,
            ),
        )
        req_id = cursor.lastrowid
        row = connection.execute(
            "SELECT * FROM payment_requests WHERE id = ?",
            (req_id,),
        ).fetchone()
    return _row_to_request(row)


def list_payment_requests(user_email: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_db() as connection:
        if user_email:
            rows = connection.execute(
                "SELECT * FROM payment_requests WHERE user_email = ? ORDER BY id DESC",
                (user_email.strip().lower(),),
            ).fetchall()
        else:
            rows = connection.execute(
                "SELECT * FROM payment_requests ORDER BY id DESC"
            ).fetchall()
    return [_row_to_request(r) for r in rows]


def get_payment_request(request_id: int) -> Optional[Dict[str, Any]]:
    with get_db() as connection:
        row = connection.execute(
            "SELECT * FROM payment_requests WHERE id = ?",
            (request_id,),
        ).fetchone()
    return _row_to_request(row) if row else None


def approve_payment_request(
    request_id: int, admin_email: str
) -> Optional[tuple[Dict[str, Any], Dict[str, Any]]]:
    req = get_payment_request(request_id)
    if not req:
        return None
    if req["status"] != "Pending":
        user_row = get_user_by_email(req["user_email"])
        return req, (row_to_public_user(user_row) if user_row else {})

    user_row = get_user_by_email(req["user_email"])
    if not user_row:
        return None
    target_user = row_to_public_user(user_row)

    if req["request_type"] == "unlock_platform":
        merged = list(target_user["unlocked_platforms"])
        for p in req["requested_platforms"]:
            if p not in merged and p in ALL_PLATFORMS:
                merged.append(p)
        new_plan, new_spend = compute_spend_and_plan(merged, target_user["role"])
    else:
        merged = [p for p in req["requested_platforms"] if p in ALL_PLATFORMS]
        new_plan = req["requested_plan"]
        new_spend = req["amount_inr"]

    updated_user = update_user_access(
        target_user["email"],
        unlocked_platforms=merged,
        plan=new_plan,
        monthly_spend=new_spend,
    )

    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    with get_db() as connection:
        connection.execute(
            """
            UPDATE payment_requests
            SET status = 'Approved', reviewed_at = ?, reviewed_by = ?
            WHERE id = ?
            """,
            (now_str, admin_email, request_id),
        )
        updated_req_row = connection.execute(
            "SELECT * FROM payment_requests WHERE id = ?",
            (request_id,),
        ).fetchone()

    return _row_to_request(updated_req_row), updated_user


def reject_payment_request(
    request_id: int, admin_email: str
) -> Optional[Dict[str, Any]]:
    req = get_payment_request(request_id)
    if not req:
        return None
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    with get_db() as connection:
        connection.execute(
            """
            UPDATE payment_requests
            SET status = 'Rejected', reviewed_at = ?, reviewed_by = ?
            WHERE id = ?
            """,
            (now_str, admin_email, request_id),
        )
        updated_req_row = connection.execute(
            "SELECT * FROM payment_requests WHERE id = ?",
            (request_id,),
        ).fetchone()
    return _row_to_request(updated_req_row)
