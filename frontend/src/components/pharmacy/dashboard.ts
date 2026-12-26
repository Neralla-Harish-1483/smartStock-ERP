import { RxIcon } from './icon';
import { Component, computed, input, output, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OwnerDashboard, StoreSummary } from '../../services/storefront/storefront.service';

@Component({
  selector: 'app-pharmacy-dashboard',
  imports: [RxIcon, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class PharmacyDashboard {
  readonly stores = input.required<StoreSummary[]>();
  readonly code = input.required<string>();
  readonly data = input.required<OwnerDashboard | null>();
  readonly error = input('');
  readonly busy = input(false);
  readonly days = input(7);
  readonly branch = output<string>();
  readonly period = output<number>();
  readonly focusDay = signal('');
  readonly active = computed(() => this.stores().find((s) => s.store_code === this.code()));
  readonly series = computed(() => {
    const data = this.data();
    if (!data) return [];
    const today = new Date(Date.now() + 330 * 60000);
    const amounts = new Map(data.daily_sales.map((item) => [item.date, item.amount]));
    const peak = Math.max(1, ...amounts.values());
    return Array.from({ length: data.period_days }, (_, i) => {
      const date = new Date(today.getTime() - (data.period_days - 1 - i) * 86400000)
        .toISOString()
        .slice(0, 10);
      const amount = amounts.get(date) ?? 0;
      return { date, amount, height: (100 * amount) / peak };
    });
  });
  readonly hasSales = computed(() => this.series().some((point) => point.amount > 0));
  readonly day = computed(
    () => this.series().find((s) => s.date === this.focusDay()) ?? this.series().at(-1),
  );
}
