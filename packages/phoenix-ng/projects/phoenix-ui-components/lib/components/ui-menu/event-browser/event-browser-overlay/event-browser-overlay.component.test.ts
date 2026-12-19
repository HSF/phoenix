import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { EventDisplayService } from '../../../../services/event-display.service';
import { EventBrowserOverlayComponent } from './event-browser-overlay.component';

describe('EventBrowserOverlayComponent', () => {
  it('clears the MET input and restores filtered events', async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [EventBrowserOverlayComponent],
      providers: [
        {
          provide: EventDisplayService,
          useValue: {
            getCurrentEventKey: () => 'event',
            getEventSummaries: () => [
              { eventKey: 'event', collectionCounts: {}, met: 1000 },
            ],
            listenToLoadedEventsChange: jest.fn(),
            listenToDisplayedEventChange: jest.fn(),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    const fixture = TestBed.createComponent(EventBrowserOverlayComponent);
    fixture.componentInstance.showEventBrowser = true;
    fixture.detectChanges();

    const browser: HTMLElement = fixture.nativeElement;
    const input = browser.querySelector<HTMLInputElement>(
      'input[placeholder="GeV"]',
    );
    input.value = '2';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(browser.querySelectorAll('tbody tr')).toHaveLength(0);

    const clear = Array.from(browser.querySelectorAll('button')).find(
      (button) => button.textContent.trim() === 'Clear',
    );
    clear.click();
    fixture.detectChanges();
    expect(browser.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(input.value).toBe('');
  });
});
