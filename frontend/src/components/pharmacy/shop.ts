import { MedicineIndex } from './medicine-index';
import { Component, computed, inject, input, OnDestroy, OnInit, signal } from '@angular/core';
import { Checkout } from './checkout';
import { CurrencyPipe } from '@angular/common';
import {
  StorefrontCatalog,
  StorefrontProduct,
  StorefrontService,
} from '../../services/storefront/storefront.service';

@Component({
  selector: 'app-pharmacy-shop',
  imports: [CurrencyPipe, Checkout],
  templateUrl: './shop.html',
  styleUrl: './shop.css',
})
export class PharmacyShop implements OnInit, OnDestroy {
  readonly catalog = input.required<StorefrontCatalog>();
  readonly store = computed(() => this.catalog().store);
  readonly api = inject(StorefrontService);
  readonly query = signal('');
  readonly category = signal('');
  readonly selected = signal<StorefrontProduct | null>(null);
  readonly saved = signal<number[]>([]);
  readonly onlySaved = signal(false);
  readonly available = signal(false);
  readonly sort = signal("featured");
  readonly adIndex = signal(0);
  readonly paused = signal(false);
  private adTimer?: ReturnType<typeof setInterval>;
  readonly ads = [
    {
      eyebrow: 'Your neighborhood pharmacy',
      title: 'Everyday care, made easier.',
      copy: 'Explore the catalog, check availability, and send an order request in a few taps.',
      action: 'Explore medicines',
      icon: '✚',
    },
    {
      eyebrow: 'Pharmacist support',
      title: 'Prescription items get a careful review.',
      copy: 'Add eligible items to your cart and attach a prescription for the pharmacy team.',
      action: 'Start an order',
      icon: 'Rx',
    },
    {
      eyebrow: 'Pickup or delivery',
      title: 'Choose what works for you.',
      copy: 'Available fulfillment options and charges are shown before you submit your request.',
      action: 'View cart',
      icon: '↗',
    },
  ];
  readonly activeAd = computed(() => this.ads[this.adIndex()]);
  readonly categories = computed(() => [
    ...new Set(
      this.catalog()
        .products.map((p) => p.category_name)
        .filter(Boolean),
    ),
  ]);
  private index=new MedicineIndex<StorefrontProduct>()
  readonly found=computed(()=>this.index.search(this.catalog().products,this.query(),p=>[p.composition,p.description,p.category_name]))
  readonly results=computed(()=>{
    const rows=this.found().rows.filter(p=>
      (!this.category()||this.category()===p.category_name)&&
      (!this.onlySaved()||this.saved().includes(p.product_id))&&
      (!this.available()||p.available_quantity>0))
    return this.sort()==="name"?[...rows].sort((a,b)=>a.product_name.localeCompare(b.product_name)):
      this.sort()==="price"?[...rows].sort((a,b)=>a.selling_price-b.selling_price):rows
  })
  ngOnInit() {
    this.adTimer = setInterval(() => {
      if (!this.paused()) this.nextAd();
    }, 5200);
  }
  ngOnDestroy() {
    if (this.adTimer) clearInterval(this.adTimer);
  }
  nextAd() {
    this.adIndex.update((index) => (index + 1) % this.ads.length);
  }
  previousAd() {
    this.adIndex.update((index) => (index + this.ads.length - 1) % this.ads.length);
  }
  showAd(index: number) {
    this.adIndex.set(index);
  }
  runAdAction(checkout: Checkout) {
    if (this.adIndex() === 0) {
      document.getElementById('medicine-catalog')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      checkout.open('cart');
    }
  }
  toggle(id: number) {
    this.saved.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
  reset(saved = false) {
    this.onlySaved.set(saved);
    this.category.set('');
    this.query.set('');
    this.available.set(false);
  }
}
