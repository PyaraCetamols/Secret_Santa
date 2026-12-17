import { defineAuth } from '@aws-amplify/backend';
import { preSignUp } from './pre-sign-up/resource';

export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  userAttributes: {
    fullname: {
      required: true,
      mutable: true,
    },
    'custom:city': {
      dataType: 'String',
      mutable: true,
    },
  },
  triggers: {
    preSignUp,
  },
});
