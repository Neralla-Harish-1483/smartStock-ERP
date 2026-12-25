import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError(
        "DATABASE_URL is required. Set it to the Supabase PostgreSQL connection string "
        "for hosted deployments or a local PostgreSQL connection string for development."
    )

# Some hosts provide the legacy postgres:// scheme, which SQLAlchemy expects as
# postgresql://. Supabase connection strings should include sslmode=require.
if database_url.startswith("postgres://"):
    database_url = "postgresql://" + database_url.removeprefix("postgres://")

engine = create_engine(
    database_url,
    connect_args={"options": "-csearch_path=smartstock"},
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
