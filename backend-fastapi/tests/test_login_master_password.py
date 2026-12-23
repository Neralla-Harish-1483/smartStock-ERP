from types import SimpleNamespace
import unittest
from unittest.mock import patch

from app.models.loginModels.login import EmailRequest
from app.services.login_service import check_email_service


class CheckEmailServiceTests(unittest.TestCase):
    def make_db(self, user):
        db = unittest.mock.MagicMock()
        db.query.return_value.filter.return_value.first.return_value = user
        return db

    @patch("app.services.login_service.send_master_password", return_value=True)
    @patch(
        "app.services.login_service.hash_temporary_password",
        return_value="new-hash",
    )
    @patch("app.services.login_service.generate_password", return_value="Temp#1234")
    def test_master_detection_emails_and_stores_temporary_password(
        self,
        generate_password,
        hash_password,
        send_master_password,
    ):
        user = SimpleNamespace(role_id=1, password="old-hash")
        db = self.make_db(user)

        response = check_email_service(EmailRequest(email="master@example.com"), db)

        self.assertTrue(response["isMaster"])
        self.assertTrue(response["emailSent"])
        self.assertEqual(user.password, "new-hash")
        send_master_password.assert_called_once_with(
            "master@example.com",
            "Temp#1234",
        )
        db.commit.assert_called_once()

    @patch("app.services.login_service.send_master_password", return_value=False)
    @patch(
        "app.services.login_service.hash_temporary_password",
        return_value="new-hash",
    )
    @patch("app.services.login_service.generate_password", return_value="Temp#1234")
    def test_mail_failure_restores_previous_password_hash(
        self,
        generate_password,
        hash_password,
        send_master_password,
    ):
        user = SimpleNamespace(role_id=1, password="old-hash")
        db = self.make_db(user)

        response = check_email_service(EmailRequest(email="master@example.com"), db)

        self.assertTrue(response["isMaster"])
        self.assertFalse(response["emailSent"])
        self.assertEqual(user.password, "old-hash")
        self.assertEqual(db.commit.call_count, 2)


if __name__ == "__main__":
    unittest.main()
