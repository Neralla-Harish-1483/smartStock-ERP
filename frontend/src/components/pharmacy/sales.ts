import { Component, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

export interface BillLine {
  medicine_id: number;
  product_id: number;
  name: string;
  strength: string;
  generic: string;
  manufacturer: string;
  composition: string;
  form: string;
  unit: string;
  units: number;
  price: string;
  tax: string;
  prescription: boolean;
  hsn: string;
  batch_id: number | null;
}
export interface Invoice {
  number: string;
  date: string;
  subtotal: string;
  discount: string;
  total: string;
  fee: string;
  tax: string;
  method: string;
  collected?: string;
  returned?: string;
  lines: (BillLine & {
    total: string;
    tax_amount: string;
    batches: { number: string; expires: string; units: number }[];
  })[];
}
export interface Ticket {
  delivery?: {action:string;carrier:string;tracking:string};
  id: number;
  name: string;
  mobile?: string;
  address?: string;
  status: string;
  channel: string;
  created_at: string;
  valid_until: string | null;
  has_rx: boolean;
  fee: number;
  lines: BillLine[];
  invoice: Invoice | null;
}
export interface Queue {
  reviewer: boolean;
  admin: boolean;
  reviewers: { id: number; user_id: number; registration: string; valid_until: string }[];
  discount: boolean;
  counter: { opening: number; expected: number } | null;
  last_close: { expected: number; counted: number } | null;
  tickets: Ticket[];
}
export function basketBody(key: string, fields: object, photo?: File) {
  const body = new FormData();
  body.append('basket', JSON.stringify({ ...fields, request_key: key }));
  if (photo) body.append('prescription', photo);
  return body;
}
export function amount(t: Ticket) {
  return t.lines.reduce((sum, l) => sum + l.units * Number(l.price), Number(t.fee));
}
export function problem(e: any) {
  return typeof e?.error?.detail === 'string'
    ? e.error.detail
    : e?.status === 422
      ? 'Check the amounts and required fields.'
      : 'Unable to confirm the request. Refresh before retrying.';
}

@Component({
  selector: 'app-pharmacy-invoice',
  imports: [CurrencyPipe],
  template: ` @if (ticket().invoice; as bill) {
    <article #receipt>
      <h2>{{ store() }}</h2>
      <b>{{ bill.number }}</b> · {{ bill.date }}
      <p>
        {{ ticket().name }} · {{ ticket().channel }} · {{ bill.method }}
        {{ bill.collected ? 'paid via ' + bill.collected : '' }}
      </p>
      @if (bill.returned) {
        <b>Returned in full · {{ bill.returned }}</b>
      }
      @for (l of bill.lines; track l.medicine_id) {
        <section>
          <b>{{ l.name }} {{ l.strength }}</b> · HSN {{ l.hsn }}<br />
          {{ l.units }} × {{ l.price | currency: 'INR' }} · {{ l.total | currency: 'INR' }}<br />
          GST {{ l.tax }}% · {{ l.tax_amount | currency: 'INR' }}
          @for (b of l.batches; track $index) {
            <div>Batch {{ b.number }} · {{ b.units }} units · Exp {{ b.expires }}</div>
          }
        </section>
      }
      <p>
        Subtotal {{ bill.subtotal | currency: 'INR' }} · Discount
        {{ bill.discount | currency: 'INR' }} · Delivery {{ bill.fee | currency: 'INR' }}
      </p>
      <p>Includes tax {{ bill.tax | currency: 'INR' }}</p>
      <strong>Total {{ bill.total | currency: 'INR' }}</strong>
    </article>
    <button (click)="print(receipt)">Print / PDF</button>
    <button (click)="share(receipt, bill.number)">Share or download</button>
    <p role="status">{{ notice() }}</p>
  }`,
  styles: [
    `
      article {
        background: white;
        border: 1px solid #dae4f4;
        padding: 18px;
        border-radius: 14px;
        font: 14px/1.6 system-ui;
        overflow-wrap: anywhere;
      }
      section {
        border-bottom: 1px dashed #78a7ef;
        padding: 10px 0;
      }
      button {
        margin: 10px 6px 0 0;
        padding: 10px 14px;
        border-radius: 10px;
        background: #1d45aa;
        color: white;
        border: none;
        cursor: pointer;
      }
    `,
  ],
})
export class PharmacyInvoice {
  ticket = input.required<Ticket>();
  store = input.required<string>();
  notice = signal('');
  print(el: HTMLElement) {
    const w = window.open('', '_blank');
    if (!w) {
      this.notice.set('Allow the print window to continue.');
      return;
    }
    w.opener = null;
    w.document.title = this.ticket().invoice!.number;
    const text = w.document.createElement('pre');
    text.style.whiteSpace = 'pre-wrap';
    text.textContent = el.innerText;
    w.document.body.appendChild(text);
    w.print();
  }
  async share(el: HTMLElement, name: string) {
    const text = el.innerText;
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text });
      } catch {
        this.notice.set('Sharing cancelled or unavailable.');
      }
      return;
    }
    const link = document.createElement('a');
    link.download = name + '.txt';
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
