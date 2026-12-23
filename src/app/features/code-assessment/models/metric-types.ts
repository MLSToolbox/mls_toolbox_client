export interface MetricType {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  selected: boolean;
  config: {
    metrics: string[];
  };
}

// A factory, not a shared constant: callers mutate `selected` in place
// (ngOnInit picks a default, selectType() does radio-button-style
// selection), so each AssessmentStructureComponent instance needs its
// own fresh copies rather than sharing one array of objects.
export function createMetricTypes(): MetricType[] {
  return [
    {
      id: "cohesion",
      name: "Cohesion",
      description:
        "Analyze code cohesion using module and package-level metrics",
      enabled: true,
      selected: false,
      config: {
        metrics: ["ccpm", "scpm", "ccpp"],
      },
    },
    {
      id: "coupling",
      name: "Coupling",
      description: "Analyze code coupling metrics.",
      enabled: false,
      selected: false,
      config: {
        metrics: [],
      },
    },
    {
      id: "solid",
      name: "SOLID",
      description: "Analyze SOLID principles adherence.",
      enabled: false,
      selected: false,
      config: {
        metrics: [],
      },
    },
  ];
}
