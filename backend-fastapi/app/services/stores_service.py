from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from app.db_models import TStores

def get_all_stores(db: Session):
    print("Fetching all stores from the database...")

    stores = (
        db.query(TStores)
        .all()
    )
    return {
        "status" : "true",
        "data" : stores
    }