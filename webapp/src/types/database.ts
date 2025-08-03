export const RANDOMNESS = {
  deterministic: 'deterministic',
  random: 'random',
  highlyRandom :'highly_random',
}

export type DatabaseMeta = {
  pageIndex: number;
  pageSize: number;
  total: number;
  totalRuns: number;
}

export type DatabaseRow = {
  key: string;
  value: string;
}

export type DatabaseRequest = {
  _id: string;
  name: string;
  model: string;
  available?: boolean;
  modelParameters?: Record<string, any>;
  openToPublic?: boolean;
  rows?: DatabaseRow[];
  randomness?: typeof RANDOMNESS[keyof typeof RANDOMNESS];
  isBusy?: boolean;
  error?: string;
}

export type DatabaseResponse = DatabaseRequest & {
  timesRan: number;
  createdAt: string;
  updatedAt: string;
  lastAccessedAt: string;
  quota: number;
  interpolate?: boolean;
  isCreatingNewData?: boolean;
}

export type DatabaseRowsRequest = {
  id: string;
  rows: DatabaseRow[];
}

export type DatabaseRowsRespond = {
  success: boolean;
}

export type DatabaseRowsDeletionRequest = {
  id: string;
  keys: string[];
}

export type DatabaseRowsDeletionRespond = {
  success: boolean;
}

export type DatabaseQueryReq = {
  id: string;
  query: string;
  stream: boolean
}

export type RequestHistory = {
  _id: string;
  databaseId: string;
  query: string;
  response?: string;
  error?: string;
  createdAt?: string;
  stream?: boolean;
}
