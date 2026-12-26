import { PharmacyDashboard } from '../pharmacy/dashboard';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { CurrentUser } from '../../interfaces/currentUser';
import {
  OwnerDashboard as DashboardData,
  StoreSummary,
  StorefrontService,
} from '../../services/storefront/storefront.service';

@Component({
  selector: 'app-store-owner-dashboard',
  imports: [CommonModule, FormsModule, RouterLink, PharmacyDashboard],
  templateUrl: './store-owner-dashboard.html',
  styleUrl: './store-owner-dashboard.css',
})
export class StoreOwnerDashboard implements OnInit {
  stores: StoreSummary[] = [];
  storeCode = '';
  dashboard: DashboardData | null = null;
  days = 7;
  loading = true;
  errorMessage = '';
  updatingOrderIds = new Set<number>();

  constructor(
    readonly storefrontService: StorefrontService,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (!this.hasOwnerSession()) {
      this.router.navigate(['/login']);
      return;
    }
    this.storefrontService.getMyStores().subscribe({
      next: ({ data }) => {
        this.stores = data;
        this.storeCode = this.storefrontService.selectBranch(data);
        if (this.storeCode) this.loadDashboard();
        else this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.detail || 'Unable to load your stores.';
        this.changeDetector.markForCheck();
      },
    });
  }

  selectStore(): void {
    this.storefrontService.selectBranch(this.stores, this.storeCode);
    this.dashboard = null;
    this.loadDashboard();
  }

  selectPeriod(days: number): void {
    this.days = days;
    this.loadDashboard();
  }

  private pending?: Subscription;
  ngOnDestroy(): void { this.pending?.unsubscribe(); }

  loadDashboard(): void {
    this.pending?.unsubscribe();
    if (!this.storeCode) return;
    this.loading = true;
    this.errorMessage = '';
    this.pending = this.storefrontService.getDashboard(this.storeCode, this.days).subscribe({
      next: (data) => {
        this.dashboard = data;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.detail || 'Unable to load the store dashboard.';
        this.changeDetector.markForCheck();
      },
    });
  }

  updateOrder(
    orderId: number,
    status: 'COMPLETED' | 'CANCELLED',
    paymentMethod?: 'CASH' | 'UPI',
  ): void {
    this.updatingOrderIds.add(orderId);
    this.storefrontService.updateOrderStatus(
      this.storeCode,
      orderId,
      status,
      paymentMethod,
    ).subscribe({
      next: () => {
        this.updatingOrderIds.delete(orderId);
        this.loadDashboard();
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.updatingOrderIds.delete(orderId);
        this.errorMessage = error.error?.detail || 'Unable to update this order.';
        this.changeDetector.markForCheck();
      },
    });
  }

  barHeight(amount: number): number {
    const peak = Math.max(...(this.dashboard?.daily_sales.map((sale) => sale.amount) ?? [0]), 1);
    return Math.max((amount / peak) * 100, 3);
  }

  formatPrice(value: number): string {
    return value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  private hasOwnerSession(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const user = jwtDecode<CurrentUser>(token);
      const roleName = (user.role_name ?? '').toUpperCase().replace(/_/g, ' ');
      return [1, 2, 3].includes(user.role_id) ||
        roleName === 'SHOP OWNER' ||
        roleName === 'STORE OWNER';
    } catch {
      return false;
    }
  }
}
