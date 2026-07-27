import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/login.service/auth.service';

@Component({
  selector: 'app-home',
  imports: [CommonModule,RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
   isSidebarCollapsed: boolean = false;
  isSidebarOpen: boolean = true;
  showUserMenu: boolean = false;
  userData: any = null;
  currentPageTitle: string = 'Dashboard';
  isMobile: boolean = false;

  constructor(private router: Router,
    private apiService:AuthService
  ) {}

  ngOnInit(): void {
    // Check if user is logged in
    const userData = localStorage.getItem('currentUser');
    if (userData) {
      this.userData = JSON.parse(userData);
    } else {
      this.router.navigate(['/login']);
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
      '/onboarding': 'Onboarding'
    };

    this.currentPageTitle = titles[url] || 'Dashboard';
  }

  /**
   * Toggle sidebar collapse
   */
  toggleSidebar(): void {
    if (this.isMobile) {
      this.isSidebarOpen = !this.isSidebarOpen;
    } else {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
    }
  }

  /**
   * Toggle user menu dropdown
   */
  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  /**
   * Close user menu
   */
  closeUserMenu(): void {
    this.showUserMenu = false;
  }

  /**
   * Handle search
   */
  onSearch(event: any): void {
    const query = event.target.value.trim();
    if (query) {
      console.log('Searching for:', query);
      // Implement search logic here
    }
  }

  /**
   * Navigate to section
   */
  navigateTo(section: string): void {
    this.showUserMenu = false;
    // Handle navigation for profile/settings
    console.log('Navigate to:', section);
  }

  /**
   * Logout user
   */
  logout(): void {

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const logoutRequest = {
    userid: currentUser.userid
  };
  

  this.apiService.logout(logoutRequest).subscribe({
    next: (response) => {

      console.log(response);

      if (response) {
        localStorage.removeItem('currentUser');
        this.router.navigate(['/login']);
      }

    },
    error: (error) => {
      console.error("Logout failed", error);

      // Still clear local session
      localStorage.removeItem('currentUser');
      this.router.navigate(['/login']);
    }
  });

}

  /**
   * Close dropdown on outside click
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-profile') && !target.closest('.user-dropdown')) {
      this.showUserMenu = false;
    }
  }
}
