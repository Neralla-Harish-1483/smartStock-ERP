# import secrets
# import string

# def generate_password(length=8):
#     characters = string.ascii_letters + string.digits
#     return ''.join(secrets.choice(characters) for _ in range(length))


import secrets
import string

from passlib.context import CryptContext


pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


def generate_password(length=12):
    """
    Generate a secure random temporary password.
    """

    characters = (
        string.ascii_letters +
        string.digits +
        "!@#$%^&*"
    )

    return ''.join(
        secrets.choice(characters)
        for _ in range(length)
    )


def hash_password(password: str):
    """
    Hash password before storing it in database.
    """

    return pwd_context.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
):
    """
    Verify login password against stored hash.
    """

    return pwd_context.verify(
        plain_password,
        hashed_password
    )