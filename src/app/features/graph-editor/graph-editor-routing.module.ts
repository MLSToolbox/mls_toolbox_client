import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { GraphComponent } from "./components/graph/graph.component";
const routes: Routes = [
  {
    path:"",
    component:GraphComponent,
    runGuardsAndResolvers:"always",
    data: {
      title: "Pipeline Editor",
      description: "Visual editor to design and generate Machine Learning pipelines in MLS Toolbox."
    }
  }
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GraphEditorRoutingModule {}
