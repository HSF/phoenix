import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Object3D } from 'three';

import { CollectionsInfoOverlayComponent } from './collections-info-overlay.component';
import { EventDisplayService } from '../../../../services/event-display.service';
import { PhoenixUIModule } from '../../../phoenix-ui.module';

describe('CollectionsInfoOverlayComponent', () => {
  let component: CollectionsInfoOverlayComponent;
  let fixture: ComponentFixture<CollectionsInfoOverlayComponent>;

  const mockEventDisplay = {
    listenToDisplayedEventChange: jest.fn((callback) => {
      callback();
      return jest.fn();
    }),
    listenToStateChange: jest.fn(() => jest.fn()),
    getCollections: jest.fn().mockReturnValue({
      Hits: ['hitsCollection1', 'hitsCollection2'],
      Tracks: ['trackCollection1'],
    }),
    getActiveObjectId: () => ({
      onUpdate: (callback) => {
        callback();
        return jest.fn();
      },
    }),
    enableHighlighting: jest.fn(),
    disableHighlighting: jest.fn(),
    getThreeManager: jest.fn().mockReturnThis(),
    getSceneManager: jest.fn().mockReturnThis(),
    getScene: jest.fn().mockReturnThis(),
    getObjectByName: jest.fn(),
    getCollection: jest
      .fn()
      .mockReturnValue([{ uuid: '1234', labelText: 'test' }]),
    lookAtObject: jest.fn(),
    highlightObject: jest.fn(),
    addLabelToObject: jest.fn(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
      declarations: [CollectionsInfoOverlayComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CollectionsInfoOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.activeObject = {
      value: '',
      update: jest.fn(),
      onUpdate: jest.fn(() => jest.fn()),
    } as any;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initially get collections', () => {
    jest.spyOn(mockEventDisplay, 'listenToDisplayedEventChange');
    component.ngOnInit();

    expect(mockEventDisplay.listenToDisplayedEventChange).toHaveBeenCalled();
    expect(component.collections).toEqual([
      { type: 'Hits', collections: ['hitsCollection1', 'hitsCollection2'] },
      { type: 'Tracks', collections: ['trackCollection1'] },
    ]);
  });

  it('should initially get active object ID', () => {
    const ROW_ID = '1234';
    const activeObjectRow = document.createElement('div');
    activeObjectRow.setAttribute('id', ROW_ID);
    document.body.appendChild(activeObjectRow);

    // Return mocked row ID from the getActiveObjectId function same as the element we added above
    jest.spyOn(mockEventDisplay, 'getActiveObjectId');

    component.ngOnInit();
    component.activeObject.value = ROW_ID;

    expect(mockEventDisplay.getActiveObjectId).toHaveBeenCalled();
  });

  it('should change collection', () => {
    const uuid = '1234';
    const group = new Object3D();
    const object = new Object3D();
    object.uuid = uuid;

    jest
      .spyOn(
        mockEventDisplay.getThreeManager().getSceneManager().getScene(),
        'getObjectByName',
      )
      .mockImplementation(() => group);

    jest
      .spyOn(mockEventDisplay, 'getCollection')
      .mockImplementation(() => [{ uuid, otherProp: 'testPropValue' }]);

    const mockSelectedValue = 'TestCollection';

    component.changeCollection(mockSelectedValue);

    expect(mockEventDisplay.getCollection).toHaveBeenCalledWith(
      mockSelectedValue,
    );
  });

  describe('when the event changes', () => {
    const changeEvent = () => {
      const calls = mockEventDisplay.listenToDisplayedEventChange.mock.calls;
      calls[calls.length - 1][0]();
    };

    beforeEach(() => {
      component.showObjectsInfo = true;
      component.changeCollection('hitsCollection1');
    });

    it('should show the objects of the new event', () => {
      mockEventDisplay.getCollection.mockReturnValueOnce([{ uuid: '5678' }]);
      changeEvent();

      expect(component.selectedCollection).toBe('hitsCollection1');
      expect(component.showingCollection.map((o) => o.uuid)).toEqual(['5678']);
    });

    it('should clear the table if the new event does not have the collection', () => {
      mockEventDisplay.getCollections.mockReturnValueOnce({
        Tracks: ['trackCollection1'],
      });
      changeEvent();

      expect(component.selectedCollection).toBe('');
      expect(component.showingCollection).toBeUndefined();
    });
  });

  it('should follow a cut applied while the table is shown', () => {
    const eventData = new Object3D();
    const objects = [new Object3D(), new Object3D()];
    eventData.add(...objects);
    mockEventDisplay.getObjectByName.mockReturnValue(eventData);
    mockEventDisplay.getCollection.mockReturnValueOnce([
      { uuid: objects[0].uuid, energy: 10 },
      { uuid: objects[1].uuid, energy: 30 },
    ]);
    component.changeCollection('hitsCollection1');
    component.sort('energy', 'desc');
    component.toggleInvisible(true);
    expect(component.visibleRowCount).toBe(2);

    objects[0].visible = false;
    mockEventDisplay.listenToStateChange.mock.lastCall?.[0]();

    expect(component.visibleRowCount).toBe(1);
    // The sorting is kept
    expect(component.showingCollection).toEqual([
      { uuid: objects[1].uuid, energy: 30, isCut: false },
      { uuid: objects[0].uuid, energy: 10, isCut: true },
    ]);
  });

  it('should handle empty collection without throwing when changing collection', () => {
    jest.spyOn(mockEventDisplay, 'getCollection').mockReturnValue([]);

    expect(() => component.changeCollection('EmptyCollection')).not.toThrow();
    expect(component.showingCollection).toEqual([]);
    expect(component.collectionColumns).toEqual([]);
  });

  it('should look at object through event display', () => {
    const mockUuid = '1234';

    jest.spyOn(mockEventDisplay, 'lookAtObject');
    component.lookAtObject(mockUuid);

    expect(mockEventDisplay.lookAtObject).toHaveBeenCalledWith(mockUuid);
  });

  it('should highlight object through event display', () => {
    const mockUuid = '1234';

    jest.spyOn(mockEventDisplay, 'highlightObject');
    component.highlightObject(mockUuid);

    expect(mockEventDisplay.highlightObject).toHaveBeenCalledWith(mockUuid);
  });

  it('should enable highlighting', () => {
    component.enableHighlighting();

    expect(mockEventDisplay.enableHighlighting).toHaveBeenCalled();
  });

  it('should disable highlighting', () => {
    component.disableHighlighting();

    expect(mockEventDisplay.disableHighlighting).toHaveBeenCalled();
  });

  it('should sort collections in ascending order', () => {
    component.showingCollection = [
      { uuid: '2', labelText: 'b' },
      { uuid: '1', labelText: 'a' },
    ];

    component.sort('labelText', 'asc');
    expect(component.showingCollection).toEqual([
      { uuid: '1', labelText: 'a' },
      { uuid: '2', labelText: 'b' },
    ]);

    component.sort('labelText', 'desc');
    expect(component.showingCollection).toEqual([
      { uuid: '2', labelText: 'b' },
      { uuid: '1', labelText: 'a' },
    ]);
  });

  it('should toggle invisibility', () => {
    component.hideInvisible = false;

    component.toggleInvisible(true);
    expect(component.hideInvisible).toBe(true);

    component.toggleInvisible(false);
    expect(component.hideInvisible).toBe(false);
  });

  it('should format numbers to 2 decimal places', () => {
    expect(component.formatValue(1.123456)).toBe('1.12');
    expect(component.formatValue(5)).toBe('5');
    expect(component.formatValue(-1.239)).toBe('-1.24');
  });

  it('should format a track pos array (array of [x, y, z] points) recursively', () => {
    // Real shape returned for track.pos: an array of points, each an
    // [x, y, z] triplet - i.e. a 2D array, not a flat array of numbers.
    const pos = [
      [0.0025628636759723617, -0.011743023176942868, -0.05242818281548735],
      [29.50923086259338, -107.72085890394575, -487.4091843499314],
    ];

    expect(component.formatValue(pos)).toBe(
      '[[0.00, -0.01, -0.05], [29.51, -107.72, -487.41]]',
    );
  });

  it('should format a Vector3-like object as [x, y, z]', () => {
    expect(component.formatValue({ x: 1.239, y: 2, z: -3.14159 })).toBe(
      '[1.24, 2, -3.14]',
    );
  });

  it('should add label to object', () => {
    const mockUuid = '1234';
    const mockLabel = 'testLabel';

    component.selectedCollection = 'hitsCollection1';
    component['elementRef'].nativeElement.querySelector = jest
      .fn()
      .mockReturnValue({
        value: mockLabel,
      });

    jest.spyOn(mockEventDisplay, 'addLabelToObject');
    component.addLabel(0, mockUuid);

    expect(mockEventDisplay.addLabelToObject).toHaveBeenCalledWith(
      mockLabel,
      'hitsCollection1',
      0,
      mockUuid,
    );
  });

  it('should add label to the right object after sorting', () => {
    mockEventDisplay.getCollection.mockReturnValueOnce([
      { uuid: 'a', energy: 10 },
      { uuid: 'b', energy: 30 },
      { uuid: 'c', energy: 20 },
    ]);
    component.changeCollection('hitsCollection1');
    component.sort('energy', 'desc');
    expect(component.showingCollection[0].uuid).toBe('b');

    component['elementRef'].nativeElement.querySelector = jest
      .fn()
      .mockReturnValue({ value: 'testLabel' });
    component.addLabel(0, 'b');

    expect(mockEventDisplay.addLabelToObject).toHaveBeenLastCalledWith(
      'testLabel',
      'hitsCollection1',
      1,
      'b',
    );
  });

  it('should report visible and total row counts', () => {
    component.showingCollection = [
      { uuid: '1', isCut: false },
      { uuid: '2', isCut: true },
      { uuid: '3', isCut: false },
    ];
    component.hideInvisible = false;
    expect(component.totalRowCount).toBe(3);
    expect(component.visibleRowCount).toBe(3);

    component.toggleInvisible(true);
    expect(component.visibleRowCount).toBe(2);
    expect(component.totalRowCount).toBe(3);
  });

  it('should count only the rows which match the search', () => {
    component.collectionColumns = ['energy'];
    component.showingCollection = [
      { energy: 10, isCut: false },
      { energy: 10, isCut: true },
      { energy: 25, isCut: false },
    ];
    component.hideInvisible = false;

    component.searchQuery = '10';
    expect(component.visibleRowCount).toBe(2);
    expect(component.totalRowCount).toBe(3);

    // Hidden objects are left out of the matches too
    component.toggleInvisible(true);
    expect(component.visibleRowCount).toBe(1);

    component.searchQuery = 'no such value';
    expect(component.visibleRowCount).toBe(0);
  });

  describe('matchesSearch', () => {
    it('should match formatted numbers and vectors instead of [object Object]', () => {
      component.collectionColumns = ['energy', 'pos'];
      const row = {
        energy: 1.2,
        pos: { x: 1, y: 2.5, z: 3 },
      };

      component.searchQuery = '';
      expect(component.matchesSearch(row)).toBe(true);

      component.searchQuery = '1.20';
      expect(component.matchesSearch(row)).toBe(true);

      component.searchQuery = '2.50';
      expect(component.matchesSearch(row)).toBe(true);

      component.searchQuery = 'object';
      expect(component.matchesSearch(row)).toBe(false);
    });
  });

  describe('long lists', () => {
    const pos = Array.from({ length: 30 }, (_, i) => [i, i * 2.5, -i]);
    const dparams = [0.01, -12.3, 1.23, 0.45, -0.001];

    it('should collapse long lists such as track positions, but not short ones', () => {
      expect(component.isLongValue(pos)).toBe(true);
      expect(component.isLongValue(dparams)).toBe(false);
      expect(component.isLongValue(1.5)).toBe(false);
      expect(component.isLongValue({ x: 1, y: 2, z: 3 })).toBe(false);
    });

    it('should summarize points and plain values', () => {
      expect(component.summarizeValue(pos)).toBe('30 points');
      expect(
        component.summarizeValue([
          { x: 1, y: 2, z: 3 },
          { x: 4, y: 5, z: 6 },
        ]),
      ).toBe('2 points');
      expect(component.summarizeValue(Array(50).fill(1.5))).toBe('50 values');
    });

    it('should show the full list only in the cell that was expanded', () => {
      mockEventDisplay.getCollection.mockReturnValueOnce([
        { uuid: 'a', pos, dparams },
        { uuid: 'b', pos, dparams },
      ]);
      component.showObjectsInfo = true;
      component.changeCollection('trackCollection1');
      fixture.detectChanges();

      const element: HTMLElement = fixture.nativeElement;
      const toggles =
        element.querySelectorAll<HTMLButtonElement>('.long-value-toggle');
      expect(toggles.length).toBe(2);
      expect(toggles[0].textContent).toContain('30 points');
      expect(element.querySelector('.long-value-list')).toBeNull();
      // Short lists stay inline
      expect(element.textContent).toContain(
        '[0.01, -12.30, 1.23, 0.45, -0.00]',
      );

      toggles[0].click();
      fixture.detectChanges();
      const lists = element.querySelectorAll('.long-value-list');
      expect(lists.length).toBe(1);
      expect(lists[0].querySelectorAll('li').length).toBe(30);
      expect(lists[0].querySelector('li:nth-child(2)').textContent.trim()).toBe(
        '[1, 2.50, -1]',
      );
      expect(toggles[0].getAttribute('aria-expanded')).toBe('true');

      toggles[0].click();
      fixture.detectChanges();
      expect(element.querySelector('.long-value-list')).toBeNull();
    });

    it('should still find rows by values inside a collapsed list', () => {
      component.collectionColumns = ['pos'];
      component.searchQuery = '72.50';
      expect(component.matchesSearch({ pos })).toBe(true);
    });
  });
});
