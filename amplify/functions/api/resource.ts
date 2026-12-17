import { defineFunction } from '@aws-amplify/backend';

export const apiHandler = defineFunction({
  name: 'secret-santa-api',
  entry: './handler.ts',
  resourceGroupName: 'api',
  runtime: 20,
  memoryMB: 256,
  timeoutSeconds: 15,
  logging: {
    format: 'json',
    level: 'info',
    retention: '1 week',
  },
});
