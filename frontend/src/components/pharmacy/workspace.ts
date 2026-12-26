import { LocalReader } from './reader';
import { RxIcon } from './icon';
import { Locator } from './locator';
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef, DestroyRef, inject, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StorefrontService, StoreSummary } from '../../services/storefront/storefront.service';

interface Medicine {
  product_id: number;
  id: number;
  product_name: string;
  image_url: string | null;
  generic_name: string;
  barcode: string;
  manufacturer: string;
  unit: string;
  available: number;
  quantity: number;
  cost: number;
  selling_price: number;
  units_per_strip: number;
  strips_per_box: number;
  minimum_stock: number;
  reorder_level: number;
  alert_days: number;
  prescription: boolean;
  strength: string;
  available_online: boolean;
  category_id: number;
}
interface Supplier {
  id: number;
  code: string;
  name: string;
  contact: string;
  licence: string;
  gstin: string;
}
interface Batch {
  sources: { id: number | null; path: string; quantity: number }[];
  id: number;
  purchase_id: number;
  medicine_id: number;
  invoice: string;
  number: string;
  expires: string;
  manufactured: string;
  created_at: string;
  eligible: boolean;
  state: string;
  quantity: number;
  received: number;
  days_left: number;
  unit_cost: number;
}
interface Line {
  medicine_id: number;
  quantity: number;
  pack: string;
  units: number;
  received: number;
  unit_cost: number;
}
interface Purchase {
  id: number;
  supplier_id: number;
  reference: string;
  created_at: string;
  lines: Line[];
  total: number;
  cancelled: boolean;
}
interface Workspace {
  medicines: Medicine[];
  suppliers: Supplier[];
  purchases: Purchase[];
  batches: Batch[];
  categories: { id: number; name: string; medicine_count: number }[];
  movements: {
    id: number;
    batch_id: number;
    created_at: string;
    created_by: number;
    action: string;
    delta: number;
    balance: number;
    reason: string;
    temperature: number | null;
  }[];
}
type Field = [string, string, string?, number?];
@Component({
  imports: [RxIcon, LocalReader, CommonModule, FormsModule, RouterLink, Locator],
  templateUrl: './workspace.html',
  styleUrl: './workspace.css',
})
export class PharmacyWorkspace {
  private route = inject(ActivatedRoute);
  private destroy = inject(DestroyRef);
  private cd = inject(ChangeDetectorRef);
  readonly api = inject(StorefrontService);
  readonly page: string = this.route.snapshot.data['page'];
  readonly titles: Record<string, string> = {
    medicines: 'Medicine master',
    categories: 'Pharmacy medicine categories',
    suppliers: 'Suppliers',
    purchases: 'Purchase orders',
    batches: 'Batches and expiry',
    movements: 'Stock history',
    invoices: 'Purchase invoices',
  };
  stores: StoreSummary[] = [];
  code = '';
  data?: Workspace;
  query = '';
  filter = this.route.snapshot.queryParamMap.get('filter') || 'all';
  error = '';
  message = '';
  busy = true;
  importing = false;
  mode = '';
  key = 0;
  form: Record<string, any> = {};
  readonly categoryFields: Field[] = [['name','Category name']];
  readonly medicineFields: Field[] = [
    ['product_name', 'Brand and variant'],
    ['generic_name', 'Generic name'],
    ['manufacturer', 'Manufacturer'],
    ['composition', 'Composition'],
    ['strength', 'Strength'],
    ['dosage_form', 'Dosage form'],
    ['hsn', 'HSN code'],
    ['barcode', 'Barcode (optional)'],
    ['storage', 'Storage requirements'],
    ['unit', 'Base unit'],
    ['units_per_strip', 'Units per strip', 'number', 1],
    ['strips_per_box', 'Strips per box', 'number', 1],
    ['selling_price', 'Selling price / unit (₹)', 'money'],
    ['mrp', 'MRP / unit (₹)', 'money'],
    ['gst_percentage', 'Tax included (%)', 'money'],
    ['minimum_stock', 'Minimum units', 'number'],
    ['reorder_level', 'Reorder at (units)', 'number'],
    ['alert_days', 'Expiry warning (days)', 'number'],
  ];
  readonly supplierFields: Field[] = [
    ['name', 'Supplier name'],
    ['code', 'Supplier code'],
    ['licence', 'Licence number'],
    ['contact', 'Phone or email'],
    ['gstin', 'GSTIN (optional)'],
  ];
  readonly packs = ['unit', 'strip', 'box'];
  readonly actions = ['QUARANTINE', 'RELEASE', 'RECALL', 'DAMAGE', 'RETURN', 'TEMPERATURE'];

