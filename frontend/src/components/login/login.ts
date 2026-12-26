import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../services/login.service/auth.service';
import { GetLoginFromTokenService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  username: string = '';
  password: string = '';

  rememberMe: boolean = true;
  passwordVisible: boolean = false;
  confirmPassword: string = '';
  confirmPasswordVisible: boolean = false;

  isLoading: boolean = false;

  emailError: string = '';
  passwordError: string = '';
  loginError: string = '';

  isMasterUser: boolean = false;
  loginforgotToggling = signal(false);
  emailValid = signal(false);
  emailExists = signal(false);
  isMasterAccount = signal(false);
  resultStatus = signal(false);
  resultIsMaster = signal(false);
  masterPasswordEmailSent: boolean = false;
  
  // Track if email check is in progress
  isCheckingEmail: boolean = false;

  constructor(
    private router: Router,
    private apiService: AuthService,
    private snackBar: MatSnackBar,
    private authService: GetLoginFromTokenService
  ) {}

  get isValidEmail(): boolean {
    const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return pattern.test(this.username);
  }

  isPasswordValid(): boolean {
    return this.password.length >= 6 && this.password === this.confirmPassword;
  }

  onEmailChange(): void {
    this.emailError = '';
    this.passwordError = '';
    this.loginError = '';
    this.isMasterUser = false;
    this.isMasterAccount.set(false);
    this.masterPasswordEmailSent = false;
    
    // Reset email verification states
    this.emailValid.set(false);
    this.emailExists.set(false);
    
    // Reset password fields in forgot password mode
    if (this.loginforgotToggling()) {
      this.password = '';
      this.confirmPassword = '';
    }
  }

  onEmailBlur(): void {
    if (!this.username) {
      return;
    }

    if (!this.isValidEmail) {
      this.emailError = 'Please enter a valid email address';
      this.emailValid.set(false);
      this.emailExists.set(false);
      return;
    }

    // Always check email existence for both login and forgot password modes
    if (!this.isCheckingEmail && !this.emailValid()) {
      this.checkEmailExists();
    }
  }

  checkEmailExists(): void {
    this.isCheckingEmail = true;
    this.isLoading = true;
    this.emailValid.set(false);
    this.emailExists.set(false);
    this.isMasterAccount.set(false);
    this.masterPasswordEmailSent = false;

    this.apiService.checkEmail({
      email: this.username
    }).subscribe({
      next: (res: any) => {
        this.isCheckingEmail = false;
        this.isLoading = false;
        
        console.log('Email check response:', res);
        
        if (res.status && res.isMaster) {
          // This is a master account
          this.isMasterAccount.set(true);
          this.masterPasswordEmailSent = res.emailSent === true;
          this.emailValid.set(true); // Mark as valid for login
          this.emailExists.set(true);
          this.resultIsMaster.set(true);
          
          this.snackBar.open(
            res.message ||
              (this.masterPasswordEmailSent
                ? "Temporary password sent to your email."
                : "Email could not be sent; your existing password is unchanged."),
            "Close",
            { duration: 3000 }
          );
          
          // Clear any email error
          this.emailError = '';
          
        } else if (res.status === true) {
          // Regular user - email exists
          this.emailValid.set(true);
          this.emailExists.set(true);
          this.resultStatus.set(res.status);
          this.resultIsMaster.set(false);
          this.isMasterAccount.set(false);
          
          console.log('Email verified successfully');
          
          // Show different messages based on mode
          if (this.loginforgotToggling()) {
            this.snackBar.open(
              "Email verified. Please enter your new password.",
              "Close",
              { duration: 2000 }
            );
          } else {
            this.snackBar.open(
              "Email verified. Please enter your password.",
              "Close",
              { duration: 1500 }
            );
          }
        } else {
          // Email doesn't exist
          this.emailExists.set(false);
          this.emailValid.set(false);
          this.isMasterAccount.set(false);
          this.emailError = 'Email address not found in our system';
          this.snackBar.open(
            "Email not found. Please check and try again.",
            "Close",
            { duration: 3000 }
          );
        }
      },
      error: (error) => {
        this.isCheckingEmail = false;
        this.isLoading = false;
        this.emailExists.set(false);
        this.emailValid.set(false);
        this.isMasterAccount.set(false);
        this.snackBar.open(
          "Error checking email. Please try again.",
          "Close",
          { duration: 3000 }
        );
        console.error('Email check error:', error);
      }
    });
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  checkPasswordMatch(): void {
    // This is called on input to update UI
  }

  onLogin() {
    // Validate email format
    if (!this.username || !this.isValidEmail) {
      this.snackBar.open(
        "Please enter a valid email address",
        "Close",
        { duration: 3000 }
      );
      return;
    }

    if (this.isCheckingEmail) {
      return;
    }

    // For master accounts, skip email verification check
    if (this.isMasterAccount()) {
      // Proceed directly to login for master accounts
      this.proceedWithLogin();
      return;
    }

    // For regular users, check if email exists
    if (!this.emailValid()) {
      this.checkEmailExists();
      return;
    } else {
      this.proceedWithLogin();
    }
  }

  private proceedWithLogin(): void {
    // Validate password
    if (!this.password || this.password.length < 6) {
      this.snackBar.open(
        "Please enter a valid password (minimum 6 characters)",
        "Close",
        { duration: 3000 }
      );
      return;
    }

    const data = {
      username: this.username,
      password: this.password
    };

    this.isLoading = true;

    this.apiService.login(data).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        
        if (res.status) {
          this.authService.login(res.access_token);
          localStorage.setItem("token", res.access_token);


          this.snackBar.open(
            "Login Successful",
            "Close",
            { duration: 3000 }
          );

          const roleName = (this.authService.currentUser()?.role_name ?? '')
            .toUpperCase()
            .replace(/_/g, ' ');
          this.router.navigate([
            this.authService.currentUser()?.pharmacy_staff ? '/store-team' :
            roleName === 'SHOP OWNER' || roleName === 'STORE OWNER'
              ? '/store-dashboard'
              : '/landingpage',
          ]);
          
        } else {
          this.snackBar.open(
            res.message || "Invalid credentials",
            "Close",
            { duration: 3000 }
          );
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.snackBar.open(
          "Server Error. Please try again later.",
          "Close",
          { duration: 3000 }
        );
        console.error('Login error:', error);
      }
    });
  }

  onResetPassword() {
    // Validate password
    if (!this.password || this.password.length < 6) {
      this.snackBar.open(
        "Password must be at least 6 characters long",
        "Close",
        { duration: 3000 }
      );
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.snackBar.open(
        "Password and Confirm Password do not match",
        "Close",
        { duration: 3000 }
      );
      return;
    }

    const resetData = {
      email: this.username,
      password: this.password
    };

    this.isLoading = true;

    this.apiService.resetPassword(resetData).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        
        if (res.status) {
          this.snackBar.open(
            "Password reset successful! Please login with your new password.",
            "Close",
            { duration: 4000 }
          );
          
          // Reset to login mode
          this.loginforgotToggling.set(false);
          this.password = '';
          this.confirmPassword = '';
          this.emailExists.set(false);
          this.emailValid.set(false);
          this.isMasterAccount.set(false);
          
          // Navigate to login
          this.router.navigate(['/login']);
        } else {
          this.snackBar.open(
            res.message || "Failed to reset password",
            "Close",
            { duration: 3000 }
          );
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.snackBar.open(
          "Server Error. Please try again later.",
          "Close",
          { duration: 3000 }
        );
        console.error('Reset password error:', error);
      }
    });
  }

  onForgotPassword(event: Event): void {
    event.preventDefault();
    console.log("Forgot password clicked");
    
    // Reset states
    this.password = '';
    this.confirmPassword = '';
    this.emailValid.set(false);
    this.emailExists.set(false);
    this.isMasterAccount.set(false);
    this.emailError = '';
    
    // Toggle to forgot mode
    this.loginforgotToggling.set(true);
  }

  backToLogin(event: Event): void {
    event.preventDefault();
    
    // Reset all states
    this.loginforgotToggling.set(false);
    this.password = '';
    this.confirmPassword = '';
    this.emailValid.set(false);
    this.emailExists.set(false);
    this.isMasterAccount.set(false);
    this.emailError = '';
    this.passwordError = '';
    
    // Navigate to login page if needed
    this.router.navigate(['/login']);
  }

  onSignUp(event: Event): void {
    event.preventDefault();
    this.router.navigate(['/signup']);
  }

  handleImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
  }
}