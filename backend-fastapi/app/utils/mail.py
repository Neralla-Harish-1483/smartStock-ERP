import os
import smtplib
import ssl
from html import escape
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

load_dotenv()

EMAIL = os.getenv("EMAIL_ADDRESS")
PASSWORD = os.getenv("EMAIL_PASSWORD")


def send_email(to_email: str, subject: str, html_content: str, plain_content: str = None):
    """
    Generic function to send emails with both HTML and plain text versions
    """
    try:
        if not EMAIL or not PASSWORD:
            raise RuntimeError("EMAIL_ADDRESS and EMAIL_PASSWORD must be configured.")

        # Create message container - the correct MIME type is multipart/alternative
        msg = MIMEMultipart('alternative')
        msg['From'] = EMAIL
        msg['To'] = to_email
        msg['Subject'] = subject

        # Add plain text version
        if plain_content:
            part1 = MIMEText(plain_content, 'plain')
            msg.attach(part1)

        # Add HTML version
        part2 = MIMEText(html_content, 'html')
        msg.attach(part2)

        # Send email
        print("1. Creating SMTP")
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=30) as server:
            print("2. Starting TLS")
            server.starttls(context=ssl.create_default_context())
            print("3. Logging in")
            server.login(EMAIL, PASSWORD)
            refused_recipients = server.send_message(msg)
            if refused_recipients:
                raise RuntimeError(
                    f"SMTP refused recipient(s): {', '.join(refused_recipients)}"
                )
        
        print(f"✅ Email sent successfully to {to_email}")
        return True
        
    except Exception as e:
        print(f"❌ Mail Error : {e}")
        return False


