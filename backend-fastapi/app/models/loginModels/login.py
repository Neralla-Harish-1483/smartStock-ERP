from pydantic import BaseModel

class LoginRequest(BaseModel):
    username: str
    password: str

class EmailRequest(BaseModel):
    email: str

class LogoutRequest(BaseModel):
    userid: int

class ResetRequest(BaseModel):
    email: str
    password: str
