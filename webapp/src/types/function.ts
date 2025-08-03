export type FunctionProject = {
  _id: string;
  uid?: string;
  name: string;
  description?: string;
  functions: Record<string, FunctionObject>;
  model: string;
  createdAt?: string;
}

export type FunctionObject = {
  name: string;
  description?: string;
  sourceCode: string;
  jsonSchema: Record<string, any>;
  exampleOutputs?: any[];
  model?: string;
  language?: string;
}

export type ChatGPTMessage = {
  content?: string;
  role: CHAT_GPT_ROLE;
  name?: string;
  function_call?: {
    arguments: string;
    name: string;
  }
}

export enum FunctionLanguage {
  Python = 'python',
  JavaScript = 'javascript',
  Go = 'go',
  Java = 'java',
  Rust = 'rust',
  C = 'c',
  Json = 'json',
}

export enum CHAT_GPT_ROLE {
  USER = 'user',
  SYSTEM = 'system',
  ASSISTANT = 'assistant',
  FUNCTION = 'function',
}
