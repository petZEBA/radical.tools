import type { PackSpec } from '../../src/packSpec'
import { REACHED } from '../../triggers'

const spec: PackSpec = {
  id: 'concern-authentication',
  name: 'Authentication',
  group: 'security',
  concern: 'authentication',
  trigger: REACHED,
  applyTo: 'target',
  why: 'people or other systems reach it, so how they prove who they are has to be decided.',
  on: [
    { USERS: ['staff'] },
    // A public site that keeps nothing about people has nobody to sign in.
    { USERS: ['public'], DATA: ['personal', 'sensitive'] },
    { API: ['yes'] },
  ],
  practice: 'Everyone who calls the system, person or program, proves who they are first. People sign in with {{SIGN_IN}}. What is open without it is on a short, explicit list.',
  words: ['sign-in', 'login', 'password', 'OAuth', 'OpenID Connect', 'OIDC', 'SSO', 'MFA', 'two-factor', 'session', '401'],
  because: 'Most missing checks are forgotten ones. With a list of what is open, a forgotten operation is closed.',
  costs: 'Every new public page or operation has to be put on the list on purpose.',
  questions: [
    {
      key: 'SIGN_IN',
      title: 'Sign-in',
      label: 'How do people sign in?',
      default: 'provider',
      options: [
        {
          value: 'provider',
          label: 'an identity provider, over OpenID Connect',
          description: 'The usual choice: passwords, second factors and recovery are not yours to build.',
        },
        {
          value: 'own',
          label: 'our own accounts, whose passwords are stored only as Argon2id hashes',
          description: 'No provider fits, and you are ready to run accounts, recovery and second factors.',
        },
      ],
    },
    {
      key: 'RISKY',
      title: 'Second factor',
      label: 'Which operations need a second factor?',
      default: 'changing permissions, exporting data and payouts',
    },
  ],
  rules: [
    {
      id: 'closed',
      label: 'Closed by default',
      rule: 'A call without a valid credential gets a 401, unless the operation is on the public list.',
      measured: 'A test calls every operation the system has, not a sample, with no credential, an expired one and a revoked one.',
      tested: true,
      characteristic: 'security',
    },
    {
      id: 'sessions',
      label: 'Sessions end',
      rule: 'A session ends after 30 minutes without use, and within 60 seconds of signing out or being revoked.',
      measured: 'A test signs in, lets the time pass or signs out, and calls again on every instance.',
      tested: true,
      characteristic: 'security',
    },
    {
      id: 'second-factor',
      label: 'Risky operations ask again',
      rule: 'These run only when a second factor was confirmed in the last 5 minutes: {{RISKY}}.',
      measured: 'A test calls each of them with a session whose second factor is older, and expects a refusal.',
      tested: true,
      characteristic: 'security',
    },
  ],
  sources: [
    { title: 'OWASP ASVS: Authentication and Session Management', url: 'https://asvs.owasp.org/' },
    { title: 'NIST SP 800-63B', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html' },
  ],
}

export default spec
