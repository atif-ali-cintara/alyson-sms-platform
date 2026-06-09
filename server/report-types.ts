export type CustomReportConfig = {
  title: string;
  description?: string;
  dateFrom: string;
  dateTo: string;
  format: "csv" | "json" | "pdf";
  metrics: string[];
  groupBy: "campaign" | "client" | "vertical" | "platform";
  sections: {
    kpiSummary: boolean;
    campaigns: boolean;
    phoneNumbers: boolean;
    platforms: boolean;
    creatives: boolean;
  };
  filters: {
    vertical?: string;
    status?: string;
    clientId?: number;
    account?: string;
    platform?: string;
  };
};
