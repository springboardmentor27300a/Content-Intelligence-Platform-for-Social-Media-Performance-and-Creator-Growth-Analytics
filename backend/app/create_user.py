import argparse
from sqlalchemy.orm import Session
from app.db.session import Base, engine, SessionLocal
from app.models.user import User
from app.core.security import hash_password

VALID_ROLES = {"creator", "agency", "marketing_team", "administrator"}


def main():
    parser = argparse.ArgumentParser(description="Create a CreatorIQ account for local testing.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--role", required=True, choices=sorted(VALID_ROLES))
    parser.add_argument("--password", required=True)
    args = parser.parse_args()

    if len(args.password) < 8:
        parser.error("Password must contain at least 8 characters.")

    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        email = args.email.lower()
        if db.query(User).filter(User.email == email).first():
            parser.error("That email already exists. Use a different email address.")
        user = User(
            name=args.name.strip(),
            email=email,
            role=args.role,
            hashed_password=hash_password(args.password),
        )
        db.add(user)
        db.commit()
        print(f"Created {args.role} account for {email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
