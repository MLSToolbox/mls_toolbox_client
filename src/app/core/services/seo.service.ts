import { Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs/operators';

const SITE_NAME = 'MLS Toolbox';
const DEFAULT_DESCRIPTION = 'MLS Toolbox: a collection of tools for MLOps maintaining good software engineering practices.';

// Each feature route carries its own title/description in route `data`
// (set on the leaf route of each lazy-loaded module). This applies them as
// the document title and meta/Open Graph description on every navigation,
// so each page is distinguishable to search engines, link previews, and
// the browser tab/history - not just a single static <title> for the
// whole SPA.
@Injectable({
  providedIn: 'root'
})
export class SeoService {
  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private title: Title,
    private meta: Meta
  ) { }

  init(): void {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map(() => this.deepestChild(this.activatedRoute))
      )
      .subscribe(route => {
        const data = route.snapshot.data as { title?: string; description?: string };
        const pageTitle = data.title ? `${data.title} · ${SITE_NAME}` : SITE_NAME;
        const description = data.description || DEFAULT_DESCRIPTION;

        this.title.setTitle(pageTitle);
        this.meta.updateTag({ name: 'description', content: description });
        this.meta.updateTag({ property: 'og:title', content: pageTitle });
        this.meta.updateTag({ property: 'og:description', content: description });
      });
  }

  private deepestChild(route: ActivatedRoute): ActivatedRoute {
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route;
  }
}
