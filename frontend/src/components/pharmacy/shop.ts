import { MedicineIndex } from './medicine-index';
import { Component, computed, inject, input, signal } from '@angular/core';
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
export class PharmacyShop {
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
