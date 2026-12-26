import {
  Component,
  input,
  inject,
  viewChild,
  ElementRef,
  ChangeDetectorRef,
  DestroyRef,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import {
  StorefrontCatalog,
  StorefrontProduct,
  StorefrontService,
  StoreCustomerSession,
} from '../../services/storefront/storefront.service';
import { PharmacyInvoice, Ticket, amount, basketBody, problem } from './sales';

@Component({
  selector: 'app-pharmacy-checkout',
  imports: [FormsModule, CurrencyPipe, DatePipe, PharmacyInvoice],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  readonly catalog = input.required<StorefrontCatalog>();
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly api = inject(StorefrontService);
  private cd = inject(ChangeDetectorRef);
  private destroy = inject(DestroyRef);
  session?: StoreCustomerSession;
  history: Ticket[] = [];
  cart: { product: StorefrontProduct; quantity: number }[] = [];
  tab = 'cart';
  register = false;
  showPassword = false;
  name = '';
  mobile = '';
  password = '';
  patient = '';
  channel = '';
  address = '';
  file?: File;
  busy = false;
  error = '';
  message = '';
  key = '';
  invoice?: Ticket;
  reminder = '';
  amount = amount;
  get store() {
    return this.catalog().store;
  }
  get accountKey() {
    return 'store-customer-session:' + this.store.store_code;
  }
  get cartKey() {
    return 'pharmacy-cart:' + this.store.store_code;
  }
  get patients() {
    return [
      ...new Set(
        [this.session?.customer.display_name, ...this.history.map((t) => t.name)].filter(Boolean),
      ),
    ];
  }
  get subtotal() {
    return this.cart.reduce((n, c) => n + c.product.selling_price * c.quantity, 0);
  }
  get fee() {
    return this.channel === 'DELIVERY' &&
      !(this.store.free_delivery_above && this.subtotal >= this.store.free_delivery_above)
      ? this.store.delivery_charge
      : 0;
  }
  get rx() {
    return this.cart.some((c) => c.product.prescription);
  }
  ngOnInit() {
    this.channel = this.store.pickup_available
      ? 'PICKUP'
      : this.store.delivery_available
        ? 'DELIVERY'
        : '';
    try {
      this.session = JSON.parse(sessionStorage.getItem(this.accountKey) || 'null') || undefined;
      this.patient = this.session?.customer.display_name ?? '';
    } catch {
      sessionStorage.removeItem(this.accountKey);
      this.session = undefined;
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem(this.cartKey) || '[]') as Array<{ medicine_id: number; quantity: number }>;
      this.cart = saved.flatMap((line) => {
        const product = this.catalog().products.find((p) => p.medicine_id === line.medicine_id);
        return product && product.available_quantity > 0
          ? [{ product, quantity: Math.min(Math.max(1, line.quantity), product.available_quantity) }]
          : [];
      });
      this.saveCart();
    } catch {
      sessionStorage.removeItem(this.cartKey);
    }
  }
  open(tab = 'cart') {
    this.tab = tab;
    this.error = this.message = '';
    this.invoice = undefined;
    this.dialog().nativeElement.showModal();
    if (this.session) this.refresh();
  }
  add(p: StorefrontProduct) {
    if (!p.medicine_id || this.busy) return;
    const row = this.cart.find((c) => c.product.medicine_id === p.medicine_id);
    if (!row) this.cart.push({ product: p, quantity: 1 });
    else if (row.quantity < p.available_quantity) row.quantity++;
    this.saveCart();
    this.key = '';
    this.open();
  }
  saveCart() {
    sessionStorage.setItem(
      this.cartKey,
      JSON.stringify(this.cart.map((row) => ({ medicine_id: row.product.medicine_id, quantity: row.quantity }))),
    );
  }
  setQuantity(index: number, quantity: number) {
    const row = this.cart[index];
    if (!row) return;
    row.quantity = Math.min(row.product.available_quantity, Math.max(1, Number(quantity) || 1));
    this.key = '';
    this.saveCart();
  }
  remove(index: number) {
    this.cart.splice(index, 1);
    this.key = '';
    this.saveCart();
  }
  async run(action: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await action();
    } catch (e: any) {
      if (e.status === 401 && this.session) this.logout();
      this.error = problem(e);
    } finally {
      this.busy = false;
      if (!this.destroy.destroyed) this.cd.markForCheck();
    }
  }
  async load() {
    const session = this.session!;
    this.history = await firstValueFrom(
      this.api.pharmacyRequests<Ticket[]>(this.store.store_code, session.access_token),
    );
  }
  refresh() {
    this.run(() => this.load());
  }
  login() {
    this.run(async () => {
      const payload = { mobile: this.mobile, password: this.password };
      const session = await firstValueFrom(
        this.register
          ? this.api.registerStoreCustomer({ ...payload, display_name: this.name })
          : this.api.loginStoreCustomer(payload),
      );
      this.session = session;
      this.password = '';
      this.patient = session.customer.display_name;
      sessionStorage.setItem(this.accountKey, JSON.stringify(session));
      await this.load();
    });
  }
  logout() {
    sessionStorage.removeItem(this.accountKey);
    this.session = undefined;
    this.history = [];
    this.invoice = undefined;
    this.patient =
      this.address =
      this.password =
      this.mobile =
      this.name =
      this.key =
      this.message =
        '';
    this.file = undefined;
    this.saveCart();
  }
  submit() {
    if (!this.cart.length || !this.session) return;
    this.run(async () => {
      this.key ||= crypto.randomUUID();
      const form = basketBody(
        this.key,
        {
          name: this.patient,
          channel: this.channel,
          address: this.address,
          lines: this.cart.map((c) => ({
            medicine_id: c.product.medicine_id,
            quantity: c.quantity,
            pack: 'unit',
          })),
        },
        this.rx ? this.file : undefined,
      );
      const result = await firstValueFrom(
        this.api.pharmacyRequests<{ id: number; status: string }>(
          this.store.store_code,
          this.session!.access_token,
          form,
        ),
      );
      this.cart = [];
      this.saveCart();
      this.key = '';
      this.file = undefined;
      this.address = '';
      this.tab = 'orders';
      this.message = 'Request #' + result.id + ' received. Check progress below.';
      await this.load();
    });
  }
  repeat(t: Ticket) {
    const rows = t.lines.map((l) => ({
      product: this.catalog().products.find((p) => p.medicine_id === l.medicine_id),
      quantity: l.units,
    }));
    if (!rows.every((r) => r.product && r.product.available_quantity >= r.quantity)) {
      this.error = 'One or more items are unavailable. No replacements were made.';
      return;
    }
    this.cart = rows.map((r) => ({ product: r.product!, quantity: r.quantity }));
    this.saveCart();
    this.patient = t.name;
    this.key = '';
    this.file = undefined;
    this.tab = 'cart';
    this.error = this.message = '';
  }
  calendar() {
    const date = this.reminder.replaceAll('-', '');
    if (!date) return;
    const stamp = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d+Z$/, 'Z');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BizVerse//Reminder//EN',
      'BEGIN:VEVENT',
      'UID:' + crypto.randomUUID(),
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date,
      'SUMMARY:Pharmacy refill reminder',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const a = document.createElement('a');
    a.download = 'reminder.ics';
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
