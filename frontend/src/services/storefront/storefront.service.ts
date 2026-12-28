import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, signal, computed } from '@angular/core';
import { ApiService } from '../api.service';

export interface StorefrontProduct {
  medicine_id?:number;
  generic_name?: string;
  manufacturer?: string;
  composition?: string;
  dosage_form?: string;
  strength?: string;
  prescription?: boolean;
  product_id: number;
  product_name: string;
  barcode?: string | null;
  description: string | null;
  category_id: number | null;
  category_name: string;
  unit: string | null;
  purchase_price?: number;
  selling_price: number;
  mrp: number;
  discount_percentage: number;
  gst_percentage: number;
  tax_inclusive: boolean;
  available_online?: boolean;
  available_quantity: number;
  featured: boolean;
  created_at?: string | null;
  units_sold?: number;
  image_url: string | null;
}

export interface StorefrontCatalog {
  store: {
    business_type_code?: string | null;
    pharmacy_orders?:boolean;
    store_name: string;
    store_code: string;
    description: string | null;
    city: string | null;
    address: string;
    operating_hours: string | null;
    pickup_available: boolean;
    delivery_available: boolean;
    delivery_tracking_enabled?: boolean;
    delivery_charge: number;
    free_delivery_above: number;
    accept_online_orders: boolean;
    minimum_order: number;
  };
  categories: Array<{
    store_category_id?: number | null;
    name: string;
    description?: string | null;
    product_count: number;
    is_system_category?: boolean;
  }>;
  products: StorefrontProduct[];
}

export interface StoreCustomerSession {
  access_token: string;
  token_type: string;
  customer: {
    customer_id: number;
    display_name: string;
    mobile: string;
  };
}
export interface StoreSummary {
  staff_permissions?: string[];
  business_type_code?: string | null;
  store_id: number;
  store_code: string;
  store_name: string;
  pickup_available: boolean;
}

export interface StoreInventoryProduct {
  medicine_generic?: string | null;
  product_id: number;
  product_name: string;
  barcode: string | null;
  category_name: string;
  unit: string | null;
  purchase_price: number;
  stock_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  reorder_level: number;
  stock_value: number;
  status: 'IN STOCK' | 'LOW STOCK' | 'OUT OF STOCK';
}

export interface StoreOrderSummary {
  order_id: number;
  order_number: string;
  order_source: string;
  customer_name: string;
  customer_mobile: string | null;
  status: string;
  payment_method: string;
  payment_status: string;
  item_count: number;
  total_amount: number;
  created_date: string;
  fulfillment_type?: string;
  scheduled_for?: string | null;
  delivery_address?: string | null;
  delivery_provider?: string | null;
  delivery_state?: string | null;
  delivery_request_id?: string | null;
  delivery_pickup_code?: string | null;
  delivery_fee?: number;
}

export interface CustomerStoreOrder {
  order_id: number;
  order_number: string;
  customer_name: string;
  status: string;
  fulfillment_type: string;
  scheduled_for?: string | null;
  delivery_address?: string | null;
  delivery_provider?: string | null;
  delivery_state?: string | null;
  delivery_request_id?: string | null;
  delivery_fee: number;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  created_date: string;
  items: Array<{
    product_id?: number;
    product_name: string;
    quantity: number;
    unit_price: number;
    gst_percentage: number;
    line_total: number;
  }>;
}

export interface CustomerDeliveryTracking {
  available: boolean;
  state?: string;
  latitude?: number | null;
  longitude?: number | null;
  last_updated_at?: string | null;
  estimated_arrival_minutes?: number | null;
  delivery_code?: string;
}

export interface StoreDeliveryStatus extends CustomerDeliveryTracking {
  pickup_code?: string;
}

export interface DeliveryQuote {
  customer_delivery_fee: number;
  estimated_distance_km?: number;
  estimated_duration_minutes?: number;
  currency?: string;
}

export interface CatalogImportResult {
  imported: number;
  total_rows: number;
  errors: Array<{ row: number; detail: string }>;
}

