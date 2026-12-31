
import os
from cryptography.fernet import Fernet, InvalidToken


def get_fernet():
    key = os.getenv("TOKEN_ENCRYPTION_KEY")

    if not key:
        raise RuntimeError(
            "TOKEN_ENCRYPTION_KEY is not configured."
        )

    return Fernet(key.encode())


def encrypt_token(token: str) -> str:
    if not token:
        raise ValueError("Token cannot be empty.")

    return get_fernet().encrypt(
        token.encode()
    ).decode()


def decrypt_token(encrypted_token: str) -> str:
    if not encrypted_token:
        raise ValueError("Encrypted token cannot be empty.")

    try:
        return get_fernet().decrypt(
            encrypted_token.encode()
        ).decode()
    except InvalidToken:
        raise ValueError(
            "Unable to decrypt token. Check the encryption key."
        )
