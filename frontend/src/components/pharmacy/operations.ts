import { Component, inject, DestroyRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { StorefrontService, StoreSummary } from '../../services/storefront/storefront.service';

interface Delivery {
  id: number;
  name: string;
  mobile: string;
  address: string;
  action: string;
  driver?: number;
  carrier?: string;
  tracking?: string;
  note?: string;
  updated: string;
}
interface Queue {
  drivers: { id: number; name: string }[];
  manager: boolean;
  rows: Delivery[];
}
interface Insight {
  days: Record<string, number>;
  totals: { profit: number; expenses: number }[] | null;
  stock: {
    name: string;
    strength: string;
    sold: number;
    available: number;
    forecast: number;
    shortage: number;
    expiring: number;
  }[];
  lots: {
    name: string;
    number: string;
    expires: string;
    days: number;
    quantity: number;
    state: string;
  }[];
  due: { name: string; number: string; due: string; amount: string }[];
}
@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './operations.html',
  styleUrl: './operations.css',
})
export class Operations {
  api = inject(StorefrontService);
  private destroy = inject(DestroyRef);
  private cd = inject(ChangeDetectorRef);
  delivery = inject(ActivatedRoute).snapshot.data['page'] === 'deliveries';
  stores: StoreSummary[] = [];
  code = '';
  month = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 7);
  busy = true;
  error = '';
  reports: { store: StoreSummary; data: Insight; net: number; peak: number; low: number }[] = [];
  queue?: Queue;
  selected?: Delivery;
  driver: number | null = null;
  carrier = '';
  tracking = '';
  note = '';
  choice = '';
  constructor() {
    this.api
      .getMyStores()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ data }) => {
          this.stores = data.filter(
            (s) =>
              s.business_type_code === 'PHARMACY' &&
              (!s.staff_permissions ||
                s.staff_permissions.some((p) =>
                  (this.delivery ? ['dispatch', 'deliver'] : ['insights']).includes(p),
                )),
          );
          const active = this.api.activeStore();
          if (!this.stores.length || (active && active.business_type_code !== 'PHARMACY')) {
            this.fail({ error: { detail: 'Select an authorized pharmacy branch.' } });
            return;
          }
          this.load(
            this.stores.find((s) => s.store_code === active?.store_code)?.store_code ||
              this.stores[0].store_code,
          );
        },
        error: (e) => this.fail(e),
      });
  }
  fail(e: any) {
    this.error =
      typeof e.error?.detail === 'string'
        ? e.error.detail
        : 'Unable to load this branch. Check your access and try again.';
    this.busy = false;
    this.cd.markForCheck();
  }
  done() {
    this.busy = false;
    this.cd.markForCheck();
  }
  load(code = this.code) {
    this.choice = '';
    this.error = '';
    this.reports = [];
    this.queue = undefined;
    this.selected = undefined;
    this.busy = true;
    this.code = code;
    if (code) this.api.selectBranch(this.stores, code);
    if (this.delivery) {
      this.api
        .operations<Queue>(code, 'deliveries', this.month)
        .pipe(takeUntilDestroyed(this.destroy))
        .subscribe({
          next: (q) => {
            this.queue = q;
            this.done();
          },
          error: (e) => this.fail(e),
        });
      return;
    }
    forkJoin(
      this.stores
        .filter((s) => !code || s.store_code === code)
        .map((store) =>
          this.api.operations<Insight>(store.store_code, 'insights', this.month).pipe(
            map((data) => {
              const daily = Object.values(data.days).map(Number);
              return {
                data,
                store,
                peak: Math.max(1, ...daily.map(Math.abs)),
                net: daily.reduce((a, b) => a + b, 0),
                low: data.stock.filter((r) => r.shortage > 0).length,
              };
            }),
          ),
        ),
    )
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (r) => {
          this.reports = r;
          this.done();
        },
        error: (e) => this.fail(e),
      });
  }
  edit(row: Delivery) {
    this.selected = row;
    this.driver = null;
    this.note = this.carrier = this.tracking = '';
  }
  submit(row: Delivery, action: string) {
    if (this.busy) return;
    const body =
      action === 'ASSIGNED'
        ? {
            action,
            driver: this.driver,
            carrier: this.driver ? '' : this.carrier,
            tracking: this.driver ? '' : this.tracking,
          }
        : { action, note: this.note };
    this.busy = true;
    this.error = '';
    this.api
      .savePharmacy(this.code, 'operations/deliveries/' + row.id, body)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({ next: () => this.load(), error: (e) => this.fail(e) });
  }
}
