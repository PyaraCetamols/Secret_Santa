import { Amplify } from 'aws-amplify';

type AmplifyOutputsShape = {
  auth?: {
    aws_region?: string;
    user_pool_id?: string;
    user_pool_client_id?: string;
    identity_pool_id?: string;
  };
  custom?: {
    apiEndpoint?: string;
    region?: string;
  };
};

// Optional eager load of amplify_outputs.json (present after `npx ampx sandbox`).
// Using import.meta.glob keeps builds and typechecks green before sandbox deployment.
const outputModules = import.meta.glob<{ default?: AmplifyOutputsShape } & AmplifyOutputsShape>(
  '/amplify_outputs.json',
  { eager: true }
);

function loadOutputs(): AmplifyOutputsShape | null {
  const mod = outputModules['/amplify_outputs.json'];
  if (!mod) return null;
  return mod.default ?? mod;
}

const outputs = loadOutputs();
const envUseMocks = import.meta.env.VITE_USE_MOCKS === 'true';

const envUserPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID as string | undefined;
const envUserPoolClientId = import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID as string | undefined;
const envApiEndpoint = import.meta.env.VITE_API_ENDPOINT as string | undefined;

const resolvedApiEndpoint = (envApiEndpoint || outputs?.custom?.apiEndpoint || '').replace(
  /\/+$/,
  ''
);

const hasCognitoOutputs = Boolean(
  outputs?.auth?.user_pool_id && outputs?.auth?.user_pool_client_id
);
const hasEnvCognito = Boolean(envUserPoolId && envUserPoolClientId);

let configured = false;

export function ensureAmplifyConfigured(): void {
  if (configured || envUseMocks) return;

  if (hasCognitoOutputs && outputs) {
    Amplify.configure(outputs as Parameters<typeof Amplify.configure>[0]);
    configured = true;
    return;
  }

  if (hasEnvCognito && envUserPoolId && envUserPoolClientId) {
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: envUserPoolId,
          userPoolClientId: envUserPoolClientId,
          loginWith: {
            email: true,
          },
        },
      },
    });
    configured = true;
  }
}

export function isRealBackendEnabled(): boolean {
  if (envUseMocks) return false;
  return Boolean((hasCognitoOutputs || hasEnvCognito) && resolvedApiEndpoint);
}

export function getApiEndpoint(): string {
  if (!resolvedApiEndpoint) {
    throw new Error(
      'API endpoint is not configured. Run `npx ampx sandbox` to generate amplify_outputs.json or set VITE_API_ENDPOINT.'
    );
  }
  return resolvedApiEndpoint;
}

ensureAmplifyConfigured();
