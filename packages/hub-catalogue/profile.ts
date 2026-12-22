// The project profile: five questions about the project, asked once for the
// whole Hub. Every pack has one rule on their answers (`on` in its spec), and
// the build copies the questions and the rule into the pack
// (hub.concern.scope), so whoever reads a pack can say whether it is on. The
// answers are kept in the model's check.json (`profile`). ADR The Hub holds
// best practices, switched on by a project profile.

import type { ScopeQuestion } from '@radical/common/concernScope'
export { PROFILE_GROUP } from '@radical/common/concernScope'

export const PROFILE: ScopeQuestion[] = [
  {
    key: 'SIZE', title: 'Size', label: 'How large is the project?', default: 'small',
    options: [
      { value: 'prototype', label: 'a prototype', description: 'A trial or a demo, thrown away or rewritten later.', others: 'anything but a prototype' },
      { value: 'small', label: 'one or two people', description: 'One or two people build it and know all of it.' },
      { value: 'team', label: 'one team', description: 'A team builds it, and people join and leave.' },
      { value: 'teams', label: 'several teams', description: 'Several teams change it at the same time.' },
    ],
  },
  {
    key: 'USERS', title: 'Users', label: 'Who uses it?', default: 'staff',
    options: [
      { value: 'makers', label: 'only the people who build it', description: 'Nobody else signs in or depends on it.', others: 'anyone but the people who build it' },
      { value: 'staff', label: 'people in the organisation', description: 'Staff use it, from inside or signed in.' },
      { value: 'public', label: 'customers or anyone', description: 'People from outside the organisation use it.' },
    ],
  },
  {
    key: 'DATA', title: 'Data about people', label: 'What does it keep about people?', default: 'none',
    options: [
      { value: 'none', label: 'nothing', description: 'At most the names its own staff sign in with.', others: 'any' },
      { value: 'personal', label: 'ordinary personal data', description: 'Names, addresses, phone numbers, orders.' },
      { value: 'sensitive', label: 'sensitive data', description: 'Health, money, children, or anything a leak of which does people real harm.' },
    ],
  },
  {
    key: 'API', title: 'Outside API', label: 'Does anyone outside call its API?', default: 'no',
    options: [
      { value: 'no', label: 'no', description: 'Only its own pages and apps call it.' },
      { value: 'yes', label: 'yes', description: 'Partners, customers or other teams build on it.' },
    ],
  },
  {
    key: 'DOWNTIME', title: 'Downtime', label: 'How soon must it be back when it stops?', default: 'day',
    options: [
      { value: 'day', label: 'within a day', description: 'People wait or work around it.', others: 'less than a day' },
      { value: 'hours', label: 'within hours', description: 'People cannot do their work or buy.' },
      { value: 'hour', label: 'within an hour', description: 'Safety, a contract or a lot of money is at stake.' },
    ],
  },
]
