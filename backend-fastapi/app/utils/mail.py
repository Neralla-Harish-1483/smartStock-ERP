import os
import smtplib
from email.mime.text import MIMEText
from dotenv import load_dotenv

loaded = load_dotenv()

EMAIL = os.getenv("EMAIL_ADDRESS")
PASSWORD = os.getenv("EMAIL_PASSWORD")

print("ENV Loaded :", loaded)
print("EMAIL :", os.getenv("EMAIL_ADDRESS"))
print("PASSWORD :", os.getenv("EMAIL_PASSWORD"))

def send_master_password(receiver, password):

    print("Receiver :", receiver)
    print("EMAIL :", EMAIL)
    print("PASSWORD :", PASSWORD)

    subject = "SmartStock ERP - Login Password"

    body = f"""
Hello Master,

Your temporary login password is:

{password}

This password is valid for 5 minutes.

Regards,
SmartStock ERP
"""

    msg = MIMEText(body)

    msg["Subject"] = subject
    msg["From"] = EMAIL
    msg["To"] = receiver

    try:

        server = smtplib.SMTP("smtp.gmail.com", 587)

        server.starttls()

        server.login(EMAIL, PASSWORD)

        server.send_message(msg)

        server.quit()

        print("✅ Email Sent Successfully")

    except Exception as e:

        print("❌ Mail Error :", e)