export interface StoreCustomerSummary {
  customer_name: string;
  customer_mobile: string;
  customer_email: string | null;
  order_count: number;
  sales_total: number;
  last_order_date: string;
}

export interface StoreReport {
  period_days: number;
  sales_total: number;
  order_count: number;
  items_sold: number;
  average_order_value: number;
  tax_total: number;
  daily_sales: Array<{ date: string; amount: number }>;
  category_sales: Array<{ category_name: string; sales_total: number }>;
  product_sales: Array<{ product_name: string; quantity_sold: number; sales_total: number }>;
  payment_sales: Array<{ payment_method: string; order_count: number; sales_total: number }>;
  stock_report: StoreInventoryProduct[];
}

export interface StoreSettings {
  store_code: string;
  store_name: string;
  display_name: string | null;
  description: string | null;
  address_line1: string | null;
  area: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  contact_number: string | null;
  operating_hours: string | null;
  gst_enabled: boolean;
  pickup_available: boolean;
  accept_online_orders: boolean;
  visible_to_customers: boolean;
  minimum_order: number;
}

@Injectable({ providedIn: 'root' })
export class StorefrontService {
  readonly activeStore = signal<StoreSummary | undefined>(undefined);
  readonly pharmacy = computed(() => this.activeStore()?.business_type_code === 'PHARMACY');

  selectBranch(stores: StoreSummary[], code = this.activeStore()?.store_code): string {
    const selected = stores.find(store => store.store_code === code) ?? stores[0];
    this.activeStore.set(selected);
    return selected?.store_code ?? '';
  }

  constructor(
    private readonly http: HttpClient,
    private readonly api: ApiService,
  ) {}

  getPublicCatalog(storeCode: string) {
    return this.api.get<StorefrontCatalog>(
      `/public/stores/${encodeURIComponent(storeCode)}/catalog`,
    );
  }

  imageUrl(path: string | null): string | null {
    if (!path) return null;
    return path.startsWith('http') ? path : `${this.api.api}${path}`;
  }

  registerStoreCustomer(payload: { display_name: string; mobile: string; password: string }) {
    return this.api.post<StoreCustomerSession>('/public/customer/register', payload);
  }

  loginStoreCustomer(payload: { mobile: string; password: string }) {
    return this.api.post<StoreCustomerSession>('/public/customer/login', payload);
  }

  getStoreCustomerOrders(storeCode: string, accessToken: string) {
    return this.http.get<{ data: CustomerStoreOrder[] }>(
      `${this.api.api}/public/stores/${encodeURIComponent(storeCode)}/account/orders`,
      { headers: new HttpHeaders({ Authorization: `Bearer ${accessToken}` }) },
    );
  }
  getCustomerDeliveryTracking(storeCode: string, orderNumber: string, accessToken: string) {
    return this.http.get<CustomerDeliveryTracking>(
      `${this.api.api}/public/stores/${encodeURIComponent(storeCode)}/account/orders/${encodeURIComponent(orderNumber)}/delivery`,
      { headers: new HttpHeaders({ Authorization: `Bearer ${accessToken}` }) },
    );
  }
  getGuestDeliveryTracking(storeCode: string, orderNumber: string, token: string) {
    return this.http.get<CustomerDeliveryTracking>(
      `${this.api.api}/public/stores/${encodeURIComponent(storeCode)}/orders/${encodeURIComponent(orderNumber)}/delivery-tracking`,
      { params: { token } },
    );
  }
  getDeliveryQuote(storeCode: string, latitude: number, longitude: number, subtotal: number) {
    return this.http.get<DeliveryQuote>(
      `${this.api.api}/public/stores/${encodeURIComponent(storeCode)}/delivery/quote`,
      { params: { latitude, longitude, subtotal } },
    );
  }
  placeCustomerOrder(
    storeCode: string,
    payload: {
      customer_name: string;
      customer_mobile: string;
      customer_email?: string;
      fulfillment_type: 'PICKUP' | 'DELIVERY';
      scheduled_for?: string;
      delivery_address?: string;
      delivery_latitude?: number;
      delivery_longitude?: number;
      items: Array<{ product_id: number; quantity: number }>;
    },
    accessToken?: string,
    idempotencyKey?: string,
  ) {
    let headers = new HttpHeaders();
    if (accessToken) headers = headers.set('Authorization', `Bearer ${accessToken}`);
    if (idempotencyKey) headers = headers.set('Idempotency-Key', idempotencyKey);
    const url = `${this.api.api}/public/stores/${encodeURIComponent(storeCode)}/orders`;
    return accessToken
      ? this.http.post<{
      order_number: string;
      total_amount: number;
      status: string;
      delivery?: { enabled: boolean; state?: string; delivery_code?: string; delivery_tracking_token?: string; estimated_duration_minutes?: number };
      }>(url, payload, { headers })
      : this.http.post<{
          order_number: string;
          total_amount: number;
          status: string;
          delivery?: { enabled: boolean; state?: string; delivery_code?: string; delivery_tracking_token?: string; estimated_duration_minutes?: number };
        }>(url, payload, idempotencyKey ? { headers } : undefined);
  }

