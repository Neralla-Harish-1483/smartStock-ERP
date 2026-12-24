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