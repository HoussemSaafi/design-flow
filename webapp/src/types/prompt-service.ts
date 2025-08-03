export type PromptServiceRequest = {
  prompt: string;
  model: string;
  available?: boolean;
  modelParameters?: Record<string, any>;
  openToPublic?: boolean;
  language?: string;
  isBusy?: boolean;
  error?: string;
  name?: string;
  recording?: boolean;
}

export type PromptServiceResponse = PromptServiceRequest & {
  _id: string;
  timesRan: number;
  createdAt: string;
  updatedAt: string;
  lastAccessedAt: string;
  variableNames: string[];
  quota: number;
  stream: boolean;
}

export type PreviewResultRequest = {
  id: string;
  prompt: string;
  targetModel: string;
  previewResults: {
    type: string;
    after: string;
    before: string;
  };
  previewVariables: Record<string, string>;
  timeElapsed?: number;
  isBusy?: boolean;
}

export type RequestHistory = {
  _id: string;
  serviceId: string;
  query: string;
  requestIpAddress?: string;
  response?: string;
  error?: string;
  createdAt?: string;
  stream?: boolean;
}