  synchronizeDelivery(storeCode: string, orderId: number) {
    return this.http.post<CustomerDeliveryTracking>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/orders/${orderId}/delivery/sync`,
      {},
      { headers: this.authHeaders() },
    );
  }

  getStoreDeliveryStatus(storeCode: string, orderId: number) {
    return this.http.get<StoreDeliveryStatus>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/orders/${orderId}/delivery`,
      { headers: this.authHeaders() },
    );
  }

  retryDeliveryCancellation(storeCode: string, orderId: number) {
    return this.http.post<CustomerDeliveryTracking>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/orders/${orderId}/delivery/cancel`,
      {},
      { headers: this.authHeaders() },
    );
  }

  getMyStores() {
    return this.http.get<{ data: StoreSummary[] }>(
      `${this.api.api}/stores/mine`,
      { headers: this.authHeaders() },
    );
  }

  getOwnerCatalog(storeCode: string) {
    return this.http.get<StorefrontCatalog>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/catalog`,
      { headers: this.authHeaders() },
    );
  }

  createStoreProduct(storeCode: string, payload: CreateStoreProductPayload, image: File | null = null) {
    const body = new FormData();
    body.append('product_data', JSON.stringify(payload));
    if (image) body.append('image', image, image.name);
    return this.http.post<StorefrontProduct>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/products`,
      body,
      { headers: this.authHeaders() },
    );
  }

  importStoreProducts(storeCode: string, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ data: CatalogImportResult }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/products/import`,
      body,
      { headers: this.authHeaders() },
    );
  }

  getStoreProductImportTemplate(storeCode: string) {
    return this.http.get(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/products/import-template`,
      { headers: this.authHeaders(), responseType: 'blob' },
    );
  }

  updateStoreProduct(
    storeCode: string,
    productId: number,
    payload: Partial<StoreProductPayload>,
    image: File | null = null,
  ) {
    const body = new FormData();
    body.append('product_data', JSON.stringify(payload));
    if (image) body.append('image', image, image.name);
    return this.http.put<StorefrontProduct>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/products/${productId}`,
      body,
      { headers: this.authHeaders() },
    );
  }

  deleteStoreProduct(storeCode: string, productId: number) {
    return this.http.delete<{ product_id: number; deleted: boolean }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/products/${productId}`,
      { headers: this.authHeaders() },
    );
  }

  createStoreCategory(
    storeCode: string,
    payload: { category_name: string; description?: string | null },
  ) {
    return this.http.post<StorefrontCatalog['categories'][number]>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/categories`,
      payload,
      { headers: this.authHeaders() },
    );
  }

  importStoreCategories(storeCode: string, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ data: CatalogImportResult }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/categories/import`,
      body,
      { headers: this.authHeaders() },
    );
  }

  getStoreCategoryImportTemplate(storeCode: string) {
    return this.http.get(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/categories/import-template`,
      { headers: this.authHeaders(), responseType: 'blob' },
    );
  }

  updateStoreCategory(
    storeCode: string,
    categoryId: number,
    payload: { category_name?: string; description?: string | null },
  ) {
    return this.http.put<StorefrontCatalog['categories'][number]>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/categories/${categoryId}`,
      payload,
      { headers: this.authHeaders() },
    );
  }

  deleteStoreCategory(storeCode: string, categoryId: number) {
    return this.http.delete<{ store_category_id: number; deleted: boolean }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/categories/${categoryId}`,
      { headers: this.authHeaders() },
    );
  }

  getDashboard(storeCode: string, days: number) {
    return this.http.get<OwnerDashboard>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/dashboard?days=${days}`,
      { headers: this.authHeaders() },
    );
  }

  getInventory(storeCode: string) {
    return this.http.get<{
      total_products: number;
      low_stock_count: number;
      out_of_stock_count: number;
      stock_value: number;
      products: StoreInventoryProduct[];
    }>(`${this.api.api}/stores/${encodeURIComponent(storeCode)}/inventory`, {
      headers: this.authHeaders(),
    });
  }

  updateInventory(
    storeCode: string,
    productId: number,
    payload: { stock_quantity: number; reorder_level: number },
  ) {
    return this.http.put(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/inventory/${productId}`,
      payload,
      { headers: this.authHeaders() },
    );
  }

  getOrders(storeCode: string, status = '') {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return this.http.get<{ data: StoreOrderSummary[] }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/orders${query}`,
      { headers: this.authHeaders() },
    );
  }

  getOwnerOrderDetails(storeCode: string, orderId: number) {
    return this.http.get<{ data: CustomerStoreOrder }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/orders/${orderId}`,
      { headers: this.authHeaders() },
    );
  }

  getCustomers(storeCode: string) {
    return this.http.get<{ data: StoreCustomerSummary[] }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/customers`,
      { headers: this.authHeaders() },
    );
  }

  getOwnerCustomerOrders(storeCode: string, customerMobile: string) {
    return this.http.get<{ data: CustomerStoreOrder[] }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/customers/${encodeURIComponent(customerMobile)}/orders`,
      { headers: this.authHeaders() },
    );
  }

  getReports(storeCode: string, days: number) {
    return this.http.get<StoreReport>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/reports?days=${days}`,
      { headers: this.authHeaders() },
    );
  }

  getSettings(storeCode: string) {
    return this.http.get<StoreSettings>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/settings`,
      { headers: this.authHeaders() },
    );
  }

  updateSettings(storeCode: string, settings: Partial<StoreSettings>) {
    return this.http.put<StoreSettings>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/settings`,
      settings,
      { headers: this.authHeaders() },
    );
  }

  createPosBill(
    storeCode: string,
    payload: {
      customer_name?: string;
      customer_mobile?: string;
      discount_amount: number;
      payment_method: 'CASH' | 'UPI';
      items: Array<{ product_id: number; quantity: number }>;
    },
  ) {
    return this.http.post<{
      order_number: string;
      total_amount: number;
      status: string;
    }>(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/pos-orders`,
      payload,
      { headers: this.authHeaders() },
    );
  }

  updateOrderStatus(
    storeCode: string,
    orderId: number,
    status: 'COMPLETED' | 'CANCELLED',
    paymentMethod?: 'CASH' | 'UPI',
  ) {
    return this.http.patch(
      `${this.api.api}/stores/${encodeURIComponent(storeCode)}/orders/${orderId}`,
      { status, payment_method: paymentMethod },
      { headers: this.authHeaders() },
    );
  }

  locations<T>(code: string, product?: number) {
    const path = this.api.api + '/stores/' + encodeURIComponent(code) + '/pharmacy/locations';
    return this.http.get<T>(path, { headers: this.authHeaders(), params: product ? {product_id: product} : {} });
  }

  pharmacyData<T>(code: string) {
    return this.http.get<T>(this.api.api + '/stores/' + encodeURIComponent(code) + '/pharmacy', { headers: this.authHeaders() });
  }

  savePharmacy(code: string, path: string, body: unknown) {
    return this.http.post(this.api.api + '/stores/' + encodeURIComponent(code) + '/pharmacy/' + path, body, { headers: this.authHeaders() });
  }

  pharmacyImport<T>(code: string, kind: 'categories' | 'medicines', file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ data: T }>(
      this.api.api + '/stores/' + encodeURIComponent(code) + '/pharmacy/imports/' + kind,
      body,
      { headers: this.authHeaders() },
    );
  }

  pharmacyImportTemplate(code: string, kind: 'categories' | 'medicines') {
    return this.http.get(
      this.api.api + '/stores/' + encodeURIComponent(code) + '/pharmacy/imports/' + kind + '/template',
      { headers: this.authHeaders(), responseType: 'blob' },
    );
  }

  pharmacySales<T>(code:string,path='',body?:unknown){
    const url=this.api.api+'/stores/'+encodeURIComponent(code)+'/pharmacy/sales'+path;
    const options={headers:this.authHeaders()};
    return body===undefined ? this.http.get<T>(url,options):this.http.post<T>(url,body,options);
  }

  prescription(code:string,id:number){
    return this.http.get(this.api.api+'/stores/'+encodeURIComponent(code)+'/pharmacy/sales/'+id+'/image',
      {headers:this.authHeaders(),responseType:'blob'});
  }

  pharmacyRequests<T>(code:string,token:string,body?:FormData){
    const url=this.api.api+'/public/stores/'+encodeURIComponent(code)+'/pharmacy/requests';
    const options={headers:new HttpHeaders({Authorization:'Bearer '+token})};
    return body? this.http.post<T>(url,body,options):this.http.get<T>(url,options);
  }

  operations<T>(code:string,path:string,month:string){
    return this.http.get<T>(this.api.api+'/stores/'+encodeURIComponent(code)+'/pharmacy/operations/'+path,{headers:this.authHeaders(),params:{month}});
  }

  finance<T>(code:string,month:string){
    return this.http.get<T>(this.api.api+'/stores/'+encodeURIComponent(code)+'/pharmacy/finance',{headers:this.authHeaders(),params:{month}});
  }

  receipt(code:string,key:number){
    return this.http.get(this.api.api+'/stores/'+encodeURIComponent(code)+'/pharmacy/finance/receipt/'+key,{headers:this.authHeaders(),responseType:'blob'});
  }

  workforce<T>(code: string, month: string) {
    return this.http.get<T>(this.api.api+'/stores/'+encodeURIComponent(code)+'/pharmacy/workforce',
      {headers:this.authHeaders(),params:{month}});
  }

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }
}

