import { Component, OnInit, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/login.service/auth.service';
import {GetLoginFromTokenService} from '../../services/auth.service';


@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  isSidebarCollapsed: boolean = false;
  isSidebarOpen: boolean = true;
  showUserMenu: boolean = false;
  userData: any = null;
  currentPageTitle: string = 'Dashboard';
  isMobile: boolean = false;
  role_id = signal(0)

  constructor(
    private router: Router,
    private apiService: AuthService,
    private getLoginFromTokenService: GetLoginFromTokenService
  ) {}

  ngOnInit(): void {
    const token = localStorage.getItem('token');
    if (!token) {
      this.router.navigate(['/login']);
      return;
    }

    this.role_id.set(this.getCurrentUser()?.role_id || 0);

    console.log("role_id from the home: ",this.role_id());
    

    try {
      const decodedToken = this.decodeToken(token);
      if (decodedToken) {
        this.userData = {
          userid: decodedToken.userid,
          username: decodedToken.username,
          firstname: decodedToken.firstname,
          lastname: decodedToken.lastname,
          mobilenumber: decodedToken.mobilenumber,
          role: decodedToken.role,
          isactive: decodedToken.isactive
        };
        console.log('User data from token:', this.userData);
      } else {
        // Invalid token
        localStorage.removeItem('token');
        this.router.navigate(['/login']);
        return;
      }
    } catch (error) {
      console.error('Error decoding token:', error);
      localStorage.removeItem('token');
      this.router.navigate(['/login']);
      return;
    }

    // Update page title on route change
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.updatePageTitle(event.url);
      }
    });

    // Check if mobile
    this.checkMobile();
  }

  getCurrentUser() {
    return this.getLoginFromTokenService.currentUser();
  }

  private decodeToken(token: string): any {
    try {
      // Split the token into parts
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid token format');
      }

      // Decode the payload (second part)
      const payload = parts[1];
      const decoded = atob(payload);
      return JSON.parse(decoded);
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }

  getUserDisplayName(): string {
    if (this.userData) {
      return `${this.userData.firstname || ''} ${this.userData.lastname || ''}`.trim() || this.userData.username || 'User';
    }
    return 'User';
  }
  getUserInitials(): string {
    if (this.userData) {
      const first = this.userData.firstname?.charAt(0) || '';
      const last = this.userData.lastname?.charAt(0) || '';
      return (first + last).toUpperCase() || 'U';
    }
    return 'U';
  }

  getRoleBadgeClass(): string {
    if (!this.userData) return 'badge-secondary';
    
    const role = this.userData.role?.toUpperCase() || '';
    switch(role) {
      case 'ADMIN':
      case 'SUPER ADMIN':
        return 'badge-danger';
      case 'MANAGER':
        return 'badge-warning';
      case 'WAREHOUSE MANAGER':
      case 'INVENTORY MANAGER':
        return 'badge-info';
      case 'EMPLOYEE':
        return 'badge-success';
      default:
        return 'badge-secondary';
    }
  }

  @HostListener('window:resize')
  onResize() {
    this.checkMobile();
  }

  private checkMobile(): void {
    this.isMobile = window.innerWidth <= 1024;
    if (this.isMobile) {
      this.isSidebarOpen = false;
    } else {
      this.isSidebarOpen = true;
    }
  }

  private updatePageTitle(url: string): void {
    const titles: { [key: string]: string } = {
      '/home': 'Dashboard',
      '/products': 'Products',
      '/categories': 'Categories',
      '/users': 'Users',
      '/roles': 'Roles',
      '/stores': 'Stores',
      '/warehouse': 'Warehouses',
      '/purchasein': 'Purchase In',
      '/purchaseout': 'Purchase Out',
      '/onboarding': 'Onboarding',
      '/landingpage': 'LandingPage',
      '/approvals' : 'Approvals'
    };

    this.currentPageTitle = titles[url] || 'Dashboard';
  }

  toggleSidebar(): void {
    if (this.isMobile) {
      this.isSidebarOpen = !this.isSidebarOpen;
    } else {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
    }
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  closeUserMenu(): void {
    this.showUserMenu = false;
  }

  onSearch(event: any): void {
    const query = event.target.value.trim();
    if (query) {
      console.log('Searching for:', query);
    }
  }

  navigateTo(section: string): void {
    this.showUserMenu = false;
    console.log('Navigate to:', section);
  }

  logout(): void {
    // Get userid from decoded token
    this.getLoginFromTokenService.logout();
    const token = localStorage.getItem('token');
    let userid = null;
    
    if (token) {
      const decoded = this.decodeToken(token);
      userid = decoded?.userid || null;
    }

    const logoutRequest = {
      userid: userid
    };

    this.apiService.logout(logoutRequest).subscribe({
      next: (response) => {
        console.log('Logout response:', response);
        // Clear token regardless of response
        localStorage.removeItem('token');
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Logout failed', error);
        // Still clear local session
        localStorage.removeItem('token');
        this.router.navigate(['/login']);
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-profile') && !target.closest('.user-dropdown')) {
      this.showUserMenu = false;
    }
  }
}