import { RxIcon, IconName } from './icon';
import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-pharmacy-nav',
  imports: [RxIcon, RouterLink, RouterLinkActive],
  template: ` <nav aria-label="Pharmacy">
    <header>
      <b><rx-icon name="cross" /></b> BizVerse
      <button (click)="open = !open" [attr.aria-expanded]="open">Menu</button>
    </header>
    <div [class.open]="open">
      @for (group of groups; track group.title) {
        <details [open]="!!group.links.length">
          <summary>
            <rx-icon [name]="icons[group.title]" />{{ group.title }}<rx-icon name="arrow" />
          </summary>
          @for (link of group.links; track link[1]) {
            <a [routerLink]="link[1]" routerLinkActive="current" (click)="open = false">{{
              link[0]
            }}</a>
          }
        </details>
      }
      @if (admin()) {
        <a routerLink="/landingpage">Return to BizVerse</a>
      }
      <button (click)="signOut.emit()"><rx-icon name="exit" /> Sign out</button>
    </div>
  </nav>`,
  styles: [
    `
      :host {
        display: block;
        background: linear-gradient(170deg, #122952, #101d39 70%);
        color: #fff;
        width: 242px;
        flex: none;
      }
      nav {
        position: sticky;
        top: 0;
        padding: 22px 16px;
        max-height: 100dvh;
        overflow: auto;
        box-sizing: border-box;
        font: 14px system-ui;
        scrollbar-width: thin;
        scrollbar-color: #415880 transparent;
      }
      header {
        font-size: 20px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 20px;
      }
      b {
        display: grid;
        place-items: center;
        color: white;
        background: #3674f7;
        padding: 8px;
        border-radius: 10px;
      }
      details {
        border-top: 1px solid #ffffff24;
        padding: 8px 0;
      }
      summary,
      button,
      a,
      small {
        display: block;
        padding: 9px;
        border-radius: 8px;
        color: #bfcee8;
      }
      summary {
        display: flex;
        align-items: center;
        gap: 9px;
        font-size: 13px;
        padding: 10px 4px;
      }
      summary::-webkit-details-marker {
        display: none;
      }
      summary rx-icon,
      button rx-icon {
        font-size: 17px;
        color: #8cbaff;
        vertical-align: middle;
      }
      summary rx-icon:last-child {
        margin-left: auto;
        font-size: 13px;
      }
      details[open] summary rx-icon:last-child {
        transform: rotate(90deg);
      }
      summary {
        cursor: pointer;
        font-weight: 600;
        color: white;
      }
      a {
        padding: 8px 8px 8px 30px;
        font-size: 13px;
        text-decoration: none;
      }
      a:hover,
      button:hover {
        background: #233f71;
      }
      a.current {
        background: #2c61d9;
        color: #ffffff;
      }
      button {
        background: none;
        border: 1px solid #ffffff45;
        cursor: pointer;
        font: inherit;
        margin-top: 12px;
      }
      header button {
        display: none;
        margin: 0 0 0 auto;
        font-size: 14px;
      }
      @media (max-width: 850px) {
        :host {
          width: 100%;
        }
        nav {
          padding: 12px 18px;
        }
        header {
          margin: 0;
        }
        header button {
          display: block;
        }
        div:not(.open) {
          display: none;
        }
      }
    `,
  ],
})
export class PharmacyNav {
  readonly icons: Record<string, IconName> = {
    Overview: 'grid',
    'Medicine management': 'pill',
    'Sales and operations': 'pos',
    Procurement: 'cart',
    Workforce: 'team',
    Finance: 'wallet',
    Administration: 'gear',
  };
  readonly admin = input(false);
  open = false;
  signOut = output<void>();
  readonly permissions = input<string[]>();
  get groups() {
    const grants = this.permissions();
    if (!grants) return this.allGroups;
    const allowed: Record<string, string[]> = {
      '/store-insights': ['insights'],
      '/store-deliveries': ['dispatch', 'deliver'],
      '/store-expenses': ['finance'],
      '/store-accounts': ['finance'],
      '/store-profit': ['finance'],
      '/store-wholesale': ['finance'],
      '/store-activity': ['leave', 'schedule'],
      '/store-medicines': ['inventory'],
      '/store-batches': ['inventory'],
      '/store-movements': ['inventory'],
      '/store-racks': ['lookup', 'inventory'],
      '/store-suppliers': ['inventory'],
      '/store-purchases': ['inventory'],
      '/store-invoices': ['inventory'],
      '/store-billing': ['sales'],
      '/store-counter': ['sales'],
      '/store-requests': ['sales'],
      '/store-prescriptions': ['review'],
      '/store-patients': ['sales'],
    };
    return this.allGroups
      .map((group) => ({
        ...group,
        links: group.links.filter(
          ([, path]) =>
            ['/store-team', '/store-attendance', '/store-leave', '/store-payroll'].includes(path) ||
            allowed[path]?.some((p) => grants.includes(p)),
        ),
      }))
      .filter((g) => g.links.length);
  }
  readonly allGroups = [
    {
      title: 'Overview',
      links: [
        ['Dashboard', '/store-dashboard'],
        ['Business insights', '/store-insights'],
      ],
    },
    {
      title: 'Medicine management',
      links: [
        ['Rack map and QR', '/store-racks'],
        ['Medicine master', '/store-medicines'],
        ['Medicine categories', '/store-pharmacy-categories'],
        ['Batches and expiry', '/store-batches'],
        ['Stock history', '/store-movements'],
      ],
    },
    {
      title: 'Sales and operations',
      links: [
        ['POS billing', '/store-billing'],
        ['Orders and invoices', '/store-requests'],
        ['Prescriptions', '/store-prescriptions'],
        ['Delivery desk', '/store-deliveries'],
        ['Cash counter', '/store-counter'],
      ],
    },
    {
      title: 'Procurement',
      links: [
        ['Suppliers', '/store-suppliers'],
        ['Purchases', '/store-purchases'],
        ['Invoices', '/store-invoices'],
      ],
    },
    {
      title: 'Workforce',
      links: [
        ['Employees', '/store-team'],
        ['Shifts and attendance', '/store-attendance'],
        ['Leave', '/store-leave'],
        ['Payroll and payslips', '/store-payroll'],
        ['Activity', '/store-activity'],
      ],
    },
    {
      title: 'Finance',
      links: [
        ['Expenses', '/store-expenses'],
        ['Supplier accounts', '/store-accounts'],
        ['Profit and loss', '/store-profit'],
        ['Wholesale', '/store-wholesale'],
      ],
    },
    {
      title: 'Administration',
      links: [
        ['Customers', '/store-patients'],
        ['Store QR', '/store-qr'],
        ['Settings', '/store-settings'],
      ],
    },
  ];
}
