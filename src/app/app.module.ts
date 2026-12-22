import { NgModule, ErrorHandler } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";
import { HttpClientModule, HTTP_INTERCEPTORS } from "@angular/common/http";
import { provideHttpClient } from "@angular/common/http";
import { ToastModule } from "primeng/toast";
import { MessageService } from "primeng/api";

import { AppRoutingModule } from "./app-routing.module";
import { AppComponent } from "./app.component";
import { SharedModule } from "./shared/shared.module";
import { LoggingInterceptor } from "./core/interceptors/logging.interceptor";
import { GlobalErrorHandler } from "./core/interceptors/global-error-handler";

// Only ToastModule is actually used outside the (lazy-loaded) graph-editor
// feature, which already imports its own copy of every PrimeNG module it
// needs - the Tooltip/Accordion/InputText/ScrollPanel/SplitButton/Table/
// Knob/DynamicDialog modules that used to be imported here were dead
// weight shipped on every route, including home and code-assessment.
@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    AppRoutingModule,
    SharedModule,
    ToastModule,
  ],
  providers: [
    provideAnimationsAsync(), 
    provideHttpClient(), 
    MessageService,
    // HTTP Interceptor for logging all requests/responses
    {
      provide: HTTP_INTERCEPTORS,
      useClass: LoggingInterceptor,
      multi: true
    },
    // Global Error Handler
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler
    }
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
