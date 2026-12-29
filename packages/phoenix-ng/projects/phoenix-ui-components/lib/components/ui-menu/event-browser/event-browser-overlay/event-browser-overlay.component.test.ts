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

  async function createBrowserWithTwoEvents() {
    const loadEvent = jest.fn();
    await TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [EventBrowserOverlayComponent],
      providers: [
        {
          provide: EventDisplayService,
          useValue: {
            loadEvent,
            getCurrentEventKey: () => 'ev-1',
            getEventSummaries: () => [
              {
                eventKey: 'ev-1',
                eventNumber: 1001,
                runNumber: 336567,
                collectionCounts: {},
                met: 1000,
              },
              {
                eventKey: 'ev-2',
                eventNumber: 2002,
                runNumber: 412345,
                collectionCounts: {},
                met: 2000,
              },
            ],
            listenToLoadedEventsChange: jest.fn(),
            listenToDisplayedEventChange: jest.fn(),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    const fixture = TestBed.createComponent(EventBrowserOverlayComponent);
    const component = fixture.componentInstance;
    component.showEventBrowser = true;
    fixture.detectChanges();

    return {
      component,
      browser: fixture.nativeElement as HTMLElement,
      loadEvent,
    };
  }

  it('leaves Enter on a focused Load button to the browser', async () => {
    const { browser, loadEvent } = await createBrowserWithTwoEvents();
    const buttons = browser.querySelectorAll<HTMLButtonElement>('.btn-load');
    buttons[0].click();
    loadEvent.mockClear();

    buttons[1].focus();
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    buttons[1].dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(false);
    expect(loadEvent).not.toHaveBeenCalled();
  });

  it('loads the selected event with Enter on the table', async () => {
    const { browser, loadEvent } = await createBrowserWithTwoEvents();
    const table = browser.querySelector<HTMLElement>('.boxBody');
    table.focus();
    for (const key of ['ArrowDown', 'ArrowDown', 'Enter']) {
      table.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }
    expect(loadEvent).toHaveBeenCalledTimes(1);
    expect(loadEvent).toHaveBeenCalledWith('ev-2');
  });

  it('filters events by run number and event number', async () => {
    const { component } = await createBrowserWithTwoEvents();
    component.updateSearch('336567');
    expect(component.displayedSummaries.map((s) => s.eventKey)).toEqual([
      'ev-1',
    ]);

    component.updateSearch('run 412345');
    expect(component.displayedSummaries.map((s) => s.eventKey)).toEqual([
      'ev-2',
    ]);

    component.updateSearch('1001');
    expect(component.displayedSummaries.map((s) => s.eventKey)).toEqual([
      'ev-1',
    ]);

    component.clearFilters();
    expect(component.displayedSummaries).toHaveLength(2);
  });
});
