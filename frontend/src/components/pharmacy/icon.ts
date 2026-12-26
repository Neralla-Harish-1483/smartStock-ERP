import { Component, input } from '@angular/core';

const paths = {
  cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  chart: 'M3 3v18h18M8 16v-4m5 4V6m5 10V9',
  trend: 'M3 17l6-6 4 4 8-10m-7 0h7v7',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  pill: 'M4 12L12 4a5.66 5.66 0 018 8l-8 8a5.66 5.66 0 01-8-8zM8 8l8 8',
  rupee: 'M5 4h14M5 9h14M6 4h4a5 5 0 010 10H6l8 7',
  bag: 'M4 7h16l1 14H3zM8 9V6a4 4 0 018 0v3',
  rx: 'M6 3h12a2 2 0 012 2v15a1 1 0 01-1 1H5a1 1 0 01-1-1V5a2 2 0 012-2zM9 9h6m-3-3v6m-4 4h8',
  clock: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM12 7v5l3 2',
  warn: 'M10.3 4.5a2 2 0 013.4 0l8 14A1.7 1.7 0 0120 21H4a1.7 1.7 0 01-1.7-2.5zM12 10v4m0 3v.2',
  stop: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM6 6l12 12',
  team: 'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M12.5 7a4 4 0 11-8 0 4 4 0 018 0zM17 4a4 4 0 010 7m1 3q4 1 4 6',
  refresh: 'M20 10a8.5 8.5 0 10-1 7M20 4v6h-6',
  arrow: 'M9 6l6 6-6 6',
  external: 'M14 3h7v7M21 3L10 14M10 5H4v15h15v-6',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  pos: 'M4 3h16v12H4zM8 21h8m-4-6v6M8 7v4m4-4v4m4-4v4',
  mic: 'M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3zM5 10v2a7 7 0 0014 0v-2m-7 9v3m-4 0h8',
  cart: 'M2 4h3l3 12h11l3-9H6M10 20a1 1 0 11-2 0 1 1 0 012 0m9 0a1 1 0 11-2 0 1 1 0 012 0',
  wallet: 'M20 8H5a2 2 0 010-4h13v4M3 6v12a2 2 0 002 2h15V8m0 4h-5v4h5',
  gear: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M19 12a7 7 0 11-14 0 7 7 0 0114 0M15 12a3 3 0 11-6 0 3 3 0 016 0',
  exit: 'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',
  check: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM8 12l3 3 5-6',
};
export type IconName = keyof typeof paths;
@Component({
  selector: 'rx-icon',
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path [attr.d]="paths[name()]" />
  </svg>`,
  styles: [
    `
      :host {
        display: inline-flex;
        width: 1em;
        height: 1em;
        flex: none;
      }
      svg {
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class RxIcon {
  readonly paths = paths;
  readonly name = input.required<IconName>();
}
