import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { EventDisplayService } from 'phoenix-ui-components';

import { AboutComponent } from './about.component';

describe('AboutComponent', () => {
  let component: AboutComponent;
  let fixture: ComponentFixture<AboutComponent>;

  const mockEventDisplay = {
    getThreeManager: jest.fn().mockReturnThis(),
    stopAnimationLoop: jest.fn().mockReturnThis(),
    getUIManager: jest.fn().mockReturnThis(),
    detectColorScheme: jest.fn().mockReturnThis(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AboutComponent],
      imports: [RouterTestingModule],
      providers: [
        {
          provide: EventDisplayService,
          useValue: mockEventDisplay,
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AboutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render links for users, developers, talks, and contact', () => {
    const html = fixture.nativeElement.innerHTML;
    expect(html).toContain('https://www.youtube.com/watch?v=ETtkZ-mnzgQ');
    expect(html).toContain(
      'https://github.com/HSF/phoenix/blob/main/guides/users.md',
    );
    expect(html).toContain(
      'https://github.com/HSF/phoenix/tree/main/guides/developers#readme',
    );
    expect(html).toContain(
      'https://hepsoftwarefoundation.org/phoenix/api-docs/',
    );
    expect(html).toContain('epjconf_chep2021_01007.pdf');
    expect(html).toContain(
      'https://github.com/HSF/phoenix/blob/main/CONTRIBUTING.md',
    );
    expect(html).toContain('https://github.com/HSF/phoenix/discussions');
  });
});
