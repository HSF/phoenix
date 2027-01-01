import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { URLOptionsManager } from 'phoenix-event-display';
import QRCode from 'qrcode';
import { PhoenixUIModule } from '../../../phoenix-ui.module';
import { EventDisplayService } from '../../../../services/event-display.service';
import { NotificationService } from '../../../../services/notification.service';

import { ShareLinkDialogComponent } from './share-link-dialog.component';

// jsdom does not draw the QR code on a canvas.
jest.mock('qrcode', () => ({ toCanvas: jest.fn() }));

describe('ShareLinkDialogComponent', () => {
  let component: ShareLinkDialogComponent;
  let fixture: ComponentFixture<ShareLinkDialogComponent>;
  const originalUrl = window.location.href;

  const mockDialogRef = {
    close: jest.fn(),
  };

  const mockEventDisplay = {
    getStateManager: jest.fn().mockReturnValue({
      getStateAsJSON: jest.fn().mockReturnValue({
        phoenixMenu: {},
        eventDisplay: { cameraPosition: [0, 0, 0] },
      }),
    }),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrowserAnimationsModule, PhoenixUIModule],
      providers: [
        {
          provide: MatDialogRef,
          useValue: mockDialogRef,
        },
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
      declarations: [ShareLinkDialogComponent],
    }).compileComponents();
  });

  function openDialog(path = originalUrl) {
    window.history.replaceState(null, '', path);
    fixture = TestBed.createComponent(ShareLinkDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function displayedLinks() {
    fixture.detectChanges();
    const [share, embed] =
      fixture.nativeElement.querySelectorAll('.share-box span');
    const html = new DOMParser().parseFromString(
      embed.textContent,
      'text/html',
    );
    return [
      new URL(share.textContent),
      new URL(html.querySelector('iframe').src),
    ];
  }

  function openLink(url: URL) {
    window.history.replaceState(null, '', url.href);
    return new URLOptionsManager(
      TestBed.inject(EventDisplayService),
      {},
    ).getURLOptions();
  }

  afterEach(() => {
    component.onClose();
    fixture.destroy();
    window.history.replaceState(null, '', originalUrl);
  });

  it('should create', () => {
    openDialog();
    expect(component).toBeTruthy();
    expect(component.baseLink).toBeTruthy();
    expect(component.shareLink).toBeTruthy();
    expect(component.embedLink).toBeTruthy();
  });

  it('should set options value and update share link', () => {
    openDialog();
    jest.spyOn(component, 'onOptionsChange');

    component.setOptionValue('test_option', 'test_option_value');

    expect(component.onOptionsChange).toHaveBeenCalled();
    expect(component.shareLink.value).toContain(
      'test_option=test_option_value',
    );
    // Else case
    component.setOptionValue('type', undefined);
  });

  it('hides the outdated QR code while the link is too long for one', async () => {
    openDialog();
    const canvas = fixture.nativeElement.querySelector('.qrcode canvas');
    const message = () => fixture.nativeElement.querySelector('.qrcode p');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(canvas.hidden).toBe(false);
    expect(message()).toBeNull();

    (QRCode.toCanvas as jest.Mock).mockRejectedValueOnce(
      new Error('The amount of data is too big to be stored in a QR Code'),
    );
    component.setOptionValue('state', 'long view state');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(canvas.hidden).toBe(true);
    expect(message().textContent).toContain('too long for a QR code');

    component.setOptionValue('state', '');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(canvas.hidden).toBe(false);
    expect(message()).toBeNull();
  });

  it('should update copy status', () => {
    openDialog();
    // document.execCommand is obsolete now, needs a new alternative probably navigator.clipboard.writeText
    document.execCommand = jest.fn();
    const notificationService = TestBed.inject(NotificationService);
    const notifySpy = jest.spyOn(notificationService, 'success');

    const element = document.createElement('div');
    element.innerText = 'COPY';
    component.copyText('textToCopy', element);

    expect(element.innerText).toBe('COPIED');
    expect(notifySpy).toHaveBeenCalledWith('Link copied to clipboard');
  });

  it.each([
    ['/atlas#replay=%2B%2F8%3D', '/atlas'],
    ['/phoenix/#/atlas?replay=recording', '/phoenix/#/atlas'],
    ['/atlas?replay=legacy#tracks', '/atlas#tracks'],
  ])('opens ordinary Share and Embed links from %s', (source, target) => {
    openDialog(source);
    const [share, embed] = displayedLinks();
    expect(share.href).toBe(new URL(target, originalUrl).href);
    expect(openLink(embed).getAll('embed')).toEqual(['true']);
    embed.searchParams.delete('embed'); // The embed menu's "Open in Phoenix" action.
    expect(embed.href).toBe(share.href);
  });

  it.each([false, true])(
    'keeps event options when both links are opened (hash route: %s)',
    (hashRoute) => {
      const options = {
        file: 'events.json?run=42&tag=A+B',
        type: 'json',
        config: 'detector.json',
        state: '+/8=',
        hideWidgets: 'true',
        session: '/example.phnxreplay',
      };
      const query = new URLSearchParams(options);
      const source = hashRoute
        ? `/phoenix/?replay=legacy&embed=true#/atlas?${query}&replay=inline&embed=true#tracks`
        : `/phoenix/atlas?${query}&replay=legacy&embed=true#replay=inline`;
      openDialog(source);
      expect(window.location.href).toBe(new URL(source, originalUrl).href);
      expect(fixture.nativeElement.querySelector('#eventDataFile').value).toBe(
        options.file,
      );
      expect(fixture.nativeElement.querySelector('#eventDataType').value).toBe(
        options.type,
      );
      expect(fixture.nativeElement.querySelector('#configuration').value).toBe(
        options.config,
      );
      const checkboxes =
        fixture.nativeElement.querySelectorAll('mat-checkbox input');
      expect(checkboxes[0].checked).toBe(true);
      expect(checkboxes[1].checked).toBe(true);

      const [share, embed] = displayedLinks();
      for (const url of [share, embed]) {
        expect(url.pathname).toBe(hashRoute ? '/phoenix/' : '/phoenix/atlas');
        expect(url.hash).toBe(hashRoute ? `#/atlas?${query}#tracks` : '');
        const received = openLink(url);
        expect(received.has('replay')).toBe(false);
        expect(received.getAll('embed')).toEqual(url === embed ? ['true'] : []);
        for (const [name, value] of Object.entries(options)) {
          expect(received.getAll(name)).toEqual([value]);
        }
      }
    },
  );

  it('edits and clears hash-route options while keeping the outer query and anchor', async () => {
    openDialog(
      '/phoenix/?file=outer.json&tag=a&tag=b#/atlas?file=inner.json&type=json&hideWidgets=true&state=saved&replay=inline#tracks',
    );
    expect(component.urlOptions.file).toBe('outer.json');
    component.setOptionValue('file', '');
    component.setOptionValue('type', 'jivexml');
    component.setOptionValue('config', 'display.json');
    component.setOptionValue('hideWidgets', false);
    await component.toggleViewState(false);

    for (const url of displayedLinks()) {
      expect(url.searchParams.getAll('tag')).toEqual(['a', 'b']);
      expect(url.hash).toBe('#/atlas?type=jivexml&config=display.json#tracks');
      const received = openLink(url);
      expect(received.has('file')).toBe(false);
      expect(received.has('state')).toBe(false);
      expect(received.has('hideWidgets')).toBe(false);
      expect(received.get('type')).toBe('jivexml');
      expect(received.get('config')).toBe('display.json');
    }
  });

  it('should track per-button copy timers and clear all on ngOnDestroy', () => {
    jest.useFakeTimers();
    openDialog();
    const originalExecCommand = (document as any).execCommand;
    (document as any).execCommand = jest.fn();
    const shareButton = document.createElement('button');
    shareButton.innerText = 'COPY';
    const embedButton = document.createElement('button');
    embedButton.innerText = 'COPY';

    try {
      // Independent timers for two different buttons
      component.copyText('https://example.com/share', shareButton);
      expect(shareButton.innerText).toBe('COPIED');

      jest.advanceTimersByTime(1000);
      component.copyText('<iframe />', embedButton);
      expect(embedButton.innerText).toBe('COPIED');

      // At 2000ms, shareButton resets while embedButton is still COPIED
      jest.advanceTimersByTime(1000);
      expect(shareButton.innerText).toBe('COPY');
      expect(embedButton.innerText).toBe('COPIED');

      // At 3000ms, embedButton also resets
      jest.advanceTimersByTime(1000);
      expect(embedButton.innerText).toBe('COPY');

      // Repeated call on same button resets its timer, and destroy clears it
      component.copyText('https://example.com/1', shareButton);
      jest.advanceTimersByTime(1500);
      component.copyText('https://example.com/2', shareButton);
      jest.advanceTimersByTime(1000);
      expect(shareButton.innerText).toBe('COPIED');

      component.ngOnDestroy();
      jest.advanceTimersByTime(2000);
      expect(shareButton.innerText).toBe('COPIED');
    } finally {
      (document as any).execCommand = originalExecCommand;
      jest.useRealTimers();
    }
  });
});
