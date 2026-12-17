import { defineFunction } from '@aws-amplify/backend';

export const preSignUp = defineFunction({
  name: 'pre-sign-up',
  entry: './handler.ts',
  resourceGroupName: 'auth',
  runtime: 20,
  memoryMB: 128,
  timeoutSeconds: 5,
  logging: {
    retention: '1 week',
  },
});