export interface OwnerDashboard {
  pharmacy?: {
    salary_expense?:number;
    attendance:number;
    reviews:number;
    pending:number;
    medicines: number;
    expired: number;
    expiring: number;
    reorder: OwnerDashboard['low_stock'];
    today_sales: number;
    month_sales: number;
    products: number;
    stock_value: number;
    low_stock: number;
    out_of_stock: number;
  };
  store: { store_name: string; store_code: string };
  period_days: number;
  sales_total: number;
  order_count: number;
  pending_order_count: number;
  average_order_value: number;
  daily_sales: Array<{ date: string; amount: number }>;
  recent_orders: Array<{
    order_id: number;
    order_number: string;
    customer_name: string;
    item_count: number;
    total_amount: number;
    payment_method: string;
    status: string;
    created_date: string;
    fulfillment_type?: string;
    delivery_state?: string | null;
    delivery_request_id?: string | null;
  }>;
  low_stock: Array<{
    product_name: string;
    available_quantity: number;
    reorder_level: number;
  }>;
  top_products: Array<{
    product_name: string;
    quantity_sold: number;
    sales_total: number;
  }>;
}

export interface StoreProductPayload {
  product_name: string;
  category_id: number | null;
  barcode: string | null;
  description: string | null;
  unit: string | null;
  purchase_price: number | null;
  selling_price: number;
  mrp: number | null;
  gst_percentage: number;
  tax_inclusive: boolean;
  available_online: boolean;
  image_url: string | null;
}

export interface CreateStoreProductPayload extends StoreProductPayload {
  opening_stock?: number;
  reorder_level?: number;
}
