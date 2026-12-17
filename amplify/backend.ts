import { defineBackend } from '@aws-amplify/backend';
import { RemovalPolicy, Duration, Stack } from 'aws-cdk-lib';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpJwtAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { auth } from './auth/resource';
import { preSignUp } from './auth/pre-sign-up/resource';
import { apiHandler } from './functions/api/resource';

const backend = defineBackend({
  auth,
  preSignUp,
  apiHandler,
});

// Match the frontend password policy (min 8 chars, at least one letter and one number)
backend.auth.resources.cfnResources.cfnUserPool.policies = {
  passwordPolicy: {
    minimumLength: 8,
    requireLowercase: true,
    requireUppercase: false,
    requireNumbers: true,
    requireSymbols: false,
  },
};

// Co-locate DynamoDB table and HTTP API inside the API Lambda stack to avoid
// any cross-stack circular dependencies with Lambda permissions and IAM grants.
const apiStack = Stack.of(backend.apiHandler.resources.lambda);

// AWS Free Tier DynamoDB single table:
// Permanent Free Tier includes 25 RCU + 25 WCU (Provisioned) and 25 GB storage.
// 5 RCU / 5 WCU stays comfortably inside the always-free allowance.
const table = new dynamodb.Table(apiStack, 'SecretSantaTable', {
  partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
  sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
  billingMode: dynamodb.BillingMode.PROVISIONED,
  readCapacity: 5,
  writeCapacity: 5,
  pointInTimeRecoverySpecification: {
    pointInTimeRecoveryEnabled: false,
  },
  removalPolicy: RemovalPolicy.DESTROY,
});

table.grantReadWriteData(backend.apiHandler.resources.lambda);
backend.apiHandler.addEnvironment('TABLE_NAME', table.tableName);

const userPool = backend.auth.resources.userPool;
const userPoolClient = backend.auth.resources.userPoolClient;

const jwtAuthorizer = new HttpJwtAuthorizer(
  'CognitoJwtAuthorizer',
  `https://cognito-idp.${apiStack.region}.amazonaws.com/${userPool.userPoolId}`,
  {
    jwtAudience: [userPoolClient.userPoolClientId],
  }
);

const httpApi = new apigwv2.HttpApi(apiStack, 'SecretSantaHttpApi', {
  apiName: 'secret-santa-sorted-api',
  corsPreflight: {
    allowOrigins: ['*'],
    allowMethods: [
      apigwv2.CorsHttpMethod.GET,
      apigwv2.CorsHttpMethod.POST,
      apigwv2.CorsHttpMethod.PATCH,
      apigwv2.CorsHttpMethod.PUT,
      apigwv2.CorsHttpMethod.DELETE,
      apigwv2.CorsHttpMethod.OPTIONS,
    ],
    allowHeaders: ['Authorization', 'Content-Type'],
    maxAge: Duration.days(1),
  },
});

const lambdaIntegration = new HttpLambdaIntegration(
  'SecretSantaLambdaIntegration',
  backend.apiHandler.resources.lambda,
  { scopePermissionToRoute: false }
);

// Public invite preview (for unauthenticated invite landing pages)
httpApi.addRoutes({
  path: '/public/invites/{inviteCode}',
  methods: [apigwv2.HttpMethod.GET],
  integration: lambdaIntegration,
});

// Authenticated routes protected by Cognito JWT Authorizer
const protectedRoutes: Array<{ path: string; methods: apigwv2.HttpMethod[] }> = [
  { path: '/me', methods: [apigwv2.HttpMethod.GET] },
  { path: '/invites/{inviteCode}', methods: [apigwv2.HttpMethod.GET] },
  { path: '/events', methods: [apigwv2.HttpMethod.GET, apigwv2.HttpMethod.POST] },
  { path: '/events/join', methods: [apigwv2.HttpMethod.POST] },
  { path: '/events/{eventId}', methods: [apigwv2.HttpMethod.GET, apigwv2.HttpMethod.PATCH] },
  { path: '/events/{eventId}/participants', methods: [apigwv2.HttpMethod.GET] },
  {
    path: '/events/{eventId}/participants/{participantId}',
    methods: [apigwv2.HttpMethod.DELETE],
  },
  { path: '/events/{eventId}/withdraw', methods: [apigwv2.HttpMethod.POST] },
  { path: '/events/{eventId}/restrictions/me', methods: [apigwv2.HttpMethod.GET] },
  { path: '/events/{eventId}/restrictions', methods: [apigwv2.HttpMethod.POST] },
  {
    path: '/events/{eventId}/restrictions/{restrictionId}',
    methods: [apigwv2.HttpMethod.DELETE],
  },
  { path: '/events/{eventId}/wishlist/me', methods: [apigwv2.HttpMethod.GET] },
  { path: '/events/{eventId}/wishlist/recipient', methods: [apigwv2.HttpMethod.GET] },
  { path: '/events/{eventId}/wishlist/items', methods: [apigwv2.HttpMethod.POST] },
  {
    path: '/events/{eventId}/wishlist/items/{itemId}',
    methods: [apigwv2.HttpMethod.PATCH, apigwv2.HttpMethod.DELETE],
  },
  { path: '/events/{eventId}/wishlist/reorder', methods: [apigwv2.HttpMethod.PUT] },
  { path: '/events/{eventId}/draw/status', methods: [apigwv2.HttpMethod.GET] },
  { path: '/events/{eventId}/draw', methods: [apigwv2.HttpMethod.POST] },
  { path: '/events/{eventId}/assignment/me', methods: [apigwv2.HttpMethod.GET] },
  { path: '/events/{eventId}/activity', methods: [apigwv2.HttpMethod.GET] },
  { path: '/notifications', methods: [apigwv2.HttpMethod.GET] },
  { path: '/notifications/read-all', methods: [apigwv2.HttpMethod.POST] },
  { path: '/notifications/{notificationId}/read', methods: [apigwv2.HttpMethod.PATCH] },
];

for (const route of protectedRoutes) {
  httpApi.addRoutes({
    path: route.path,
    methods: route.methods,
    integration: lambdaIntegration,
    authorizer: jwtAuthorizer,
  });
}

backend.addOutput({
  custom: {
    apiEndpoint: httpApi.apiEndpoint,
    region: apiStack.region,
  },
});