  constructor() {
    this.api
      .getMyStores()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ data }) => {
          this.stores = data.filter((s) => s.business_type_code === 'PHARMACY');
          const selected = this.api.activeStore();
          if (!this.stores.length || (selected && selected.business_type_code !== 'PHARMACY')) {
            this.fail({ error: { detail: 'Choose a pharmacy branch on the dashboard.' } });
            return;
          }
          this.select(selected?.store_code || this.stores[0].store_code);
        },
        error: (e) => this.fail(e),
      });
  }
  select(code: string) {
    this.code = this.api.selectBranch(this.stores, code);
    this.data = undefined;
    this.mode = '';
    this.message = '';
    this.query = '';
    this.load();
  }
  load() {
    this.busy = true;
    this.error = '';
    this.api
      .pharmacyData<Workspace>(this.code)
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
  fail(e: any) {
    const detail = e.error?.detail;
    this.error = Array.isArray(detail)
      ? detail.map((t) => t.loc.slice(1).join(' ') + ' — ' + t.msg).join('. ')
      : detail || 'Unable to reach the pharmacy service. Try again.';
    this.busy = false;
    this.cd.markForCheck();
  }
  medicine(id: number) {
    return this.data?.medicines.find((x) => x.id === id);
  }
  supplier(id: number) {
    return this.data?.suppliers.find((x) => x.id === id)?.name;
  }
  purchase(id: number) {
    return this.data?.purchases.find((x) => x.id === id);
  }
  batch(id: number) {
    return this.data?.batches.find((x) => x.id === id);
  }
  matches(...fields: unknown[]) {
    return fields.join(' ').toLowerCase().includes(this.query.toLowerCase().trim());
  }
  status(p: Purchase) {
    if (p.cancelled) return 'Cancelled';
    if (p.lines.every((l) => l.received === l.units)) return 'Received';
    return p.lines.some((l) => l.received) ? 'Partial' : 'Open';
  }
  batchStatus(b: Batch) {
    if (!b.quantity) return 'Empty';
    if (b.days_left <= 0) return 'Expired';
    if (!b.eligible) return b.state;
    return b.days_left <= (this.medicine(b.medicine_id)?.alert_days ?? 0) ? 'Expiring' : 'Active';
  }
  get stockValue() {
    return this.data?.medicines.reduce((sum, m) => sum + Number(m.cost), 0) ?? 0;
  }
  get batches() {
    return (
      this.data?.batches.filter((b) => {
        const m = this.medicine(b.medicine_id);
        return (
          (this.filter === 'all' || this.batchStatus(b).toLowerCase() === this.filter) &&
          this.matches(b.number, b.invoice, m?.product_name, m?.generic_name, m?.barcode)
        );
      }) ?? []
    );
  }
  nextBatch(b: Batch) {
    return (
      b.eligible &&
      this.data?.batches.find((x) => x.medicine_id === b.medicine_id && x.eligible)?.id === b.id
    );
  }
  get invoices() {
    const grouped = new Map<
      string,
      {
        invoice: string;
        reference: string;
        supplier: string;
        date: string;
        total: number;
        items: Batch[];
      }
    >();
    for (const batch of this.data?.batches ?? []) {
      const purchase = this.purchase(batch.purchase_id)!;
      const key = batch.purchase_id + '-' + batch.invoice;
      const group = grouped.get(key) ?? {
        invoice: batch.invoice,
        reference: purchase.reference,
        supplier: this.supplier(purchase.supplier_id) ?? '',
        date: batch.created_at,
        total: 0,
        items: [] as Batch[],
      };
      group.items.push(batch);
      group.total += batch.received * batch.unit_cost;
      grouped.set(key, group);
    }
    return [...grouped.values()]
      .filter((i) => this.matches(i.supplier, i.invoice, i.reference))
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  open(mode: string, key = 0) {
    this.key = key;
    this.mode = mode;
    this.error = '';
    this.message = '';
    this.form = {};
    if (mode === 'medicines') {
      this.form = {
        barcode: '',
        unit: 'Tablet',
        prescription: true,
        available_online: true,
        units_per_strip: 1,
        strips_per_box: 1,
        alert_days: 90,
        minimum_stock: 0,
        reorder_level: 0,
        gst_percentage: 0,
      };
      if (key) {
        const item = this.medicine(key)!;
        const values: Record<string, any> = { ...item };
        for (const name of [
          ...this.medicineFields.map((f) => f[0]),
          'category_id',
          'prescription',
          'available_online',
        ])
          this.form[name] = values[name] ?? '';
      }
    }
    if (mode === 'purchases') this.form = { lines: [{ quantity: 1, pack: 'unit' }] };
    if (mode === 'receive')
      this.form = { batches: [{ quantity: 1, pack: 'unit', quarantine: false }] };
    if (mode === 'adjust')
      this.form = { action: 'QUARANTINE', source_id: this.batch(key)?.sources[0]?.id ?? 0 };
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  addLine() {
    if (this.mode === 'receive')
      this.form['batches'].push({ quantity: 1, pack: 'unit', quarantine: false });
    else this.form['lines'].push({ quantity: 1, pack: 'unit' });
  }
  get lines(): any[] {
    return this.form[this.mode === 'receive' ? 'batches' : 'lines'] ?? [];
  }
  units(l: any) {
    const m = this.medicine(l.medicine_id);
    return (
      l.quantity *
      (l.pack === 'box'
        ? (m?.units_per_strip || 1) * (m?.strips_per_box || 1)
        : l.pack === 'strip'
          ? m?.units_per_strip || 1
          : 1)
    );
  }
  readonly locators = viewChildren(Locator);

  importExcel(event: Event, kind: 'categories' | 'medicines') {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.error = 'Choose an .xlsx Excel file.';
      return;
    }
    if (this.importing) return;
    this.importing = true;
    this.error = '';
    this.message = '';
    this.api.pharmacyImport<{ imported: number; total_rows: number; errors: { row: number; detail: string }[] }>(
      this.code, kind, file,
    ).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: ({ data }) => {
        this.message = `Imported ${data.imported} of ${data.total_rows} ${kind}.`;
        this.error = data.errors.slice(0, 8).map((item) => `Row ${item.row}: ${item.detail}`).join(' | ');
        if (data.errors.length > 8) this.error += ` | and ${data.errors.length - 8} more errors`;
        this.importing = false;
        this.load();
        this.cd.markForCheck();
      },
      error: (e) => {
        this.error = e.error?.detail || `Unable to import Pharmacy ${kind}.`;
        this.importing = false;
        this.cd.markForCheck();
      },
    });
  }
  downloadTemplate(kind: 'categories' | 'medicines') {
    if (this.importing) return;
    this.importing = true;
    this.api.pharmacyImportTemplate(this.code, kind).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: (file) => {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = `pharmacy_${kind}_template.xlsx`;
        link.click();
        URL.revokeObjectURL(url);
        this.importing = false;
        this.cd.markForCheck();
      },
      error: (e) => {
        this.error = e.error?.detail || `Unable to download the Pharmacy ${kind} template.`;
        this.importing = false;
        this.cd.markForCheck();
      },
    });
  }
  photo(productId: number, input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file || this.busy) return;
    input.value = '';
    this.busy = true;
    this.error = this.message = '';
    this.api
      .updateStoreProduct(this.code, productId, {}, file)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.message = 'Medicine photo updated and ready for the storefront.';
          this.load();
          this.busy = false;
          this.cd.markForCheck();
        },
        error: (e) => this.fail(e),
      });
  }
  submit() {
    if (this.busy) return;
    let path = this.mode,
      body = this.form;
    if (this.mode === 'medicines' && this.key) path += '/' + this.key;
    if (this.mode === 'receive' || this.mode === 'cancel')
      path = 'purchases/' + this.key + '/' + this.mode;
    if (this.mode === 'adjust') {
      path = 'batches/' + this.key + '/adjust';
      const { action, reason, quantity, temperature } = this.form;
      body = {
        action,
        reason,
        source_id: this.form['source_id'] || null,
        quantity: ['DAMAGE', 'RETURN'].includes(action) ? quantity : 0,
        temperature: action === 'TEMPERATURE' ? temperature : null,
      };
    }
    this.busy = true;
    this.error = '';
    this.api
      .savePharmacy(this.code, path, body)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.mode = '';
          this.message = 'Saved successfully.';
          this.query = '';
          this.load();
          this.cd.markForCheck();
        },
        error: (e) => this.fail(e),
      });
  }
}
