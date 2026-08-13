from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

base_url = "postgresql://harish:1234@localhost:5432/mydb"

engine = create_engine(
    base_url,
    connect_args={
        "options": "-csearch_path=smartstock"
    }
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