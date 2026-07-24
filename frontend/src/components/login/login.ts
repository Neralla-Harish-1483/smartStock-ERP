// login.component.ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Services } from '../services';
import {MatSnackBar} from '@angular/material/snack-bar';

// Simulated database of users
interface User {
  email: string;
  password: string;
  name: string;
  role: string;
}

@Component({
  selector: 'app-login',
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  username: string = '';
  password: string = '';
  rememberMe: boolean = true;
  passwordVisible: boolean = false;
  isLoading: boolean = false;
  passwordFetched: boolean = false;
  emailError: string = '';
  passwordError: string = '';
  loginError: string = '';
  emailExists: boolean = false;

  // Simulated database with sample users
  private userDatabase: User[] = [
    {
      email: 'master@gmail.com',
      password: 'Master@123',
      name: 'System Administrator',
      role: 'Admin'
    },
    {
      email: 'john.doe@company.com',
      password: 'John@2024',
      name: 'John Doe',
      role: 'Manager'
    },
    {
      email: 'jane.smith@company.com',
      password: 'Jane@2024',
      name: 'Jane Smith',
      role: 'Inventory Specialist'
    },
    {
      email: 'raj.kumar@company.com',
      password: 'Raj@2024',
      name: 'Raj Kumar',
      role: 'Warehouse Associate'
    },
    {
      email: 'sarah.wilson@company.com',
      password: 'Sarah@2024',
      name: 'Sarah Wilson',
      role: 'Procurement Officer'
    }
  ];

  constructor(private router: Router,
    apiService: Services,
    private snackBar : MatSnackBar
  ) {}

  get isValidEmail(): boolean {
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailPattern.test(this.username);
  }

  /**
   * Check if email exists in database
   */
  private findUserByEmail(email: string): User | undefined {
    return this.userDatabase.find(user => 
      user.email.toLowerCase() === email.toLowerCase()
    );
  }

  /**
   * Check if email exists (without fetching password)
   */
  checkEmailExists(): void {
    if (!this.isValidEmail) {
      this.emailError = 'Please enter a valid email address';
      this.emailExists = false;
      return;
    }

    const user = this.findUserByEmail(this.username);
    this.emailExists = !!user;
    
    if (!user) {
      this.emailError = 'Email not registered. Please sign up.';
      this.password = '';
      this.passwordFetched = false;
    } else {
      this.emailError = '';
      this.passwordFetched = false;
      this.password = ''; // Clear password field
    }
  }

  /**
   * Handle email input change
   */
  onEmailChange(): void {
    this.emailError = '';
    this.passwordError = '';
    this.loginError = '';
    this.passwordFetched = false;
    this.emailExists = false;
    this.password = ''; // Clear password when email changes
    
    if (this.username && !this.isValidEmail) {
      this.emailError = 'Please enter a valid email address';
    }
  }

  /**
   * Handle email blur - check if email exists
   */
  onEmailBlur(): void {
    if (this.isValidEmail && this.username) {
      this.checkEmailExists();
    }
  }

  /**
   * Fetch password for the entered email - ONLY on button click
   */
  fetchPassword(): void {
    if (!this.isValidEmail) {
      this.emailError = 'Please enter a valid email address';
      return;
    }

    // Check if email exists first
    const user = this.findUserByEmail(this.username);
    if (!user) {
      this.emailError = 'Email not registered. Please sign up.';
      this.password = '';
      this.passwordFetched = false;
      return;
    }

    this.isLoading = true;
    this.emailError = '';
    this.passwordError = '';
    this.loginError = '';
    this.passwordFetched = false;

    // Simulate API call with 500ms delay
    setTimeout(() => {
      const foundUser = this.findUserByEmail(this.username);

      if (foundUser) {
        // Email found in database - set password
        this.password = foundUser.password;
        this.passwordFetched = true;
        this.emailError = '';
        this.passwordError = '';
        this.emailExists = true;
        
        console.log(`🔑 Password fetched for ${this.username}`);
      } else {
        // Email not found
        this.password = '';
        this.passwordFetched = false;
        this.emailError = 'This email is not registered';
        this.emailExists = false;
      }
      
      this.isLoading = false;
    }, 500);
  }

  /**
   * Toggle password visibility
   */
  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  /**
   * Handle login form submission
   */
  onLogin(): void {
    // Reset errors
    this.emailError = '';
    this.passwordError = '';
    this.loginError = '';

    // Validate email
    if (!this.username) {
      this.emailError = 'Please enter your email address';
      return;
    }

    if (!this.isValidEmail) {
      this.emailError = 'Please enter a valid email address';
      return;
    }

    // Check if email exists in database
    const user = this.findUserByEmail(this.username);
    
    if (!user) {
      this.emailError = 'Email not registered. Please sign up.';
      return;
    }

    // Validate password
    if (!this.password) {
      this.passwordError = 'Please enter your password';
      return;
    }

    // Verify password against database
    if (this.password !== user.password) {
      this.passwordError = 'Incorrect password. Please try again.';
      return;
    }

    // Login successful - Store user data
    const userData = {
      email: this.username,
      name: user.name,
      role: user.role,
      isLoggedIn: true
    }

    // Show success message
    console.log('✅ Login successful', userData);

    // Navigate to home page
    this.router.navigate(['/home']);
  }

  /**
   * Handle forgot password link click
   */
  onForgotPassword(event: Event): void {
    event.preventDefault();
    if (this.username && this.isValidEmail) {
      const user = this.findUserByEmail(this.username);
      if (user) {
        alert(`🔑 Password reset link sent to ${this.username}\n\nUser: ${user.name}\nRole: ${user.role}`);
      } else {
        alert('📧 Please enter your registered email address to reset password.');
      }
    } else {
      alert('📧 Please enter your email address to reset password.');
    }
  }

  /**
   * Handle sign up link click
   */
  onSignUp(event: Event): void {
    event.preventDefault();
    alert('✨ Create new SmartStock ERP account\n\nContact your system administrator for access.');
  }

  /**
   * Handle image load error
   */
  handleImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    console.warn('Image failed to load, using fallback background');
  }
}