def send_master_password(receiver, password):
    """
    Send master user temporary password
    """

    subject = "🔐 SmartStock ERP - Temporary Password"
    html_password = escape(password)

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                      color: white; padding: 30px; text-align: center; border-radius: 5px 5px 0 0; }}
            .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }}
            .password-box {{ background: white; padding: 20px; border-radius: 5px; 
                           border-left: 4px solid #667eea; margin: 20px 0; 
                           font-size: 24px; font-weight: bold; text-align: center; 
                           color: #2d3748; letter-spacing: 2px; }}
            .footer {{ text-align: center; margin-top: 20px; color: #666; font-size: 12px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🔄 SmartStock ERP</h1>
                <p>Your Temporary Password</p>
            </div>
            <div class="content">
                <h2>Hello Master User,</h2>
                <p>Your password has been reset. Please use the following temporary password to log in:</p>
                <div class="password-box">{html_password}</div>
                <p><strong>Important:</strong></p>
                <ul>
                    <li>This password is temporary and will be required for your next login</li>
                    <li>Please change your password after logging in</li>
                    <li>If you didn't request this, please contact support immediately</li>
                </ul>
                <p>Best regards,<br><strong>SmartStock ERP Team</strong></p>
            </div>
            <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
                <p>&copy; 2024 SmartStock ERP. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    plain_content = f"""
    SmartStock ERP - Temporary Password
    ===================================
    
    Hello Master User,
    
    Your password has been reset. Please use the following temporary password to log in:
    
    Temporary Password: {password}
    
    Important:
    - This password is temporary and will be required for your next login
    - Please change your password after logging in
    - If you didn't request this, please contact support immediately
    
    Best regards,
    SmartStock ERP Team
    """
    
    return send_email(receiver, subject, html_content, plain_content)


def send_password_reset_confirmation(to_email: str, firstname: str = "User"):
    """
    Send password reset confirmation email to regular users
    """
    subject = "✅ SmartStock ERP - Password Reset Confirmation"
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #48bb78 0%, #38a169 100%); 
                      color: white; padding: 30px; text-align: center; border-radius: 5px 5px 0 0; }}
            .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }}
            .success-icon {{ font-size: 48px; text-align: center; margin: 20px 0; }}
            .button {{ display: inline-block; padding: 12px 30px; background: #667eea; 
                      color: white; text-decoration: none; border-radius: 5px; 
                      margin: 20px 0; font-weight: bold; }}
            .footer {{ text-align: center; margin-top: 20px; color: #666; font-size: 12px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>✅ Password Reset Successful</h1>
                <p>Your password has been updated</p>
            </div>
            <div class="content">
                <div class="success-icon">🔐</div>
                <h2>Hello {firstname},</h2>
                <p>We're writing to confirm that your password has been successfully reset for your SmartStock ERP account.</p>
                <p>Your account is now secure with your new password.</p>
                
                <div style="background: #ebf8ff; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #3182ce;">
                    <p style="margin: 0;"><strong>📌 Security Tips:</strong></p>
                    <ul>
                        <li>Never share your password with anyone</li>
                        <li>Use a strong, unique password</li>
                        <li>Enable two-factor authentication if available</li>
                        <li>Change your password periodically</li>
                    </ul>
                </div>
                
                <div style="text-align: center;">
                    <a href="http://localhost:4200/login" class="button">🔑 Login to SmartStock ERP</a>
                </div>
                
                <p>If you didn't request this password reset, please contact our support team immediately.</p>
                
                <p>Best regards,<br><strong>SmartStock ERP Team</strong></p>
            </div>
            <div class="footer">
                <p>This is an automated confirmation. Please do not reply to this email.</p>
                <p>&copy; 2024 SmartStock ERP. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    plain_content = f"""
    Password Reset Confirmation
    ===========================
    
    Hello {firstname},
    
    Your password has been successfully reset for your SmartStock ERP account.
    
    Your account is now secure with your new password.
    
    Security Tips:
    - Never share your password with anyone
    - Use a strong, unique password
    - Enable two-factor authentication if available
    - Change your password periodically
    
    If you didn't request this password reset, please contact our support team immediately.
    
    Best regards,
    SmartStock ERP Team
    """
    
    return send_email(to_email, subject, html_content, plain_content)

def send_supplier_credentials(
    recipient_email: str,
    supplier_name: str,
    username: str,
    temporary_password: str
):
    """
    Send supplier account credentials after supplier approval.
    """

    subject = "🔐 SmartStock ERP - Supplier Account Created"

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
            }}

            .container {{
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}

            .header {{
                background: linear-gradient(
                    135deg,
                    #667eea 0%,
                    #764ba2 100%
                );
                color: white;
                padding: 30px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}

            .content {{
                background: #f9f9f9;
                padding: 30px;
                border-radius: 0 0 5px 5px;
            }}

            .credentials {{
                background: white;
                padding: 20px;
                border-radius: 5px;
                border-left: 4px solid #667eea;
                margin: 20px 0;
            }}

            .credential-row {{
                margin: 10px 0;
                font-size: 16px;
            }}

            .password {{
                font-size: 20px;
                font-weight: bold;
                letter-spacing: 2px;
                color: #2d3748;
            }}

            .warning {{
                background: #fff5f5;
                padding: 15px;
                border-radius: 5px;
                border-left: 4px solid #e53e3e;
                margin: 20px 0;
            }}

            .footer {{
                text-align: center;
                margin-top: 20px;
                color: #666;
                font-size: 12px;
            }}
        </style>
    </head>

    <body>

        <div class="container">

            <div class="header">
                <h1>🔐 SmartStock ERP</h1>
                <p>Supplier Account Created</p>
            </div>

            <div class="content">

                <h2>Hello {supplier_name},</h2>

                <p>
                    Your supplier account has been successfully
                    created in SmartStock ERP.
                </p>

                <div class="credentials">

                    <h3>Login Credentials</h3>

                    <div class="credential-row">
                        <strong>Username:</strong>
                        {username}
                    </div>

                    <div class="credential-row">
                        <strong>Temporary Password:</strong>
                        <span class="password">
                            {temporary_password}
                        </span>
                    </div>

                </div>

                <div class="warning">

                    <strong>⚠ Important Security Information</strong>

                    <ul>
                        <li>
                            This is a temporary password.
                        </li>

                        <li>
                            You will be required to change your
                            password after your first login.
                        </li>

                        <li>
                            Do not share your login credentials
                            with anyone.
                        </li>
                    </ul>

                </div>

                <p>
                    Please use your registered email address as
                    your username when logging in.
                </p>

                <p>
                    If you did not expect this account, please
                    contact the SmartStock ERP administrator.
                </p>

                <p>
                    Best regards,<br>
                    <strong>SmartStock ERP Team</strong>
                </p>

            </div>

            <div class="footer">
                <p>
                    This is an automated message.
                    Please do not reply to this email.
                </p>

                <p>
                    &copy; 2026 SmartStock ERP.
                    All rights reserved.
                </p>
            </div>

        </div>

    </body>
    </html>
    """

    plain_content = f"""
SmartStock ERP - Supplier Account Created
==========================================

Hello {supplier_name},

Your supplier account has been successfully created.

LOGIN CREDENTIALS
-----------------

Username:
{username}

Temporary Password:
{temporary_password}


IMPORTANT
---------

- This is a temporary password.
- You will be required to change your password after your first login.
- Do not share your login credentials with anyone.

Please use your registered email address as your username.

If you did not expect this account, please contact the
SmartStock ERP administrator.

Best regards,
SmartStock ERP Team
"""

    return send_email(
        recipient_email,
        subject,
        html_content,
        plain_content
    )
def send_manufacturer_credentials(
    email: str,
    username: str,
    password: str,
    manufacturer_name: str
):
    """
    Send manufacturer account credentials after manufacturer onboarding.
    """
    subject = "🔐 SmartStock ERP - Manufacturer Account Created"

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
            }}

            .container {{
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}

            .header {{
                background: linear-gradient(
                    135deg,
                    #667eea 0%,
                    #764ba2 100%
                );
                color: white;
                padding: 30px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}

            .content {{
                background: #f9f9f9;
                padding: 30px;
                border-radius: 0 0 5px 5px;
            }}

            .credentials {{
                background: white;
                padding: 20px;
                border-radius: 5px;
                border-left: 4px solid #667eea;
                margin: 20px 0;
            }}

            .credential-row {{
                margin: 10px 0;
                font-size: 16px;
            }}

            .password {{
                font-size: 20px;
                font-weight: bold;
                letter-spacing: 2px;
                color: #2d3748;
            }}

            .warning {{
                background: #fff5f5;
                padding: 15px;
                border-radius: 5px;
                border-left: 4px solid #e53e3e;
                margin: 20px 0;
            }}

            .footer {{
                text-align: center;
                margin-top: 20px;
                color: #666;
                font-size: 12px;
            }}
        </style>
    </head>

    <body>

        <div class="container">

            <div class="header">
                <h1>🏭 SmartStock ERP</h1>
                <p>Manufacturer Account Created</p>
            </div>

            <div class="content">

                <h2>Hello {manufacturer_name},</h2>

                <p>
                    Your manufacturer account has been successfully
                    created in SmartStock ERP.
                </p>

                <div class="credentials">

                    <h3>Login Credentials</h3>

                    <div class="credential-row">
                        <strong>Username:</strong>
                        {username}
                    </div>

                    <div class="credential-row">
                        <strong>Temporary Password:</strong>
                        <span class="password">
                            {password}
                        </span>
                    </div>

                </div>

                <div class="warning">

                    <strong>⚠ Important Security Information</strong>

                    <ul>
                        <li>
                            This is a temporary password.
                        </li>

                        <li>
                            You will be required to change your
                            password after your first login.
                        </li>

                        <li>
                            Do not share your login credentials
                            with anyone.
                        </li>
                    </ul>

                </div>

                <p>
                    Please use your registered email address as
                    your username when logging in.
                </p>

                <p>
                    If you did not expect this account, please
                    contact the SmartStock ERP administrator.
                </p>

                <p>
                    Best regards,<br>
                    <strong>SmartStock ERP Team</strong>
                </p>

            </div>

            <div class="footer">
                <p>
                    This is an automated message.
                    Please do not reply to this email.
                </p>

                <p>
                    &copy; 2026 SmartStock ERP.
                    All rights reserved.
                </p>
            </div>

        </div>

    </body>
    </html>
    """

    plain_content = f"""
SmartStock ERP - Manufacturer Account Created
==============================================

Hello {manufacturer_name},

Your manufacturer account has been successfully created.

LOGIN CREDENTIALS
-----------------

Username:
{username}

Temporary Password:
{password}


IMPORTANT
---------

- This is a temporary password.
- You will be required to change your password after your first login.
- Do not share your login credentials with anyone.

Please use your registered email address as your username.

If you did not expect this account, please contact the
SmartStock ERP administrator.

Best regards,
SmartStock ERP Team
"""

    return send_email(
        email,           # to_email parameter
        subject,         # subject parameter
        html_content,    # html_content parameter
        plain_content    # plain_content parameter
    )


def send_store_onboarded_email(
    recipient_email: str,
    owner_name: str,
    store_name: str,
    store_code: str,
    temporary_password: str | None = None
):
    """
    Tell a store owner that the store is live.

    temporary_password is None when the owner already had an account; the
    existing password is then left unchanged and not mentioned.
    """

    subject = f"Your store {store_name} has been onboarded successfully".replace("\n", " ").replace("\r", " ")
    login_url = os.getenv("FRONTEND_URL", "http://localhost:4200").rstrip("/") + "/login"

    if temporary_password:
        password_row = f"""
                <tr><td style="padding:6px 0;color:#64748b;">Temporary password</td>
                    <td style="padding:6px 0;font-weight:bold;">{escape(temporary_password)}</td></tr>"""
        password_line = f"Temporary password: {temporary_password}"
        account_note = (
            "This is a temporary password. For your security, please change it as soon as "
            "possible using the \"Forgot password?\" link on the login page, and do not "
            "share it with anyone."
        )
    else:
        password_row = ""
        password_line = "Password: your existing SmartStock ERP password"
        account_note = (
            "This store has been added to your existing account. "
            "Please sign in with your current password."
        )

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,sans-serif;line-height:1.6;color:#1e293b;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;">
            <div style="background:#0f172a;color:#ffffff;padding:24px 32px;">
                <div style="font-size:20px;font-weight:bold;">SmartStock ERP</div>
                <div style="color:#cbd5e1;">Store onboarding confirmation</div>
            </div>
            <div style="padding:32px;">
                <p>Dear {escape(owner_name)},</p>
                <p>We are pleased to inform you that your store
                   <strong>{escape(store_name)}</strong> has been onboarded successfully
                   on SmartStock ERP.</p>
                <div style="background:#f8fafc;border-left:4px solid #2563eb;padding:16px 20px;">
                <strong>Your store and login details</strong>
                <table style="width:100%;">
                <tr><td style="padding:6px 0;color:#64748b;">Store name</td>
                    <td style="padding:6px 0;">{escape(store_name)}</td></tr>
                <tr><td style="padding:6px 0;color:#64748b;">Store code</td>
                    <td style="padding:6px 0;">{escape(store_code)}</td></tr>
                <tr><td style="padding:6px 0;color:#64748b;">Username</td>
                    <td style="padding:6px 0;">{escape(recipient_email)}</td></tr>{password_row}
                </table>
                </div>
                <p>{escape(account_note)}</p>
                <p style="text-align:center;margin:28px 0;">
                    <a href="{escape(login_url)}" style="background:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;text-decoration:none;font-weight:bold;">Log in to SmartStock ERP</a>
                </p>
                <p>If you were not expecting this email, please contact your SmartStock ERP administrator.</p>
                <p>Kind regards,<br><strong>SmartStock ERP Team</strong></p>
            </div>
            <div style="padding:16px 32px;background:#f8fafc;color:#64748b;font-size:12px;text-align:center;">
                This is an automated message. Please do not reply to this email.
            </div>
        </div>
    </body>
    </html>
    """

    plain_content = f"""Dear {owner_name},

We are pleased to inform you that your store {store_name} has been onboarded successfully on SmartStock ERP.

Store name: {store_name}
Store code: {store_code}
Username: {recipient_email}
{password_line}

{account_note}

Log in: {login_url}

If you were not expecting this email, please contact your SmartStock ERP administrator.

Kind regards,
SmartStock ERP Team

This is an automated message. Please do not reply to this email.
"""

    return send_email(recipient_email, subject, html_content, plain_content)
