"""Create an administrator account.  Usage: python scripts/create_admin.py admin@example.com 'a-long-password' ["Full Name"]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.db.session import Base, engine  # noqa: E402
from app.bootstrap import ensure_admin  # noqa: E402

if len(sys.argv) < 3:
    sys.exit(__doc__)
Base.metadata.create_all(bind=engine)
print("created" if ensure_admin(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "Administrator") else "already exists")
