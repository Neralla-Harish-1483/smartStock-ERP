import { Routes } from '@angular/router';
import { Login } from '../components/login/login';
import { Home } from '../components/home/home';
import { Layout } from '../components/layout/layout';
import { Onboarding } from '../components/onboarding/onboarding';
import { Products } from '../components/products/products';
import { Categories } from '../components/categories/categories';
import { Users } from '../components/users/users';
import { Roles } from '../components/roles/roles';
import { Stores } from '../components/stores/stores';
import { Warehouses } from '../components/warehouses/warehouses';
import { Purchasein } from '../components/purchasein/purchasein';
import { Purchaseout } from '../components/purchaseout/purchaseout';
import { Landingpage } from '../components/landingpage/landingpage';
import { Approvals } from '../components/approvals/approvals';
import { Manufacturer } from '../components/manufacturer/manufacturer';
import { Departments } from '../components/departments/departments';
import { Designations } from '../components/designations/designations';
import { Master } from '../components/master/master';
import { ShopRoute } from '../components/pharmacy/shop-route';
import { StoreOwnerDashboard } from '../components/store-owner-dashboard/store-owner-dashboard';
import { StorePos } from '../components/store-pos/store-pos';
import { StoreOwnerManagement } from '../components/store-owner-management/store-owner-management';

export const routes: Routes = [
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    { path: 'login', component: Login },
    { path: 'shop/:storeCode', component: ShopRoute },
    {
        path:'',
        component: Layout,
        children: [
            {path: 'home', component: Home },
            {path: 'onboarding',component:Onboarding},
            {path: 'products',component: Products},
            {path: 'categories',component:Categories},
            {path: 'users',component:Users},
            {path: 'roles',component:Roles},
            {path: 'stores',component:Stores},
            {path: 'warehouse',component:Warehouses},
            {path: 'purchasein',component: Purchasein},
            {path: 'purchaseout',component: Purchaseout},
            {path: 'landingpage',component:Landingpage},
            {path: 'approvals', component: Approvals},
            {path: 'manufacturer', component:Manufacturer},
            {path: 'departments', component: Departments},
            {path: 'designations', component: Designations},
            {path: 'master', component: Master},
            ...['insights','deliveries'].map(page => ({
                path: 'store-' + page, data: { page },
                loadComponent: () => import('../components/pharmacy/operations').then(m=>m.Operations),
            })),
            ...['expenses','accounts','profit','wholesale'].map(page => ({
                path: 'store-' + page, data: { page },
                loadComponent: () => import('../components/pharmacy/finance').then(({ Finance }) => Finance),
            })),
            ...['team','attendance','leave','payroll','activity'].map(page=>({
                path: 'store-' + page, data: { page },
                loadComponent: () => import('../components/pharmacy/workforce').then(({ Workforce }) => Workforce),
            })),
            ...['billing','prescriptions','requests','counter','patients'].map(page=>({
                path:'store-'+page,data:{page},loadComponent:()=>import('../components/pharmacy/billing').then(m=>m.Billing)
            })),
            {path: 'store-racks',loadComponent: () => import('../components/pharmacy/racks').then(m=>m.Racks)},
            {path: 'store-pharmacy-categories', data: { page: 'categories' },
                loadComponent: () => import('../components/pharmacy/workspace').then(m => m.PharmacyWorkspace)},
            ...['medicines','batches','movements','suppliers','purchases','invoices'].map(page => ({
                path: 'store-' + page, data: { page },
                loadComponent: () => import('../components/pharmacy/workspace').then(m => m.PharmacyWorkspace),
            })),
            {path: 'store-dashboard', component: StoreOwnerDashboard},
            {path: 'pos', component: StorePos},
            {path: 'store-products', component: StoreOwnerManagement, data: {storePage: 'products'}},
            {path: 'store-categories', component: StoreOwnerManagement, data: {storePage: 'categories'}},
            {path: 'store-inventory', component: StoreOwnerManagement, data: {storePage: 'inventory'}},
            {path: 'store-orders', component: StoreOwnerManagement, data: {storePage: 'orders'}},
            {path: 'store-customers', component: StoreOwnerManagement, data: {storePage: 'customers'}},
            {path: 'store-reports', component: StoreOwnerManagement, data: {storePage: 'reports'}},
            {path: 'store-qr', component: StoreOwnerManagement, data: {storePage: 'qr'}},
            {path: 'store-settings', component: StoreOwnerManagement, data: {storePage: 'settings'}},
        ]
    }
];

