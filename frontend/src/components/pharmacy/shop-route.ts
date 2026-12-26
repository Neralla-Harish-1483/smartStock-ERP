import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { catchError, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { StorefrontService } from '../../services/storefront/storefront.service';
import { Storefront } from '../storefront/storefront';
import { PharmacyShop } from './shop';

@Component({
  imports: [AsyncPipe, Storefront, PharmacyShop],
  template: ` @if (catalog$ | async; as catalog) {
      @if (catalog === 'error') {
        <p role="alert">This shop is unavailable. Check the store link or try again later.</p>
      } @else {
        @for (shop of [catalog]; track shop.store.store_code) {
          @if (shop.store.business_type_code === 'PHARMACY') {
            <app-pharmacy-shop [catalog]="shop" />
          } @else {
            <app-storefront [initialCatalog]="shop" />
          }
        }
      }
    } @else {
      <div class="skeleton" role="status">Loading store…</div>
    }`,
  styles: [
    '.skeleton,p{margin:6vw;padding:4vw;border-radius:20px;background:#ecf2ff;color:#1d45aa}',
  ],
})
export class ShopRoute {
  private service = inject(StorefrontService);
  readonly catalog$ = inject(ActivatedRoute).paramMap.pipe(
    map((params) => params.get('storeCode') ?? ''),
    distinctUntilChanged(),
    switchMap((code) =>
      this.service.getPublicCatalog(code).pipe(
        startWith(null),
        catchError(() => of('error' as const)),
      ),
    ),
  );
}
