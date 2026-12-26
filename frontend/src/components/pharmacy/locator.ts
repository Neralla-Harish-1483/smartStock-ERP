import {
  Component,
  ElementRef,
  input,
  signal,
  viewChild,
  inject,
  HostListener,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StorefrontService } from '../../services/storefront/storefront.service';
import { RxIcon } from './icon';

export interface Place {
  id: number;
  parent_id: number | null;
  kind: string;
  code: string;
  path: string;
  position: number | null;
}
export interface Stock {
  batch_id: number;
  medicine_id: number;
  bin_id: number | null;
  quantity: number;
  number: string;
  invoice: string;
  expires: string;
  state: string;
  eligible: boolean;
}
export interface Item {
  id: number;
  product_id: number;
  name: string;
  generic: string;
  strength: string;
  manufacturer: string;
  barcode: string;
  image: string | null;
  unit: string;
}
export interface RackData {
  locations: Place[];
  medicines: Item[];
  stock: Stock[];
  history: {
    id: number;
    name: string;
    number: string;
    invoice: string;
    source_id: number | null;
    destination_id: number | null;
    action: string;
    quantity: number;
    reason: string;
    created_at: string;
    created_by: number;
  }[];
}

@Component({
  selector: 'app-locator',
  imports: [DatePipe, RouterLink, RxIcon],
  template: `
    <button class="pin" type="button" aria-label="Locate medicine" title="Locate medicine (F4 when focused)" (click)="open()" (keydown.f4)="$event.preventDefault(); open()">
      <rx-icon name="box" /> <span>Locate stock</span>
    </button>
    <dialog #popup aria-label="Medicine stock locations" (close)="clear()">
      <header class="dialog-head">
        <div><span class="eyebrow">PHARMACY INVENTORY</span><b>{{ api.activeStore()?.store_name }}</b></div>
        <button class="close-button" type="button" aria-label="Close locations" (click)="popup.close()">&times;</button>
      </header>
      @if (error()) {
        <div class="error-box" role="alert"><rx-icon name="warn" />{{ error() }}</div>
      } @else if (data(); as d) {
        @if (d.medicines[0]; as med) {
          <section class="medicine-card">
            @if (med.image) { <img class="medicine-image" [src]="api.imageUrl(med.image)" [alt]="med.name + ' package'" /> }
            @else { <span class="medicine-placeholder"><rx-icon name="pill" /></span> }
            <div class="medicine-info">
              <span class="eyebrow">MEDICINE</span>
              <h2>{{ med.name }} <span>{{ med.strength }}</span></h2>
              <p>{{ med.generic }} / {{ med.manufacturer }} / {{ med.unit }}</p>
              <span class="barcode">Barcode: {{ med.barcode || 'Not recorded' }}</span>
            </div>
          </section>
          <div class="stock-summary">
            <div><span class="summary-icon available-icon"><rx-icon name="check" /></span><small>Available units</small><strong>{{ available() || 0 }}</strong></div>
            <div><span class="summary-icon"><rx-icon name="box" /></span><small>Stock positions</small><strong>{{ d.stock.length }}</strong></div>
            <div><span class="summary-icon"><rx-icon name="clock" /></span><small>Tracked batches</small><strong>{{ batchCount(d.stock) }}</strong></div>
          </div>
          @if (d.stock[index()]; as row) {
            <section class="selected-stock">
              <header class="section-heading"><div><span class="eyebrow">SELECTED STOCK</span><h3>Batch {{ row.number }}</h3></div>
                <span class="state-pill" [class.state-good]="row.eligible" [class.state-warn]="!row.eligible">{{ row.eligible ? 'Available' : row.state }}</span>
              </header>
              <div class="batch-facts">
                <div><small>Units at this location</small><b>{{ row.quantity }}</b></div>
                <div><small>Expiry date</small><b>{{ row.expires | date: 'dd MMM yyyy' }}</b></div>
                <div><small>Supplier invoice</small><b>{{ row.invoice || 'Not recorded' }}</b></div>
              </div>
              @if (place(row.bin_id); as bin) {
                @if (place(bin.parent_id); as shelf) {
                  @if (place(shelf.parent_id); as rack) {
                    <div class="location-card">
                      <span class="location-icon"><rx-icon name="pin" /></span>
                      <div><small>Stored at</small><strong>{{ place(rack.parent_id)?.code || 'Main zone' }} / {{ rack.code }} / {{ shelf.code }} / {{ bin.code }}</strong><small class="full-path">{{ bin.path }}</small></div>
                    </div>
                    <div class="rack-map-head"><b>Rack map</b><small>Blue outline marks the selected bin</small></div>
                    <div class="rack-map">
                      @for (level of children(rack.id); track level.id) {
                        <div class="rack-shelf" [class.selected-shelf]="level.id === shelf.id">
                          <span class="shelf-label">{{ level.code }}</span>
                          <div class="bin-row">
                            @for (cell of children(level.id); track cell.id) {
                              <button type="button" class="bin-cell" [class.bin-selected]="cell.id === bin.id" [disabled]="stockIndex(cell.id) < 0" (click)="index.set(stockIndex(cell.id))">
                                {{ cell.code }}<small>{{ stockQuantity(cell.id) || 'Empty' }}</small>
                              </button>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  }
                }
              } @else {
                <div class="location-card unassigned"><span class="location-icon"><rx-icon name="warn" /></span><div><small>Storage location</small><strong>Unassigned stock</strong><small class="full-path">No bin has been recorded for this batch yet.</small></div></div>
              }
            </section>
            <section class="location-list-section">
              <header class="section-heading"><div><h3>All stock locations</h3><small>Choose a row to view its batch and rack details.</small></div><span class="keyboard-tip"><rx-icon name="arrow" /> Use up / down keys</span></header>
              <div class="location-list">
                @for (item of d.stock; track $index) {
                  <button type="button" class="location-row" [class.row-selected]="index() === $index" (click)="index.set($index)">
                    <span class="row-select"><rx-icon [name]="index() === $index ? 'check' : 'box'" /></span>
                    <span class="row-details"><b>{{ item.number }}</b><small>{{ place(item.bin_id)?.path || 'Unassigned stock' }} / Expires {{ item.expires | date: 'dd MMM yyyy' }}</small></span>
                    <span class="row-quantity"><b>{{ item.quantity }}</b><small>units</small></span>
                    <span class="state-pill" [class.state-good]="item.eligible" [class.state-warn]="!item.eligible">{{ item.eligible ? 'Available' : item.state }}</span>
                  </button>
                } @empty {
                  <div class="no-stock"><rx-icon name="box" /><b>No stock has been received</b><small>Receive a purchase to see batches and rack locations here.</small><a routerLink="/store-purchases" (click)="popup.close()">Open purchases</a></div>
                }
              </div>
            </section>
            <footer class="dialog-footer">
              <small>Location records help staff find the right batch. Always verify the physical label before dispensing.</small>
              <a class="rack-link" routerLink="/store-racks" [queryParams]="{ branch: code(), location: d.stock[index()]?.bin_id }" (click)="popup.close()"><rx-icon name="external" /> Open full rack map</a>
            </footer>
          } @else {
            <div class="no-stock"><rx-icon name="box" /><b>No stock has been received</b><small>This medicine is in the master, but it has no received batches to locate.</small><a routerLink="/store-purchases" (click)="popup.close()">Open purchases</a></div>
          }
        } @else {
          <div class="no-stock"><rx-icon name="pill" /><b>Medicine record not found</b><small>This product is not linked to the Pharmacy medicine master.</small></div>
        }
      } @else {
        <div class="locator-loading" role="status"><span class="loading-ring"></span><b>Loading stock locations</b><small>Checking batches and rack positions...</small></div>
      }
    </dialog>`,
  styles: [
    `
      :host { display: inline-block; }
      .pin,.close-button,.bin-cell,.location-row,.rack-link { align-items: center; cursor: pointer; display: inline-flex; font: inherit; }
      .pin { background: #fff; border: 1px solid #dae4f4; border-radius: 9px; color: #1d45aa; font-size: 12px; font-weight: 700; gap: 6px; margin: 3px 0; padding: 7px 10px; }
      .pin:hover { background: #ecf2ff; border-color: #b5c8ee; }
      .pin rx-icon { height: 15px; width: 15px; }
      dialog { background: #f7f9fc; border: 0; border-radius: 20px; box-shadow: 0 24px 80px #101d3940; box-sizing: border-box; color: #172c51; font: 14px/1.45 system-ui,sans-serif; inset: 0; margin: auto; max-height: min(92dvh, 900px); overflow: auto; padding: 0; text-align: left; width: min(760px, 94vw); }
      dialog::backdrop { background: #101d39b8; backdrop-filter: blur(3px); }
      .dialog-head { align-items: center; background: linear-gradient(115deg,#122952,#1d45aa 65%,#2c61d9); color: #fff; display: flex; justify-content: space-between; padding: 17px 22px; }
      .dialog-head b { display: block; font-size: 14px; margin-top: 2px; }
      .eyebrow { color: #6682bd; display: block; font-size: 9px; font-weight: 850; letter-spacing: .11em; }
      .dialog-head .eyebrow { color: #bfcee8; }
      .close-button { background: #ffffff18; border: 1px solid #ffffff35; border-radius: 9px; color: #fff; font-size: 22px; height: 35px; justify-content: center; line-height: 1; width: 35px; }
      .close-button:hover { background: #ffffff30; }
      .medicine-card { align-items: center; background: #fff; border-bottom: 1px solid #e3eaf4; display: flex; gap: 15px; margin: 0; padding: 19px 22px; }
      .medicine-image,.medicine-placeholder { background: #ecf2ff; border: 1px solid #e1e9f8; border-radius: 14px; flex: 0 0 76px; height: 76px; object-fit: contain; width: 76px; }
      .medicine-placeholder { align-items: center; color: #255ad6; display: flex; justify-content: center; }
      .medicine-placeholder rx-icon { height: 32px; width: 32px; }
      .medicine-info { min-width: 0; }
      h2 { color: #172c51; font-size: 20px; letter-spacing: -.035em; margin: 3px 0; }
      h2 span { color: #526582; font-size: 15px; font-weight: 600; }
      .medicine-info p { color: #526582; font-size: 12px; margin: 3px 0; }
      .barcode { color: #7888a2; font-size: 10px; }
      .stock-summary { display: grid; gap: 9px; grid-template-columns: repeat(3,minmax(0,1fr)); padding: 13px 22px; }
      .stock-summary > div { align-items: center; background: #fff; border: 1px solid #e3eaf4; border-radius: 12px; column-gap: 8px; display: grid; grid-template-columns: 30px 1fr; padding: 9px 11px; }
      .summary-icon { align-items: center; background: #ecf2ff; border-radius: 9px; color: #255ad6; display: inline-flex; grid-row: span 2; height: 29px; justify-content: center; width: 29px; }
      .summary-icon rx-icon { height: 15px; width: 15px; }
      .available-icon { background: #eaf5ee; color: #167348; }
      .stock-summary small,.batch-facts small { color: #71809a; font-size: 10px; }
      .stock-summary strong { color: #172c51; font-size: 17px; line-height: 1.15; }
      .selected-stock,.location-list-section { background: #fff; border: 1px solid #e2e9f2; border-radius: 14px; margin: 0 22px 13px; padding: 14px; }
      .section-heading { align-items: center; display: flex; gap: 10px; justify-content: space-between; }
      h3 { color: #172c51; font-size: 14px; margin: 2px 0; }
      .state-pill { background: #eff2f6; border-radius: 20px; color: #5d6b80; display: inline-block; font-size: 9px; font-weight: 800; padding: 4px 8px; white-space: nowrap; }
      .state-good { background: #eaf5ee; color: #176b47; }
      .state-warn { background: #fff1dc; color: #925c00; }
      .batch-facts { border-bottom: 1px solid #e8edf5; display: grid; gap: 8px; grid-template-columns: repeat(3,minmax(0,1fr)); margin-top: 11px; padding-bottom: 11px; }
      .batch-facts > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .batch-facts b { color: #273e66; font-size: 11px; overflow-wrap: anywhere; }
      .location-card { align-items: center; background: #f4f7fc; border: 1px solid #e4eaf5; border-radius: 11px; display: flex; gap: 10px; margin-top: 10px; padding: 10px; }
      .location-icon { align-items: center; background: #e5edfb; border-radius: 10px; color: #255ad6; display: inline-flex; flex: 0 0 33px; height: 33px; justify-content: center; }
      .location-icon rx-icon { height: 16px; width: 16px; }
      .location-card > div { min-width: 0; }
      .location-card small,.location-card strong { display: block; }
      .location-card small { color: #73819a; font-size: 9px; }
      .location-card strong { color: #203b69; font-size: 12px; overflow-wrap: anywhere; }
      .location-card .full-path { color: #8490a5; margin-top: 2px; }
      .unassigned { background: #fff8ec; border-color: #f1dfbd; }
      .unassigned .location-icon { background: #fff0d7; color: #986100; }
      .rack-map-head { align-items: center; display: flex; justify-content: space-between; margin: 12px 0 6px; }
      .rack-map-head b { color: #354d77; font-size: 11px; }
      .rack-map-head small { color: #8390a5; font-size: 9px; }
      .rack-map { background: #f7f9fc; border: 1px solid #e5eaf3; border-radius: 10px; max-height: 145px; overflow: auto; }
      .rack-shelf { align-items: center; border-bottom: 2px solid #d8e0ef; display: flex; gap: 10px; min-width: max-content; padding: 7px 9px; }
      .selected-shelf { background: #eef3fc; }
      .shelf-label { color: #71809a; font-size: 9px; font-weight: 800; min-width: 26px; }
      .bin-row { display: flex; gap: 5px; }
      .bin-cell { align-items: center; background: #fff; border: 1px solid #dce4f1; border-radius: 7px; color: #526582; flex-direction: column; font-size: 9px; justify-content: center; min-height: 39px; min-width: 48px; padding: 4px; }
      .bin-cell small { color: #8692a7; font-size: 8px; }
      .bin-cell.bin-selected { background: #255ad6; border-color: #255ad6; color: #fff; }
      .bin-selected small { color: #e0e9ff; }
      .bin-cell:disabled { background: #f4f6f9; color: #9ba5b4; }
      .keyboard-tip { align-items: center; color: #77859d; display: inline-flex; font-size: 9px; gap: 4px; }
      .keyboard-tip rx-icon { height: 13px; transform: rotate(90deg); width: 13px; }
      .location-list-section { padding-bottom: 10px; }
      .location-list-section .section-heading { margin-bottom: 9px; }
      .location-list-section .section-heading > div > small { color: #77859d; display: block; font-size: 9px; margin-top: 2px; }
      .location-list { display: grid; gap: 6px; max-height: 190px; overflow: auto; }
      .location-row { background: #fff; border: 1px solid #e5eaf2; border-radius: 10px; color: inherit; display: grid; gap: 9px; grid-template-columns: 28px minmax(0,1fr) auto auto; padding: 8px; text-align: left; width: 100%; }
      .location-row:hover { background: #f7f9fd; border-color: #bdcce8; }
      .location-row.row-selected { background: #f0f4fc; border-color: #7091d2; }
      .row-select { align-items: center; background: #edf2fb; border-radius: 8px; color: #5070b1; display: inline-flex; height: 27px; justify-content: center; width: 27px; }
      .row-select rx-icon { height: 14px; width: 14px; }
      .row-details { min-width: 0; }
      .row-details b,.row-details small,.row-quantity b,.row-quantity small { display: block; }
      .row-details b { color: #263f69; font-size: 10px; }
      .row-details small { color: #7b879b; font-size: 9px; overflow-wrap: anywhere; }
      .row-quantity { text-align: right; }
      .row-quantity b { color: #1d45aa; font-size: 13px; }
      .row-quantity small { color: #8490a5; font-size: 8px; }
      .no-stock { align-items: center; background: #fff; border: 1px dashed #d5deeb; border-radius: 13px; color: #66758d; display: flex; flex-direction: column; margin: 0 22px 18px; padding: 24px 14px; text-align: center; }
      .no-stock > rx-icon { color: #7b90b9; height: 25px; margin-bottom: 7px; width: 25px; }
      .no-stock b { color: #30476f; font-size: 12px; }
      .no-stock small { font-size: 10px; margin-top: 3px; }
      .no-stock a { color: #1d45aa; font-size: 10px; margin-top: 7px; }
      .dialog-footer { align-items: center; background: #f4f7fc; border-top: 1px solid #e4eaf3; display: flex; gap: 12px; justify-content: space-between; padding: 12px 22px; }
      .dialog-footer > small { color: #74819a; font-size: 9px; max-width: 390px; }
      .rack-link { background: #255ad6; border-radius: 9px; color: #fff; flex: 0 0 auto; font-size: 10px; gap: 6px; padding: 8px 10px; text-decoration: none; }
      .rack-link:hover { background: #123887; }
      .rack-link rx-icon { height: 13px; width: 13px; }
      .error-box { align-items: center; background: #fff1ef; border: 1px solid #f3d3cf; border-radius: 12px; color: #94473d; display: flex; gap: 9px; margin: 22px; padding: 13px; }
      .error-box rx-icon { height: 17px; width: 17px; }
      .locator-loading { align-items: center; color: #526582; display: flex; flex-direction: column; gap: 5px; padding: 55px 15px; }
      .locator-loading small { color: #8190a7; font-size: 10px; }
      .loading-ring { animation: spin .8s linear infinite; border: 3px solid #dce5f4; border-top-color: #255ad6; border-radius: 50%; height: 23px; margin-bottom: 7px; width: 23px; }
      @keyframes spin { to { transform: rotate(360deg); } }
      @media (max-width: 560px) {
        dialog { border-radius: 15px; max-height: 94dvh; width: 96vw; }
        .dialog-head { padding: 13px 15px; }
        .medicine-card { gap: 10px; padding: 13px 15px; }
        .medicine-image,.medicine-placeholder { flex-basis: 58px; height: 58px; width: 58px; }
        h2 { font-size: 16px; }
        .stock-summary { gap: 5px; padding: 9px 12px; }
        .stock-summary > div { align-items: start; display: flex; flex-direction: column; gap: 3px; padding: 8px; }
        .summary-icon { display: none; }
        .stock-summary small { font-size: 8px; }
        .stock-summary strong { font-size: 15px; }
        .selected-stock,.location-list-section { margin-left: 12px; margin-right: 12px; padding: 10px; }
        .batch-facts { gap: 6px; }
        .batch-facts small { font-size: 8px; }
        .batch-facts b { font-size: 9px; }
        .location-row { gap: 6px; grid-template-columns: 25px minmax(0,1fr) auto; }
        .location-row > .state-pill { grid-column: 2; justify-self: start; }
        .dialog-footer { align-items: stretch; flex-direction: column; padding: 10px 14px; }
        .rack-link { justify-content: center; }
      }
    `,

  ],
})
export class Locator {
  readonly api = inject(StorefrontService);
  readonly code = input.required<string>();
  readonly product = input.required<number>();
  readonly batch = input<number>();
  readonly bin = input<number | null>();
  readonly popup = viewChild.required<ElementRef<HTMLDialogElement>>('popup');
  readonly data = signal<RackData | null>(null);
  readonly index = signal(0);
  readonly error = signal('');
  private request?: { unsubscribe(): void };
  place(id: number | null) {
    return this.data()?.locations.find((p) => p.id === id);
  }
  children(id: number) {
    return this.data()?.locations.filter((p) => p.parent_id === id);
  }
  stockIndex(id: number) {
    return this.data()?.stock.findIndex((s) => s.bin_id === id) ?? -1;
  }
  stockQuantity(id: number) {
    const index = this.stockIndex(id);
    return index < 0 ? 0 : this.data()?.stock[index].quantity ?? 0;
  }
  batchCount(rows: Stock[]) {
    return new Set(rows.map((row) => row.batch_id)).size;
  }
  available() {
    return this.data()?.stock.reduce((n, s) => n + (s.eligible ? s.quantity : 0), 0);
  }
  open() {
    this.clear();
    this.popup().nativeElement.showModal();
    this.request = this.api.locations<RackData>(this.code(), this.product()).subscribe({
      next: (d) => {
        this.index.set(
          Math.max(
            0,
            d.stock.findIndex((s) =>
              this.batch() !== undefined
                ? s.batch_id === this.batch() &&
                  (this.bin() === undefined || s.bin_id === this.bin())
                : s.eligible,
            ),
          ),
        );
        this.data.set(d);
      },
      error: () => this.error.set('Unable to load locations for this branch.'),
    });
  }
  clear() {
    this.request?.unsubscribe();
    this.data.set(null);
    this.index.set(0);
    this.error.set('');
  }
  ngOnDestroy() {
    this.clear();
  }
  @HostListener('keydown', ['$event']) navigate(event: KeyboardEvent) {
    const count = this.data()?.stock.length;
    if (!count || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    this.index.set((this.index() + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
  }
}
