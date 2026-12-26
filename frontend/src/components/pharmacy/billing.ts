import { MedicineIndex } from './medicine-index';
import { RxIcon } from './icon';
import { LocalReader } from './reader';
import { CommonModule } from '@angular/common';
import {
  Component,
  ChangeDetectorRef,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, forkJoin } from 'rxjs';
import { StorefrontService, StoreSummary } from '../../services/storefront/storefront.service';
import { Locator } from './locator';
import { amount, basketBody, PharmacyInvoice, problem, Queue, Ticket } from './sales';

interface Medicine {
  id: number;
  product_id: number;
  product_name: string;
  generic_name: string;
  strength: string;
  manufacturer: string;
  unit: string;
  barcode: string;
  prescription: boolean;
  units_per_strip: number;
  strips_per_box: number;
  available: number;
  selling_price: number;
  reorder_level: number;
}
interface Lot {
  id: number;
  medicine_id: number;
  number: string;
  quantity: number;
  eligible: boolean;
  expires: string;
  invoice: string;
}
interface Data {
  medicines: Medicine[];
  batches: Lot[];
}
interface Row {
  medicine_id: number;
  quantity: number;
  pack: string;
  batch_id: number | null;
}
type Speech = {
  start(): void;
  stop(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
};
@Component({
  imports: [RxIcon, LocalReader, CommonModule, FormsModule, RouterLink, Locator, PharmacyInvoice],
  templateUrl: './billing.html',
  styleUrl: './billing.css',
})
export class Billing {
  readonly api = inject(StorefrontService);
  private cd = inject(ChangeDetectorRef);
  private destroy = inject(DestroyRef);
  readonly page: string = inject(ActivatedRoute).snapshot.data['page'];
  readonly titles: Record<string, string> = {
    billing: 'Point of sale',
    requests: 'Orders and invoices',
    counter: 'Cash counter',
    patients: 'Customers',
    prescriptions: 'Prescription review',
  };
  readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  readonly locators = viewChildren(Locator);
  readonly methods = ['CASH', 'UPI', 'CARD', 'CREDIT'];
  readonly amount = amount;
  readonly statuses = [
    'ALL',
    'REVIEW',
    'READY',
    'APPROVED',
    'COMPLETED',
    'CREDIT',
    'REJECTED',
    'CANCELLED',
    'REFUNDED',
  ];
  stores: StoreSummary[] = [];
  code = '';
  queue?: Queue;
  data?: Data;
  busy = false;
  error = '';
  message = '';
  query = '';
  filter = this.page === 'prescriptions' ? 'REVIEW' : 'ALL';
  selected?: Ticket;
  imageUrl = '';
  name = '';
  mobile = '';
  key = '';
  rows: Row[] = [];
  file?: File;
  method = 'CASH';
  discount = 0;
  note = '';
  until = '';
  cash = 0;
  hasDraft = false;
  confirm = '';
  seen = false;
  speech?: Speech;
  constructor() {
    this.run(async () => {
      const { data } = await firstValueFrom(this.api.getMyStores());
      this.stores = data.filter((s) => s.business_type_code === 'PHARMACY');
      const current = this.api.activeStore();
      if (!this.stores.length || (current && current.business_type_code !== 'PHARMACY')) {
        this.error = 'Choose a pharmacy from the dashboard.';
        return;
      }
      this.code = this.api.selectBranch(this.stores, current?.store_code);
      await this.load();
    });
  }
  async run(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    this.message = '';
    try {
      await fn();
    } catch (e) {
      this.error = problem(e);
    } finally {
      this.busy = false;
      if (!this.destroy.destroyed) this.cd.markForCheck();
    }
  }
  async load(id?: number) {
    const queue = this.api.pharmacySales<Queue>(this.code);
    if (this.page === 'billing') {
      const next = await firstValueFrom(
        forkJoin({ data: this.api.pharmacyData<Data>(this.code), queue }),
      );
      this.data = next.data;
      this.queue = next.queue;
      this.hasDraft = !!sessionStorage.getItem(this.draftName);
    } else this.queue = await firstValueFrom(queue);
    this.choose(this.queue.tickets.find((t) => t.id === id));
  }
  refresh() {
    this.run(() => this.load(this.selected?.id));
  }
  select(code: string) {
    this.clear();
    this.choose();
    this.query = '';
    this.queue = undefined;
    this.data = undefined;
    this.cash = 0;
    this.grant = { username: '', registration: '', valid_until: '', verified: false };
    this.code = this.api.selectBranch(this.stores, code);
    this.refresh();
  }
  choose(ticket?: Ticket) {
    this.revoke();
    this.selected = ticket;
    this.note = '';
    this.until = '';
    this.method = 'CASH';
    this.discount = 0;
    this.confirm = '';
    this.seen = false;
  }
  get tickets() {
    return (
      this.queue?.tickets.filter(
        (t) =>
          (this.page !== 'prescriptions' || t.has_rx) &&
          (this.filter === 'ALL' || t.status === this.filter) &&
          [t.name, t.mobile, t.id, t.invoice?.number, ...t.lines.map((l) => l.name)]
            .join(' ')
            .toLowerCase()
            .includes(this.query.trim().toLowerCase()),
      ) ?? []
    );
  }
  get people() {
    const list = new Map<string, { name: string; mobile: string; count: number; due: number }>();
    for (const t of this.queue?.tickets ?? []) {
      if (!t.mobile) continue;
      const entry = list.get(t.mobile) ?? { name: t.name, mobile: t.mobile, count: 0, due: 0 };
      entry.count++;
      if (t.status === 'CREDIT') entry.due += Number(t.invoice?.total || 0);
      list.set(t.mobile, entry);
    }
    return [...list.values()];
  }
  private index=new MedicineIndex<Medicine>()
  get found(){return this.index.search(this.data?.medicines??[],this.query)}
  get matches(){return this.found.rows.slice(0,40)}
  get posTickets() {
    return (this.queue?.tickets ?? []).filter((ticket) => ticket.channel === 'POS');
  }
  get reviewCount() {
    return this.posTickets.filter((ticket) => ticket.status === 'REVIEW').length;
  }
  get readyCount() {
    return this.posTickets.filter((ticket) => ['READY', 'APPROVED'].includes(ticket.status)).length;
  }
  get completedCount() {
    const today = new Date().toDateString();
    return this.posTickets.filter((ticket) => ticket.status === 'COMPLETED' &&
      new Date(ticket.created_at).toDateString() === today).length;
  }
  get lowStockCount() {
    return (this.data?.medicines ?? []).filter((medicine) => medicine.available <= medicine.reorder_level).length;
  }
  get cartUnits() {
    return this.rows.reduce((sum, row) => sum + this.units(row), 0);
  }
  get queuedTickets() {
    return this.posTickets.filter((ticket) => ['REVIEW', 'READY', 'APPROVED', 'CREDIT'].includes(ticket.status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  }
  statusLabel(status: string) {
    return ({ REVIEW: 'Needs pharmacist review', READY: 'Ready to pay', APPROVED: 'Approved ? ready to pay',
      COMPLETED: 'Paid and dispensed', CREDIT: 'Balance due', REJECTED: 'Review declined',
      CANCELLED: 'Cancelled', REFUNDED: 'Refunded' } as Record<string, string>)[status] ?? status;
  }
  nextStep(ticket: Ticket) {
    if (ticket.status === 'REVIEW') return 'A pharmacist checks the prescription.';
    if (ticket.status === 'READY' || ticket.status === 'APPROVED') return 'Collect payment to finish the sale.';
    if (ticket.status === 'CREDIT') return 'Collect the remaining balance.';
    return 'No action needed.';
  }
  canAdd(row: Row) {
    return this.units(row) + (row.pack === 'box'
      ? this.med(row.medicine_id).units_per_strip * this.med(row.medicine_id).strips_per_box
      : row.pack === 'strip' ? this.med(row.medicine_id).units_per_strip : 1) <= this.med(row.medicine_id).available;
  }
  increment(row: Row) {
    if (this.canAdd(row)) row.quantity++;
  }
  decrement(row: Row) {
    if (row.quantity > 1) row.quantity--;
    else this.rows = this.rows.filter((item) => item !== row);
  }
  med(id: number) {
    return this.data!.medicines.find((m) => m.id === id)!;
  }
  lots(id: number) {
    return this.data?.batches.filter((b) => b.medicine_id === id && b.eligible) ?? [];
  }
  add(m?: Medicine) {
    if (!m || !m.available || this.busy) return;
    const row = this.rows.find((r) => r.medicine_id === m.id);
    if (row) {
      if (this.canAdd(row)) row.quantity++;
      else this.error = 'The bill already contains all available units for this medicine.';
    } else this.rows.push({ medicine_id: m.id, pack: 'unit', quantity: 1, batch_id: null });
    this.query = '';
    this.search()?.nativeElement.focus();
  }
  scan() {
    const barcode = this.data?.medicines.find((m) => m.barcode && m.barcode === this.query.trim());
    if (barcode || (!this.found.approximate && this.matches.length === 1)) this.add(barcode || this.matches[0]);
    else this.error = 'Choose the exact medicine from the results.';
  }
  units(row: Row) {
    const m = this.med(row.medicine_id);
    return (
      row.quantity *
      (row.pack === 'box'
        ? m.units_per_strip * m.strips_per_box
        : row.pack === 'strip'
          ? m.units_per_strip
          : 1)
    );
  }
  get rx() {
    return this.rows.some((r) => this.med(r.medicine_id).prescription);
  }
  get total() {
    return this.rows.reduce((n, r) => n + this.units(r) * this.med(r.medicine_id).selling_price, 0);
  }
  customer(mobile: string) {
    this.name = this.people.find((p) => p.mobile === mobile)?.name ?? this.name;
  }
  get draftName() {
    return 'pharmacy-draft-' + this.code;
  }
  saveDraft() {
    sessionStorage.setItem(this.draftName, JSON.stringify(this.rows));
    this.hasDraft = true;
    this.message =
      'Item quantities saved in this tab. Recheck prices and customer details after reconnecting.';
  }
  restore() {
    const rows: Row[] = JSON.parse(sessionStorage.getItem(this.draftName) || '[]');
    if (rows.some((r) => !this.med(r.medicine_id))) {
      this.error = 'A draft item is no longer listed.';
      return;
    }
    this.rows = rows;
    this.key = '';
    this.message = 'Review current availability before submitting.';
  }
  clear() {
    this.name = this.mobile = this.key = '';
    this.rows = [];
    this.file = undefined;
  }
  hold() {
    if (!this.rows.length) return;
    this.run(async () => {
      this.key ||= crypto.randomUUID();
      const body = basketBody(
        this.key,
        {
          channel: 'POS',
          name: this.name.trim() || 'Walk-in Customer',
          mobile: this.mobile,
          lines: this.rows,
        },
        this.rx ? this.file : undefined,
      );
      const result = await firstValueFrom(
        this.api.pharmacySales<{ id: number }>(this.code, '', body),
      );
      this.clear();
      sessionStorage.removeItem(this.draftName);
      await this.load(result.id);
      this.message = 'Bill #' + result.id + ' saved. Stock will be checked again at payment.';
    });
  }
  action(path: string, body: object) {
    const id = this.selected?.id;
    this.run(async () => {
      await firstValueFrom(this.api.pharmacySales(this.code, '/' + id + '/' + path, body));
      await this.load(id);
      this.message = 'Order #' + id + ' updated.';
    });
  }
  grant = { username: '', registration: '', valid_until: '', verified: false };
  reviewerAccess(key?: number) {
    this.run(async () => {
      await firstValueFrom(
        this.api.pharmacySales(
          this.code,
          key ? '/reviewers/' + key + '/revoke' : '/reviewers',
          key ? {} : this.grant,
        ),
      );
      this.grant = { username: '', registration: '', valid_until: '', verified: false };
      await this.load();
      this.message = key ? 'Review permission revoked.' : 'Review permission recorded.';
    });
  }
  register() {
    this.run(async () => {
      await firstValueFrom(
        this.api.pharmacySales(this.code, '/counter', {
          amount: this.cash,
          action: this.queue?.counter ? 'CLOSE' : 'OPEN',
        }),
      );
      this.cash = 0;
      await this.load();
      this.message = 'Counter updated.';
    });
  }
  photo() {
    this.run(async () => {
      this.revoke();
      const blob = await firstValueFrom(this.api.prescription(this.code, this.selected!.id));
      if (!this.destroy.destroyed) this.imageUrl = URL.createObjectURL(blob);
    });
  }
  revoke() {
    if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    this.imageUrl = '';
  }
  voice() {
    const web = window as unknown as {
      SpeechRecognition?: new () => Speech;
      webkitSpeechRecognition?: new () => Speech;
    };
    const Constructor = web.SpeechRecognition || web.webkitSpeechRecognition;
    if (!Constructor) {
      this.error = 'Voice search unavailable. Type or scan a barcode.';
      return;
    }
    this.speech?.stop();
    this.speech = new Constructor();
    this.speech.onresult = (e) => {
      this.query = e.results[0][0].transcript;
      this.cd.markForCheck();
    };
    this.speech.onerror = () => {
      this.error = 'Voice search failed. Type the medicine name.';
      this.cd.markForCheck();
    };
    this.speech.start();
  }
  @HostListener('document:keydown', ['$event']) hotkey(e: KeyboardEvent) {
    if (document.querySelector('dialog[open]') || this.busy || this.page !== 'billing') return;
    if (e.key === 'F2') {
      e.preventDefault();
      this.search()?.nativeElement.focus();
    }
    if (e.key === 'F4') {
      e.preventDefault();
      this.locators()[0]?.open();
    }
  }
  ngOnDestroy() {
    this.revoke();
    this.speech?.stop();
  }
}
