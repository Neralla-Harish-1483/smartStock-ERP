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
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as QRCode from 'qrcode';
import { StorefrontService, StoreSummary } from '../../services/storefront/storefront.service';
import { Locator, RackData, Place, Stock } from './locator';

type Detector = new (options: { formats: string[] }) => {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
};
@Component({
  imports: [DatePipe, FormsModule, RouterLink, Locator],
  templateUrl: './racks.html',
  styleUrl: './racks.css',
})
export class Racks {
  readonly api = inject(StorefrontService);
  private route = inject(ActivatedRoute);
  private cd = inject(ChangeDetectorRef);
  private destroy = inject(DestroyRef);
  readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('camera');
  readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  readonly finders = viewChildren(Locator);
  readonly label = viewChild.required<ElementRef<HTMLDialogElement>>('label');
  readonly cells = Array.from({ length: 36 }, (_, i) => i + 1);
  readonly params = this.route.snapshot.queryParamMap;
  branch = '';
  stores: StoreSummary[] = [];
  data?: RackData;
  view = this.params.has('lookup') ? 'Search' : 'Map';
  busy = true;
  message = '';
  error = '';
  query = '';
  scanText = '';
  qr = '';
  qrUrl = '';
  selected?: Place;
  editing = false;
  parent?: Place;
  newCode = '';
  shelves = 4;
  bins = 5;
  moving?: Stock;
  destination: number | null = null;
  units = 1;
  reason = 'Put away';
  scanning = false;
  private stream?: MediaStream;
  private scanId = 0;
  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      if (!this.data || !params.has('location')) return;
      const location = this.place(Number(params.get('location')));
      if (location && params.get('branch') === this.branch) this.choose(location);
    });
    this.api
      .getMyStores()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ data }) => {
          this.stores = data.filter((s) => s.business_type_code === 'PHARMACY');
          const code =
            this.params.get('branch') ||
            this.api.activeStore()?.store_code ||
            this.stores[0]?.store_code;
          if (!code || !this.stores.some((s) => s.store_code === code)) {
            this.fail('This pharmacy is unavailable to your account.');
            return;
          }
          this.select(code, Number(this.params.get('location')));
        },
        error: () => this.fail('Unable to verify store access.'),
      });
  }
  select(code: string, id = 0) {
    this.stop();
    this.data = undefined;
    this.selected = undefined;
    this.message = '';
    this.query = '';
    this.scanText = '';
    this.branch = this.api.selectBranch(this.stores, code);
    this.load(id);
  }
  fail(message: string) {
    this.error = message;
    this.busy = false;
    this.cd.markForCheck();
  }
  load(id = this.selected?.id) {
    this.busy = true;
    this.error = '';
    this.api
      .locations<RackData>(this.branch)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (d) => {
          this.data = d;
          this.places = new Map(d.locations.map((place) => [place.id, place]));
          this.counts.clear();
          for (const row of d.stock) {
            if (row.bin_id)
              this.counts.set(row.bin_id, (this.counts.get(row.bin_id) ?? 0) + row.quantity);
          }
          this.busy = false;
          this.selected =
            d.locations.find((p) => p.path === this.pendingPath) || this.place(id) || this.zones[0];
          this.pendingPath = undefined;
          if (id && !this.place(id)) this.fail('Location not found in this branch.');
          this.cd.markForCheck();
          if (this.view === 'Search') setTimeout(() => this.search()?.nativeElement.focus());
        },
        error: () => this.fail('Unable to load the rack map.'),
      });
  }
  save(path: string, body: unknown, focusPath?: string) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    this.message = '';
    this.api
      .savePharmacy(this.branch, 'locations' + path, body)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.moving = undefined;
          this.editing = false;
          this.message = 'Changes saved.';
          this.pendingPath = focusPath;
          this.load();
          this.cd.markForCheck();
        },
        error: (e) =>
          this.fail(
            typeof e.error?.detail === 'string'
              ? e.error.detail
              : 'Check the location code and quantities.',
          ),
      });
  }
  private pendingPath?: string;
  private places = new Map<number, Place>();
  private counts = new Map<number, number>();
  get zones() {
    return this.children(null);
  }
  children(id: number | null) {
    return this.data?.locations.filter((l) => l.parent_id === id) ?? [];
  }
  place(id?: number | null) {
    return id ? this.places.get(id) : undefined;
  }
  get zone() {
    return this.zones.find((z) => this.within(this.selected, z));
  }
  get rack() {
    return this.data?.locations.find((r) => r.kind === 'rack' && this.within(this.selected, r));
  }
  get rackList() {
    return this.zone ? this.children(this.zone.id) : [];
  }
  get binList() {
    return this.data?.locations.filter((l) => l.kind === 'bin') ?? [];
  }
  within(node?: Place, root?: Place) {
    return !!node && !!root && (node.path === root.path || node.path.startsWith(root.path + '/'));
  }
  get scoped() {
    return this.data?.stock.filter((s) => this.within(this.place(s.bin_id), this.selected)) ?? [];
  }
  get unassigned() {
    return this.data?.stock.filter((s) => !s.bin_id) ?? [];
  }
  get currentRows() {
    return this.view === 'Unassigned' ? this.unassigned : this.scoped;
  }
  get positionMap() {
    return new Map(this.rackList.map((r) => [r.position, r]));
  }
  stock(p: Place) {
    return this.counts.get(p.id) ?? 0;
  }
  med(s: Stock) {
    return this.data!.medicines.find((m) => m.id === s.medicine_id)!;
  }
  get matches() {
    const terms = this.query.trim().toLowerCase().split(/\s+/);
    return (
      this.data?.medicines.filter((m) => {
        const text = [m.name, m.generic, m.manufacturer, m.barcode, m.strength]
          .join(' ')
          .toLowerCase();
        return terms.every((term) => text.includes(term));
      }) ?? []
    );
  }
  choose(place: Place) {
    this.selected = place;
    this.view = 'Map';
    this.error = '';
    this.message = '';
  }
  create(parent?: Place) {
    this.parent = parent;
    this.editing = true;
    this.newCode = '';
    this.error = '';
    this.message = '';
  }
  add() {
    const rack = this.parent?.kind === 'zone';
    this.save(
      '',
      {
        parent_id: this.parent?.id ?? null,
        code: this.newCode,
        shelves: rack ? this.shelves : 0,
        bins: rack ? this.bins : 0,
      },
      (this.parent ? this.parent.path + '/' : '') + this.newCode.trim().toUpperCase(),
    );
  }
  position(n: number) {
    if (this.rack) this.save('/layout', { rack_id: this.rack.id, position: n });
    else {
      const p = this.positionMap.get(n);
      if (p) this.choose(p);
    }
  }
  move(row: Stock) {
    this.moving = row;
    this.reason = row.bin_id ? 'Relocation' : 'Put away';
    this.units = row.quantity;
    this.destination = this.binList.find((b) => b.id !== row.bin_id)?.id ?? null;
    this.error = '';
  }
  submitMove() {
    const row = this.moving!;
    this.save('/move', {
      batch_id: row.batch_id,
      source_id: row.bin_id,
      destination_id: this.destination,
      quantity: this.units,
      reason: this.reason,
    });
  }
  async showLabel() {
    if (!this.selected) return;
    const url = new URL('store-racks', document.baseURI);
    url.searchParams.set('branch', this.branch);
    url.searchParams.set('location', String(this.selected.id));
    this.qrUrl = url.href;
    try {
      this.qr = await QRCode.toDataURL(this.qrUrl, { width: 440, margin: 4 });
      this.cd.detectChanges();
      this.label().nativeElement.showModal();
    } catch {
      this.fail('Unable to generate this QR label.');
    }
  }
  lookup(value: string) {
    this.stop();
    const text = value.trim();
    let p = this.data?.locations.find((l) => l.path === text.toUpperCase());
    try {
      const url = new URL(text);
      if (url.pathname.endsWith('/store-racks') && url.searchParams.get('branch') === this.branch)
        p = this.place(Number(url.searchParams.get('location')));
    } catch {
      /* A typed location path is valid too. */
    }
    if (!p) {
      this.fail('Unknown location. Verify the label and selected branch.');
      return;
    }
    this.choose(p);
    this.scanText = '';
    this.cd.markForCheck();
  }
  async scan() {
    const Reader = (window as unknown as { BarcodeDetector?: Detector }).BarcodeDetector;
    if (!Reader || !navigator.mediaDevices) {
      this.fail(
        'Camera scanning is unavailable. Use a phone camera, USB scanner or enter the label path.',
      );
      return;
    }
    this.stop();
    this.error = '';
    this.scanning = true;
    const run = this.scanId;
    try {
      const reader = new Reader({ formats: ['qr_code'] });
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (run !== this.scanId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      const video = this.video().nativeElement;
      video.srcObject = stream;
      await video.play();
      while (run === this.scanId) {
        const [match] = await reader.detect(video);
        if (run !== this.scanId) return;
        if (match) {
          this.lookup(match.rawValue);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 220));
      }
    } catch {
      if (run === this.scanId) {
        this.stop();
        this.fail('Camera unavailable. Scan with your phone or enter the location path.');
      }
    }
  }
  stop() {
    this.scanId++;
    this.scanning = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
  }
  ngOnDestroy() {
    this.stop();
  }
  @HostListener('document:keydown', ['$event']) key(e: KeyboardEvent) {
    if (document.querySelector('dialog[open]') || this.busy) return;
    if (e.key === 'Escape') {
      this.stop();
      this.editing = false;
      this.moving = undefined;
      this.error = '';
      return;
    }
    if (this.editing || this.moving) return;
    if (e.key === 'F4') {
      e.preventDefault();
      this.view = 'Search';
      setTimeout(() => this.search()?.nativeElement.focus());
    }
  }
}
