import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { HttpClientModule } from "@angular/common/http";
import { CodeAssessmentRoutingModule } from "./code-assessment-routing.module";
import { SharedModule } from "@shared/shared.module";

// Pages
import { AssessmentPageComponent } from "./pages/assessment-page.component";

// Components
import { AssessmentStepperComponent } from "./components/assessment-stepper.component";
import { AssessmentUploadComponent } from "./components/assessment-upload.component";
import { AssessmentStageValidationComponent } from "./components/assessment-stage-validation.component";
import { TreeNodeComponent } from "./components/tree-node.component";
import { AssessmentStructureComponent } from "./components/assessment-structure.component";
import { AssessmentResultsFinalComponent } from "./components/assessment-results-final.component";
import { TreeNodeClickableComponent } from "./components/tree-node-clickable.component";
import { LegacyComparisonModalComponent } from "./components/legacy-comparison-modal.component";
import { CcppDetailComponent } from "./components/ccpp-detail.component";
import { CcpmDetailComponent } from "./components/ccpm-detail.component";
import { ScpmDetailComponent } from "./components/scpm-detail.component";
import { ModalShellComponent } from "./components/modal-shell.component";
import { StatCardComponent } from "./components/stat-card.component";
import { MetricDocumentationPanelComponent } from "./components/metric-documentation-panel.component";
import { DetailedMessagesComponent } from "./components/detailed-messages.component";
import { AggregatedMetricSummaryComponent } from "./components/aggregated-metric-summary.component";
import { ProjectSidebarComponent } from "./components/project-sidebar.component";
import { MetricCardHeaderComponent } from "./components/metric-card-header.component";

@NgModule({
  declarations: [
    // Pages
    AssessmentPageComponent,
    // Components
    AssessmentStepperComponent,
    AssessmentUploadComponent,
    AssessmentStageValidationComponent,
    TreeNodeComponent,
    AssessmentStructureComponent,
    AssessmentResultsFinalComponent,
    TreeNodeClickableComponent,
    LegacyComparisonModalComponent,
    CcppDetailComponent,
    CcpmDetailComponent,
    ScpmDetailComponent,
    ProjectSidebarComponent,
    MetricCardHeaderComponent,
    ModalShellComponent,
    StatCardComponent,
    MetricDocumentationPanelComponent,
    DetailedMessagesComponent,
    AggregatedMetricSummaryComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    SharedModule,
    CodeAssessmentRoutingModule,
  ],
})
export class CodeAssessmentModule { }

