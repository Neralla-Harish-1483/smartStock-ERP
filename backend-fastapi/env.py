from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
base_url = 'postgresql://harish:1234@localhost:5432/mydb'
engine = create_engine(base_url)
session = sessionmaker(autoflush=False,autocommit=False,bind=engine)