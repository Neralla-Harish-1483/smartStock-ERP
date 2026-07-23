from fastapi import FastAPI

app = FastAPI(
    title="SmartStock ERP API"
)


@app.get("/")
def home():
    return {
        "message": "SmartStock ERP Backend Running"
    }