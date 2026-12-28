import {
  type AfterViewInit,
  Component,
  ElementRef,
  type OnDestroy,
  ViewChild,
} from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { ActiveVariable, phoenixURLOptions } from 'phoenix-event-display';
import QRCode from 'qrcode';
import { EventDisplayService } from '../../../../services/event-display.service';
import { NotificationService } from '../../../../services/notification.service';

@Component({
  standalone: false,
  selector: 'app-share-link-dialog',
  templateUrl: './share-link-dialog.component.html',
  styleUrls: ['./share-link-dialog.component.scss'],
})
export class ShareLinkDialogComponent implements AfterViewInit, OnDestroy {
  baseLink: string;
  shareLink: ActiveVariable<string>;
  embedLink: string;
  /** Whether the QR code shows the current share link. */
  qrCodeAvailable: boolean = true;
  urlOptions = Object.assign({}, phoenixURLOptions);
  @ViewChild('qrcodeCanvas') qrcodeCanvas: ElementRef<HTMLCanvasElement>;
  private unsubscribe: () => void;
  private copyTimeouts = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  private readonly page = new URL(window.location.href);
  private readonly route = this.page.hash.startsWith('#/')
    ? new URL(this.page.hash.slice(1), this.page)
    : this.page;

  constructor(
    private dialogRef: MatDialogRef<ShareLinkDialogComponent>,
    private eventDisplay: EventDisplayService,
    private notificationService: NotificationService,
  ) {
    if (this.route === this.page) {
      const fragment = new URLSearchParams(this.page.hash.slice(1));
      if (fragment.has('replay')) {
        fragment.delete('replay');
        this.page.hash = fragment.toString();
      }
    }
    this.clearOption('replay');
    this.clearOption('embed');
    for (const key of Object.keys(this.urlOptions)) {
      const value =
        this.page.searchParams.get(key) ?? this.route.searchParams.get(key);
      if (value !== null) {
        this.urlOptions[key] =
          typeof this.urlOptions[key] === 'boolean' ? value === 'true' : value;
      }
    }
    this.baseLink = this.displayHref();
    this.shareLink = new ActiveVariable(this.baseLink);
    this.embedLink = this.getEmbedLink();
  }

  ngAfterViewInit() {
    this.updateQRCode(this.shareLink.value);
    this.unsubscribe = this.shareLink.onUpdate(this.updateQRCode.bind(this));
  }

  ngOnDestroy() {
    this.unsubscribe?.();
    for (const timeoutId of this.copyTimeouts.values()) {
      clearTimeout(timeoutId);
    }
    this.copyTimeouts.clear();
  }

  onClose() {
    this.dialogRef.close();
  }

  private clearOption(key: string) {
    for (const url of [this.page, this.route]) {
      if (url.searchParams.has(key)) url.searchParams.delete(key);
    }
  }

  private displayHref(): string {
    if (this.route !== this.page) {
      this.page.hash =
        this.route.pathname + this.route.search + this.route.hash;
    }
    return this.page.href;
  }

  getEmbedLink(urlParametersString: string = '') {
    const url = new URL(this.shareLink.value);
    new URLSearchParams(urlParametersString).forEach((value, key) => {
      url.searchParams.set(key, value);
    });
    url.searchParams.set('embed', 'true');
    const iframe = document.createElement('iframe');
    iframe.src = url.href;
    return iframe.outerHTML;
  }

  setOptionValue(option: string, value: string | boolean) {
    this.urlOptions[option] = value;
    this.onOptionsChange([option]);
  }

  onOptionsChange(keys = Object.keys(this.urlOptions)) {
    for (const key of keys) {
      const value = this.urlOptions[key];
      if (value) {
        // The URL reader gives an outer query option precedence over a hash-route option.
        const params = this.page.searchParams.has(key)
          ? this.page.searchParams
          : this.route.searchParams;
        params.set(key, String(value));
      } else {
        this.clearOption(key);
      }
    }
    this.shareLink.update(this.displayHref());
    this.embedLink = this.getEmbedLink();
  }

  async toggleViewState(include: boolean) {
    if (include) {
      const stateManager = this.eventDisplay.getStateManager();
      if (stateManager) {
        const state = stateManager.getStateAsJSON();
        const jsonStr = JSON.stringify(state);
        // Compress using built-in deflate to keep URL manageable
        const stream = new Blob([jsonStr])
          .stream()
          .pipeThrough(new CompressionStream('deflate'));
        const compressed = await new Response(stream).arrayBuffer();
        const bytes = new Uint8Array(compressed);
        const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join(
          '',
        );
        this.urlOptions['state'] = btoa(binary);
      }
    } else {
      this.urlOptions['state'] = '';
    }
    this.onOptionsChange(['state']);
  }

  copyText(text: string, element: HTMLElement) {
    const inputElement = document.createElement('input');
    document.body.appendChild(inputElement);
    inputElement.value = text;
    inputElement.select();
    document.execCommand('copy');
    document.body.removeChild(inputElement);
    element.focus();

    // Set text on copying
    const existingTimeout = this.copyTimeouts.get(element);
    if (existingTimeout !== undefined) {
      clearTimeout(existingTimeout);
    }
    element.innerText = 'COPIED';
    this.notificationService.success('Link copied to clipboard');
    const timeoutId = setTimeout(() => {
      this.copyTimeouts.delete(element);
      element.innerText = 'COPY';
    }, 2000);
    this.copyTimeouts.set(element, timeoutId);
  }

  async updateQRCode(link: string) {
    try {
      await QRCode.toCanvas(this.qrcodeCanvas.nativeElement, link);
      this.qrCodeAvailable = true;
    } catch {
      // The link does not fit in a QR code, e.g. with the view state included.
      // The canvas still shows the previous link, so it has to be hidden.
      this.qrCodeAvailable = false;
    }
  }
}
