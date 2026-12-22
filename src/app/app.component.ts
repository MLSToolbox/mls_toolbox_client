import { Component } from '@angular/core';
import { SeoService } from '@app/core/services/seo.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'MLS Toolbox';
  showHeader = true;

  constructor(seo: SeoService) {
    seo.init();
  }
}
