import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "@shared/shared.module";
import { DatasetDifferencesRoutingModule } from "./dataset-differences-routing.module";

// No PrimeNG components: its theme is in a CSS layer that the global styles
// override, so the controls of this module are plain HTML with Tailwind
// (as in Code Assessment). Only the primeicons font is used.

// Pages
import { DatasetDifferencesPageComponent } from "./pages/dataset-differences-page.component";

// Components
import { DsdStepperComponent } from "./components/dsd-stepper.component";
import { DsdZipDropzoneComponent } from "./components/dsd-zip-dropzone.component";
import { DsdStatusPillComponent } from "./components/dsd-status-pill.component";
import { DsdResultHeaderComponent } from "./components/dsd-result-header.component";
import { DsdDifferencesComponent } from "./components/dsd-differences.component";
import { DsdDifferenceCardComponent } from "./components/dsd-difference-card.component";
import { DsdDifferencesTableComponent } from "./components/dsd-differences-table.component";
import { DsdFileListComponent, DsdFileTreeNodeComponent } from "./components/dsd-file-list.component";
import { DsdDictionaryDialogComponent } from "./components/dsd-dictionary-dialog.component";
import { DsdTaxonomyDialogComponent } from "./components/dsd-taxonomy-dialog.component";
import { DsdExpandableTextComponent } from "./components/dsd-expandable-text.component";

@NgModule({
  declarations: [
    // Pages
    DatasetDifferencesPageComponent,
    // Components
    DsdStepperComponent,
    DsdZipDropzoneComponent,
    DsdStatusPillComponent,
    DsdResultHeaderComponent,
    DsdDifferencesComponent,
    DsdDifferenceCardComponent,
    DsdDifferencesTableComponent,
    DsdFileListComponent,
    DsdFileTreeNodeComponent,
    DsdDictionaryDialogComponent,
    DsdTaxonomyDialogComponent,
    DsdExpandableTextComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    DatasetDifferencesRoutingModule,
  ],
})
export class DatasetDifferencesModule { }
