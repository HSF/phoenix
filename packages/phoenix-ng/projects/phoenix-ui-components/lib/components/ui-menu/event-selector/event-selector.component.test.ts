import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EventSelectorComponent } from './event-selector.component';
import { EventDisplayService } from '../../../services/event-display.service';
import { PhoenixUIModule } from '../../phoenix-ui.module';

describe('EventSelectorComponent', () => {
  let component: EventSelectorComponent;
  let fixture: ComponentFixture<EventSelectorComponent>;

  const mockEventDisplayService = {
    listenToLoadedEventsChange: jest.fn(() => jest.fn()),
    listenToDisplayedEventChange: jest.fn(() => jest.fn()),
    getCurrentEventKey: jest.fn(() => null),
    loadEvent: jest.fn(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplayService,
        },
      ],
      declarations: [EventSelectorComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(EventSelectorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize to listen to loaded events change', () => {
    component.ngOnInit();

    expect(
      mockEventDisplayService.listenToLoadedEventsChange,
    ).toHaveBeenCalled();
  });

  it('should change event through event display', () => {
    const mockSelectEvent = { target: { value: 'TestEvent' } };

    component.changeEvent(mockSelectEvent);

    expect(mockEventDisplayService.loadEvent).toHaveBeenCalledWith(
      mockSelectEvent.target.value,
    );
  });

  it('should show the displayed event when it is changed elsewhere', () => {
    const onEventsChange = (
      mockEventDisplayService.listenToLoadedEventsChange.mock.calls as any[]
    ).at(-1)[0];
    mockEventDisplayService.getCurrentEventKey.mockReturnValue('event1');
    onEventsChange(['event1', 'event2', 'event3']);
    fixture.detectChanges();

    const select: HTMLSelectElement =
      fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('event1');

    // e.g. Shift+ArrowRight or the event browser loads another event
    const onDisplayedEventChange = (
      mockEventDisplayService.listenToDisplayedEventChange.mock.calls as any[]
    ).at(-1)[0];
    mockEventDisplayService.getCurrentEventKey.mockReturnValue('event3');
    onDisplayedEventChange({});
    fixture.detectChanges();

    expect(select.value).toBe('event3');
  });
});
