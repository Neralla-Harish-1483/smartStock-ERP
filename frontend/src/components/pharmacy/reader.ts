import { Component, input, signal, OnDestroy } from '@angular/core';
import type { Worker } from 'tesseract.js';

@Component({
  selector: 'app-local-reader',
  template: `<details>
    <summary>{{ source() ? 'Read prescription' : 'Read supplier invoice' }} · optional</summary>
    <p>
      English text only. Check every line against the original. Handwriting and numbers can be
      misread. Scans stay in this browser.
    </p>
    @if (!source()) {
      <input
        type="file"
        aria-label="Supplier invoice"
        accept="image/png,image/jpeg"
        [disabled]="busy()"
        (change)="choose($event)"
      />
      @if (preview()) {
        <img [src]="preview()" alt="Original supplier invoice" />
      }
    }
    <button type="button" [disabled]="busy() || !(source() || preview())" (click)="read()">
      {{ busy() ? 'Reading…' : 'Extract draft text' }}
    </button>
    @if (error()) {
      <p role="alert">{{ error() }}</p>
    }
    @if (text()) {
      <h4>Unverified text</h4>
      <pre>{{ text() }}</pre>
      <label
        ><input type="checkbox" [checked]="verified()" (change)="verified.set(!verified())" /> I
        verified this text against the original</label
      >
      @if (verified()) {
        <p>Checked locally. Enter verified details manually.</p>
      }
    }
  </details>`,
  styles: [
    `
      details {
        background: white;
        border: 1px solid #dae4f4;
        border-radius: 14px;
        padding: 15px;
        margin: 12px 0;
      }
      summary {
        cursor: pointer;
        color: #1d45aa;
        font-weight: 600;
      }
      pre {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        max-height: 300px;
        overflow: auto;
      }
      img {
        display: block;
        max-width: 100%;
        max-height: 360px;
      }
      button {
        padding: 9px;
        border-radius: 8px;
        background: #1d45aa;
        color: white;
        border: none;
      }
      input {
        max-width: 100%;
      }
    `,
  ],
})
export class LocalReader implements OnDestroy {
  source = input('');
  text = signal('');
  preview = signal('');
  verified = signal(false);
  busy = signal(false);
  error = signal('');
  private worker?: Worker;
  private closed = false;
  choose(event: Event) {
    URL.revokeObjectURL(this.preview());
    this.preview.set('');
    this.text.set('');
    this.error.set('');
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5242880) {
      this.error.set('Choose a JPEG or PNG up to 5 MB.');
      return;
    }
    this.preview.set(URL.createObjectURL(file));
  }
  async read() {
    this.busy.set(true);
    this.text.set('');
    this.verified.set(false);
    this.error.set('');
    try {
      const { default: { createWorker } } = await import('tesseract.js');
      const path = new URL('ocr/', document.baseURI).href;
      const worker = await createWorker('eng', 1, {
        workerPath: path + 'worker.min.js',
        corePath: path + 'tesseract-core-lstm.wasm.js',
        langPath: path,
        workerBlobURL: false,
        cacheMethod: 'none',
        errorHandler: () =>
          this.error.set('Recognition unavailable. Review the original manually.'),
      });
      if (this.closed) {
        await worker.terminate();
        return;
      }
      this.worker = worker;
      const { data } = await worker.recognize(this.source() || this.preview());
      this.text.set(data.text.trim());
      if (!this.text()) this.error.set('No readable text found.');
    } catch {
      this.error.set('Unable to read. Review the original manually.');
    } finally {
      this.busy.set(false);
      await this.worker?.terminate();
      this.worker = undefined;
    }
  }
  ngOnDestroy() {
    this.closed = true;
    URL.revokeObjectURL(this.preview());
    void this.worker?.terminate();
    this.worker = undefined;
  }
}
