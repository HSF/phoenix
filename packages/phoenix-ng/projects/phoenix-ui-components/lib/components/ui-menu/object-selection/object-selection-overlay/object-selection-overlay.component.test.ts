import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActiveVariable } from 'phoenix-event-display';
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';

import { ObjectSelectionOverlayComponent } from './object-selection-overlay.component';
import { PhoenixUIModule } from '../../../phoenix-ui.module';
import { EventDisplayService } from '../../../../services/event-display.service';

describe('ObjectSelectionOverlayComponent', () => {
  let component: ObjectSelectionOverlayComponent;
  let fixture: ComponentFixture<ObjectSelectionOverlayComponent>;
  let selectedObjects: ActiveVariable<Mesh[]>;
  let mockSelectionManager: {
    getSelectedObjects: jest.Mock;
    getSelectedObjectsObservable: jest.Mock;
    deselectObject: jest.Mock;
    clearAllSelections: jest.Mock;
  };
  let mockEventDisplay: {
    allowSelection: jest.Mock;
    getThreeManager: jest.Mock;
  };

  const makeMesh = (name: string) => {
    const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    mesh.name = name;
    return mesh;
  };

  beforeEach(() => {
    selectedObjects = new ActiveVariable<Mesh[]>([]);
    mockSelectionManager = {
      getSelectedObjects: jest.fn(() => new Set(selectedObjects.value ?? [])),
      getSelectedObjectsObservable: jest.fn(() => selectedObjects),
      deselectObject: jest.fn(),
      clearAllSelections: jest.fn(),
    };
    mockEventDisplay = {
      allowSelection: jest.fn(),
      getThreeManager: jest.fn(() => ({
        getSelectionManager: () => mockSelectionManager,
      })),
    };

    TestBed.configureTestingModule({
      imports: [PhoenixUIModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ObjectSelectionOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the hovered object and subscribe to selection changes', () => {
    expect(mockEventDisplay.allowSelection).toHaveBeenCalledWith(
      component.selectedObject,
    );
    expect(mockEventDisplay.getThreeManager).toHaveBeenCalled();
    expect(
      mockSelectionManager.getSelectedObjectsObservable,
    ).toHaveBeenCalled();
    expect(component.selectedObjects).toEqual([]);
  });

  it('should show objects that were already selected', () => {
    const mesh = makeMesh('jet');
    selectedObjects.value = [mesh];

    const freshFixture = TestBed.createComponent(
      ObjectSelectionOverlayComponent,
    );
    freshFixture.detectChanges();

    expect(freshFixture.componentInstance.selectedObjects).toEqual([mesh]);
    expect(freshFixture.nativeElement.textContent).toContain('jet');
  });

  it('should list selected objects and update when the selection changes', () => {
    expect(fixture.nativeElement.textContent).toContain('Selected objects (0)');
    expect(fixture.nativeElement.textContent).toContain(
      'Click objects in the scene to select them.',
    );
    const clearButton = fixture.nativeElement.querySelector(
      '.clear-selection',
    ) as HTMLButtonElement;
    expect(clearButton.disabled).toBe(true);

    const first = makeMesh('track-1');
    const second = makeMesh('jet-2');
    selectedObjects.update([first, second]);

    expect(fixture.nativeElement.textContent).toContain('Selected objects (2)');
    expect(fixture.nativeElement.textContent).not.toContain(
      'Click objects in the scene to select them.',
    );
    const rows = fixture.nativeElement.querySelectorAll(
      '.selected-objects-list li',
    );
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('track-1');
    expect(rows[1].textContent).toContain('jet-2');
    expect(clearButton.disabled).toBe(false);
  });

  it('should show a fallback name for unnamed objects', () => {
    const unnamed = makeMesh('');
    selectedObjects.update([unnamed]);

    const row = fixture.nativeElement.querySelector(
      '.selected-objects-list li',
    ) as HTMLElement;
    const deselectButton = row.querySelector(
      '.deselect-object',
    ) as HTMLButtonElement;
    expect(row.textContent).toContain('Unnamed object');
    expect(deselectButton.getAttribute('aria-label')).toBe(
      'Deselect Unnamed object',
    );
  });

  it('should deselect a single object', () => {
    const first = makeMesh('track-1');
    const second = makeMesh('jet-2');
    selectedObjects.update([first, second]);

    const buttons = fixture.nativeElement.querySelectorAll('.deselect-object');
    (buttons[0] as HTMLButtonElement).click();

    expect(mockSelectionManager.deselectObject).toHaveBeenCalledWith(first);
    expect(mockSelectionManager.clearAllSelections).not.toHaveBeenCalled();
  });

  it('should clear all selected objects', () => {
    selectedObjects.update([makeMesh('track-1')]);

    const clearButton = fixture.nativeElement.querySelector(
      '.clear-selection',
    ) as HTMLButtonElement;
    clearButton.click();

    expect(mockSelectionManager.clearAllSelections).toHaveBeenCalled();
  });

  it('should stop listening to selection changes when destroyed', () => {
    selectedObjects.update([makeMesh('first')]);
    component.ngOnDestroy();

    const second = makeMesh('second');
    selectedObjects.update([second]);

    expect(component.selectedObjects.map(({ name }) => name)).toEqual([
      'first',
    ]);
  });
});
