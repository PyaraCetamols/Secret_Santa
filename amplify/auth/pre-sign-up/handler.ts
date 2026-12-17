import type { PreSignUpTriggerHandler } from 'aws-lambda';

/**
 * Auto-confirms and auto-verifies email on Cognito sign-up so participants
 * can register and sign in immediately without an email OTP step.
 */
export const handler: PreSignUpTriggerHandler = async (event) => {
  event.response.autoConfirmUser = true;
  event.response.autoVerifyEmail = true;
  return event;
};
