import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestModule } from '../testing/test.module';

import { PhoenixMenuComponent } from './phoenix-menu.component';
import { PhoenixMenuNode } from 'phoenix-event-display';

describe('PhoenixMenuComponent', () => {
  let component: PhoenixMenuComponent;
  let fixture: ComponentFixture<PhoenixMenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PhoenixMenuComponent],
      imports: [TestModule],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PhoenixMenuComponent);
    component = fixture.componentInstance;
    component.rootNode = new PhoenixMenuNode('Test Node');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expand and collapse all descendant folders except Geometries', () => {
    const geometries = component.rootNode.addChild('Geometries');
    const barrel = geometries.addChild('Barrel');
    barrel.addChild('Pixel');
    const eventData = component.rootNode.addChild('Event Data');
    const tracks = eventData.addChild('Tracks');
    tracks.addChild('IDTracks');

    expect(component.hasExpandableNodes).toBe(true);
    expect(component.allExpanded).toBe(false);

    component.toggleExpandAll();
    expect(component.rootNode.childrenActive).toBe(true);
    expect(geometries.childrenActive).toBe(false);
    expect(barrel.childrenActive).toBe(false);
    expect(eventData.childrenActive).toBe(true);
    expect(tracks.childrenActive).toBe(true);
    expect(component.allExpanded).toBe(true);

    component.toggleExpandAll();
    expect(component.rootNode.childrenActive).toBe(true);
    expect(eventData.childrenActive).toBe(false);
    expect(tracks.childrenActive).toBe(false);
    expect(component.allExpanded).toBe(false);
  });
});
