/* ==========================================================================
   Centralized Event Timeline Configuration (Asia/Kolkata · IST)
   ========================================================================== */

export const EVENT_TIMEZONE = 'Asia/Kolkata';
export const EVENT_TIMEZONE_LABEL = 'IST (Asia/Kolkata)';

/**
 * Replace `startIso` and `endIso` with verified ISO-8601 strings including
 * explicit +05:30 offset (e.g., "2027-02-14T09:00:00+05:30") once confirmed.
 * Leave `null` while unconfirmed so the UI displays "To be announced" and
 * never marks unverified milestones as ongoing.
 */
export const EVENT_TIMELINE = [
  {
    id: 'phase-01-registration',
    phaseNumber: '01',
    phaseTitle: 'Registration',
    title: 'Registration Opens & Closes',
    description:
      'Participant registration, track preference submission, and initial squad applications.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'Online Portal',
    notes: 'Proposed schedule milestone — dates subject to organizer confirmation.'
  },
  {
    id: 'phase-02-preparation',
    phaseNumber: '02',
    phaseTitle: 'Preparation',
    title: 'Team Confirmation & Onboarding',
    description:
      'Final team verification, participant onboarding, and challenge briefing materials.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'To be announced',
    notes: 'Problem statement release details will be published prior to launch.'
  },
  {
    id: 'phase-03-kickoff',
    phaseNumber: '03',
    phaseTitle: 'Hackathon Begins',
    title: 'Opening Ceremony & Hacking Start',
    description:
      'Opening briefing, track orientation, and official launch of the build window.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'To be announced',
    notes: '48-hour sprint window begins upon official kickoff announcement.'
  },
  {
    id: 'phase-04-development',
    phaseNumber: '04',
    phaseTitle: 'Development',
    title: 'Mentorship & Progress Checkpoints',
    description:
      'Guided scientific mentorship office hours, simulation validation, and midpoint check-ins.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'To be announced',
    notes: 'Workshops and mentor slots will be posted once confirmed.'
  },
  {
    id: 'phase-05-submission',
    phaseNumber: '05',
    phaseTitle: 'Submission',
    title: 'Project Submission & Deck Prep',
    description:
      'Final repository freeze, reproducible artifact upload, and demonstration preparation.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'Submission Platform',
    notes: 'Exact cutoff timestamp will be enforced in IST (Asia/Kolkata).'
  },
  {
    id: 'phase-06-evaluation',
    phaseNumber: '06',
    phaseTitle: 'Evaluation',
    title: 'Demonstrations & Jury Review',
    description:
      'Live project demonstrations and technical review with physics and AI evaluators.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'To be announced',
    notes: 'Finalist demonstration slots will be assigned after submission close.'
  },
  {
    id: 'phase-07-closing',
    phaseNumber: '07',
    phaseTitle: 'Closing',
    title: 'Winner Announcements & Awards',
    description:
      'Track winners, special award recognitions, and closing ceremony.',
    startIso: null,
    endIso: null,
    displayTime: 'To be announced',
    venue: 'To be announced',
    notes: 'Awards and fellowship follow-up instructions shared at closing.'
  }
];

export function computeMilestoneStatus(item, now = new Date()) {
  if (!item.startIso) {
    return { key: 'tba', label: 'To be announced' };
  }

  const start = new Date(item.startIso);
  if (Number.isNaN(start.getTime())) {
    return { key: 'tba', label: 'To be announced' };
  }

  const end = item.endIso ? new Date(item.endIso) : null;
  const validEnd = end && !Number.isNaN(end.getTime()) ? end : null;

  if (now < start) {
    return { key: 'upcoming', label: 'Upcoming' };
  }
  if (validEnd && now <= validEnd) {
    return { key: 'ongoing', label: 'Ongoing' };
  }
  if (!validEnd && now.toDateString() === start.toDateString()) {
    return { key: 'ongoing', label: 'Ongoing' };
  }
  return { key: 'completed', label: 'Completed' };
}

export function formatEventWindow(item, timezone = EVENT_TIMEZONE) {
  if (!item.startIso) {
    return item.displayTime || 'To be announced';
  }
  const start = new Date(item.startIso);
  if (Number.isNaN(start.getTime())) {
    return 'To be announced';
  }

  const fmtDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const fmtTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const startText = `${fmtDate.format(start)} · ${fmtTime.format(start)}`;
  if (!item.endIso) return `${startText} IST`;

  const end = new Date(item.endIso);
  if (Number.isNaN(end.getTime())) return `${startText} IST`;

  const sameDay = fmtDate.format(start) === fmtDate.format(end);
  if (sameDay) {
    return `${startText} – ${fmtTime.format(end)} IST`;
  }
  return `${startText} → ${fmtDate.format(end)} · ${fmtTime.format(end)} IST`;
}
