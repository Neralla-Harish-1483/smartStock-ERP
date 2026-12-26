import { Component, inject, ChangeDetectorRef, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StorefrontService, StoreSummary } from '../../services/storefront/storefront.service';

type Row = Record<string, any>;
interface Snapshot {
  permissions: string[];
  roles: Record<string, string[]>;
  employee_id: number | null;
  employees: Row[];
  shifts: Row[];
  days: Row[];
  leave: Row[];
  advances: Row[];
  slips: Row[];
  performance: Row[];
  events: Row[];
  expense: number;
}
const forms: Record<string, string> = {
  employees:
    'name phone email username department role joined pay_type rate allowance overtime_rate',
  status: 'last_day',
  shifts: 'name start end break_minutes',
  attendance: 'employee_id status day through shift_id clock_in clock_out',
  leave: 'employee_id start end reason paid',
  advances: 'employee_id amount reference',
  payroll: 'employee_id incentive statutory statutory_note deduction deduction_note',
  pay: 'reference',
};
@Component({
  imports: [FormsModule, CommonModule],
  templateUrl: './workforce.html',
  styleUrl: './workforce.css',
})
export class Workforce {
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
  path = '';
  form: Row = {};
  rights = [
    'inventory',
    'lookup',
    'sales',
    'review',
    'schedule',
    'leave',
    'prepare',
    'approve',
    'pay',
    'finance',
    'dispatch','deliver','insights',
  ];
  labels: Record<string, string> = {
    employee_id: 'Employee',
    shift_id: 'Shift',
    username: 'Existing login (optional)',
    rate: 'Basic rate (₹)',
    allowance: 'Monthly allowance (₹)',
    overtime_rate: 'Overtime per hour (₹)',
    through: 'Through (optional)',
    reference: 'Payment reference',
    paid: 'Paid leave',
    statutory: 'Statutory deduction (₹)',
    deduction: 'Other deduction (₹)',
  };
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
      .workforce<Snapshot>(this.code, this.month)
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
  can(key: string) {
    return this.data?.permissions.includes(key);
  }
  name(id: number) {
    let e = this.data?.employees.find((x) => x['id'] === id);
    return e ? e['name'] + ' · ' + e['code'] : '—';
  }
  shift(id: number) {
    return this.data?.shifts.find((x) => x['id'] === id)?.['name'] || '—';
  }
  open(mode: string, title: string, row: Row = {}) {
    this.mode = mode;
    this.title = title;
    this.message = this.error = '';
    const id = row['id'];
    this.path = id
      ? mode === 'pay'
        ? 'payroll/' + id + '/pay'
        : 'employees/' + id + (mode === 'status' ? '/status' : '')
      : mode;
    const defaults: Row = {
      employee_id: this.data?.employee_id || null,
      day: this.today,
      joined: this.today,
      last_day: this.today,
      pay_type: 'MONTHLY',
      status: 'SCHEDULED',
      paid: false,
    };
    this.form = {};
    for (const k of forms[mode].split(' '))
      this.form[k] = row[k] ?? defaults[k] ?? (this.kind(k) === 'number' ? 0 : '');
    if (mode === 'employees') this.form['permissions'] = [...(row['permissions'] || [])];
    window.scrollTo(0, 0);
  }
  get fields() {
    return forms[this.mode]
      .split(' ')
      .filter(
        (k) =>
          this.mode !== 'attendance' ||
          (k === 'through'
            ? ['SCHEDULED', 'OFF'].includes(this.form['status'])
            : k.startsWith('clock')
              ? this.form['status'] === 'PRESENT'
              : k !== 'shift_id' || this.form['status'] !== 'OFF'),
      );
  }
  kind(k: string) {
    if (['start', 'end'].includes(k)) return this.mode === 'shifts' ? 'time' : 'date';
    if (['joined', 'last_day', 'day', 'through'].includes(k)) return 'date';
    if (k.startsWith('clock')) return 'time';
    if (
      [
        'rate',
        'allowance',
        'overtime_rate',
        'break_minutes',
        'amount',
        'incentive',
        'statutory',
        'deduction',
      ].includes(k)
    )
      return 'number';
    return k === 'email' ? 'email' : 'text';
  }
  toggle(k: string) {
    let p: string[] = this.form['permissions'];
    this.form['permissions'] = p.includes(k) ? p.filter((x) => x !== k) : [...p, k];
  }
  submit() {
    let body: Row = {};
    for (const k of this.fields) if (this.form[k] !== '') body[k] = this.form[k];
    if (this.mode === 'employees') body['permissions'] = this.form['permissions'];
    if (this.mode === 'status') body['active'] = false;
    if (['advances', 'payroll'].includes(this.mode)) body['period'] = this.month + '-01';
    if (this.mode === 'pay' && !confirm('Confirm this salary has already been paid?')) return;
    this.save(this.path, body);
  }
  save(path: string, body: Row, question = '') {
    if (this.busy || (question && !confirm(question))) return;
    this.busy = true;
    this.error = this.message = '';
    this.api
      .savePharmacy(this.code, 'workforce/' + path, body)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => this.load(this.code, 'Saved successfully.'),
        error: (e) => this.fail(e),
      });
  }
  details(s: Row) {
    const { inputs, ...rest } = s['breakdown'];
    return Object.entries({ ...rest, ...inputs })
      .filter(([, v]) => v !== '')
      .map(([k, v]) => k.replaceAll('_', ' ') + '  ' + v)
      .join('\n');
  }
  download(rows: Row[], label: string) {
    const lines = rows.map((s) =>
      [
        this.details(s),
        'Gross INR ' + s['gross'],
        'Net INR ' + s['net'],
        s['status'],
        s['payment_reference'] || '',
      ].join('\n'),
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([[this.code + ' • ' + this.month + ' • ' + label, ...lines].join('\n\n')], {
        type: 'text/plain;charset=utf-8',
      }),
    );
    a.download = label + '-' + this.code + '-' + this.month + '.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
