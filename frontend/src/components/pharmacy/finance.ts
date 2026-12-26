import { Component, inject, ChangeDetectorRef, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StorefrontService, StoreSummary } from '../../services/storefront/storefront.service';

type Row = Record<string, any>;
interface Snapshot {
  owner: boolean;
  totals: Row[];
  expenses: Row[];
  categories: string[];
  representatives: Row[];
  held: Row[];
  suppliers: Row[];
  accounts: Row[];
  medicines: Row[];
}
@Component({
  imports: [FormsModule, CommonModule],
  templateUrl: './finance.html',
  styleUrl: './finance.css',
})
export class Finance {
  private api = inject(StorefrontService);
  private cd = inject(ChangeDetectorRef);
  private destroy = inject(DestroyRef);
  page: string = inject(ActivatedRoute).snapshot.data['page'];
  today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  month = this.today.slice(0, 7);
  code = '';
  stores: StoreSummary[] = [];
  data?: Snapshot;
  busy = true;
  error = '';
  message = '';
  mode = '';
  title = '';
  form: Row = {};
  constructor() {
    this.api
      .getMyStores()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ data }) => {
          this.stores = data.filter((s) => s.business_type_code === 'PHARMACY');
          const selected = this.api.activeStore();
          if (!this.stores.length || (selected && selected.business_type_code !== 'PHARMACY')) {
            this.fail({ error: { detail: 'Choose a pharmacy on the dashboard.' } });
            return;
          }
          this.load(selected?.store_code || this.stores[0].store_code);
        },
        error: (e) => this.fail(e),
      });
  }
  fail(e: any) {
    this.error =
      typeof e.error?.detail === 'string'
        ? e.error.detail
        : e.error?.detail?.[0]?.msg || 'Unable to complete this request.';
    this.busy = false;
    this.cd.markForCheck();
  }
  load(code = this.code, msg = '') {
    this.code = this.api.selectBranch(this.stores, code);
    this.mode = '';
    this.data = undefined;
    this.error = '';
    this.message = msg;
    this.busy = true;
    this.api
      .finance<Snapshot>(this.code, this.month)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (d) => {
          this.data = d;
          this.busy = false;
          this.cd.markForCheck();
        },
        error: (e) => this.fail(e),
      });
  }
  fields: Record<string, string[]> = {
    categories: ['name'],
    expenses: ['category', 'day', 'amount', 'reference', 'method', 'months', 'note'],
    accounts: ['name', 'licence', 'address', 'mobile', 'representative', 'limit', 'discount'],
    payments: ['supplier', 'amount', 'reference', 'method'],
    trade: ['account', 'method', 'due'],
  };
  labels: Record<string, string> = {
    limit: 'Credit limit (₹)',
    discount: 'Discount (%)',
    months: 'Monthly occurrences',
    day: 'First expense date',
    due: 'Payment due',
    licence: 'Business licence',
    representative: 'Representative (optional)',
  };
  lines: { medicine_id: number | null; quantity: number; pack: string; price: number }[] = [];
  held: number | null = null;
  open(mode: string, title: string, key?: number) {
    this.mode = mode;
    this.title = title;
    this.error = this.message = '';
    this.lines = [];
    this.held = null;
    this.form =
      mode === 'expenses'
        ? { day: this.today, months: 1, method: 'BANK' }
        : mode === 'trade'
          ? { account: key, method: 'CASH', request_key: crypto.randomUUID() }
          : mode === 'payments'
            ? { supplier: key, method: 'BANK' }
            : mode === 'accounts'
              ? { limit: 0, discount: 0, representative: null }
              : {};
    if (mode === 'trade') this.add();
    window.scrollTo(0, 0);
  }
  add() {
    this.lines.push({ medicine_id: null, quantity: 1, pack: 'unit', price: 0 });
  }
  kind(k: string) {
    return ['limit', 'discount', 'amount', 'months'].includes(k)
      ? 'number'
      : ['day', 'due'].includes(k)
        ? 'date'
        : 'text';
  }
  attach(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    delete this.form['receipt'];
    this.error = '';
    if (!file) return;
    if (file.size > 2097152) {
      this.error = 'Choose a receipt up to 2 MB.';
      return;
    }
    const reader = new FileReader();
    this.busy = true;
    reader.onload = () => {
      this.form['receipt'] = String(reader.result).split(',')[1];
      this.busy = false;
      this.cd.markForCheck();
    };
    reader.onerror = () => this.fail({});
    reader.readAsDataURL(file);
  }
  submit() {
    const body = { ...this.form };
    if (this.mode === 'accounts') {
      body['prices'] = Object.fromEntries(this.lines.map((l) => [l.medicine_id, l.price]));
      if (Object.keys(body['prices']).length !== this.lines.length) {
        this.error = 'Combine duplicate medicines.';
        return;
      }
    }
    if (this.mode === 'trade') {
      if (body['method'] !== 'CREDIT') delete body['due'];
      if (this.held) body['ticket'] = this.held;
      else
        body['lines'] = this.lines.map(({ medicine_id, quantity, pack }) => ({
          medicine_id,
          quantity,
          pack,
        }));
      if (!confirm('Bill this order and deduct stock now?')) return;
    }
    this.save(this.mode, body);
  }
  save(path: string, body: Row) {
    if (this.busy) return;
    this.busy = true;
    this.error = this.message = '';
    this.api
      .savePharmacy(this.code, 'finance/' + path, body)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => this.load(this.code, 'Saved successfully.'),
        error: (e) => this.fail(e),
      });
  }
  download(blob: Blob, name: string) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  receipt(key: number) {
    this.api
      .receipt(this.code, key)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: async (b) => {
          const png = new Uint8Array(await b.slice(0, 1).arrayBuffer())[0] === 137;
          this.download(b, 'receipt-' + key + (png ? '.png' : '.jpg'));
        },
        error: (e) => this.fail(e),
      });
  }
  documentFor(a: Row, o: Row, pick: boolean) {
    const i = o['invoice'],
      label = pick ? 'Picking list' : 'Delivery challan';
    let rows = [
      label,
      this.code + ' / ' + i.number + ' / ' + i.date,
      a['name'],
      a['address'],
      a['licence'],
      a['mobile'],
      '',
    ];
    for (const l of i.lines)
      for (const b of l.batches)
        rows.push(
          [
            l.name,
            l.strength,
            b.number,
            b.expires,
            b.units + ' units',
            pick ? 'Bin ' + (b.bin_id ?? 'unassigned') : '',
          ].join('  '),
        );
    if (!pick) rows.push('', 'Received by _____________________');
    this.download(
      new Blob([rows.join('\n')], { type: 'text/plain' }),
      label + '-' + i.number + '.txt',
    );
  }
  exportReport() {
    const totals = this.data!.totals;
    this.download(
      new Blob(
        [
          Object.keys(totals[0]).join(',') +
            '\n' +
            totals.map((r) => Object.values(r).join(',')).join('\n'),
        ],
        { type: 'text/csv' },
      ),
      'profit-' + this.code + '-' + this.month + '.csv',
    );
  }
  metrics = ['sales', 'refunds', 'tax', 'stock_cost', 'damages', 'payroll', 'expenses', 'profit'];
}
