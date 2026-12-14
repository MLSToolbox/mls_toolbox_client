import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "@shared/shared.module";
import { DatasetDifferencesRoutingModule } from "./dataset-differences-routing.module";

// PrimeNG (imported here only, not in the shared modules)
import { TableModule } from "primeng/table";
import { DialogModule } from "primeng/dialog";
import { DropdownModule } from "primeng/dropdown";
import { InputTextModule } from "primeng/inputtext";
import { TooltipModule } from "primeng/tooltip";
import { SelectButtonModule } from "primeng/selectbutton";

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
    DsdDictionaryDialogComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    TableModule,
    DialogModule,
    DropdownModule,
    InputTextModule,
    TooltipModule,
    SelectButtonModule,
    DatasetDifferencesRoutingModule,
  ],
})
export class DatasetDifferencesModule { }
