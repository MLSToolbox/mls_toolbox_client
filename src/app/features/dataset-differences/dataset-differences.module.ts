import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { SharedModule } from "@shared/shared.module";
import { DatasetDifferencesRoutingModule } from "./dataset-differences-routing.module";

// PrimeNG (imported here only, not in the shared modules)
import { TableModule } from "primeng/table";
import { DialogModule } from "primeng/dialog";
import { TagModule } from "primeng/tag";
import { DropdownModule } from "primeng/dropdown";
import { InputTextModule } from "primeng/inputtext";
import { TooltipModule } from "primeng/tooltip";
import { PanelModule } from "primeng/panel";

// Pages
import { DatasetDifferencesPageComponent } from "./pages/dataset-differences-page.component";

// Components
import { DsdZipDropzoneComponent } from "./components/dsd-zip-dropzone.component";
import { DsdResultHeaderComponent } from "./components/dsd-result-header.component";
import { DsdDifferencesTableComponent } from "./components/dsd-differences-table.component";
import { DsdFileListComponent } from "./components/dsd-file-list.component";
import { DsdDictionaryDialogComponent } from "./components/dsd-dictionary-dialog.component";

@NgModule({
  declarations: [
    // Pages
    DatasetDifferencesPageComponent,
    // Components
    DsdZipDropzoneComponent,
    DsdResultHeaderComponent,
    DsdDifferencesTableComponent,
    DsdFileListComponent,
    DsdDictionaryDialogComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    TableModule,
    DialogModule,
    TagModule,
    DropdownModule,
    InputTextModule,
    TooltipModule,
    PanelModule,
    DatasetDifferencesRoutingModule,
  ],
})
export class DatasetDifferencesModule { }
