import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('muestra el nombre', async () => {
    TestBed.configureTestingModule({ imports: [App] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toBe(
      'npm-radar',
    );
  });
});
