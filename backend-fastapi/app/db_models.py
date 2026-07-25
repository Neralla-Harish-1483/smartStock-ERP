from sqlalchemy import Column, Integer, String, Boolean, DateTime
from app.env import Base
from sqlalchemy.sql import func


class TUsers(Base):

    __tablename__ = "t_users"

    userid = Column(Integer, primary_key=True, index=True)

    username = Column(String(150), unique=True, nullable=False)

    firstname = Column(String(100), nullable=False)

    lastname = Column(String(100))

    mobilenumber = Column(String(15))

    password = Column(String(255), nullable=False)

    role = Column(String(50), nullable=False)

    isactive = Column(Boolean, default=True)

    createddate = Column(DateTime(timezone=True), server_default=func.now())

    modifieddate = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )