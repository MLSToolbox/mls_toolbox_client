import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { AssessmentPageComponent } from "./pages/assessment-page.component";

const routes: Routes = [
  {
    path: '',
    component: AssessmentPageComponent,
    data: {
      title: 'Code Assessment',
      description: 'Analyze the cohesion of your Machine Learning pipeline: CCPm, SCPm and CCPp metrics to find modules and packages with mixed responsibilities and improve ML code maintainability.'
    }
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CodeAssessmentRoutingModule {}
