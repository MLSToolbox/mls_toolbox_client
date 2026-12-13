import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { DatasetDifferencesPageComponent } from "./pages/dataset-differences-page.component";

const routes: Routes = [
  {
    path: '',
    component: DatasetDifferencesPageComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DatasetDifferencesRoutingModule {}
