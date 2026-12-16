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
    id: 'phase-01-registrations-open',
    phaseNumber: '01',
    phaseTitle: 'Registration',
    title: 'Registrations Open',
    description:
      'Participant registration opens across all four Astrathon challenge tracks.',
    startIso: '2026-12-20T00:00:00+05:30',
    endIso: null,
    dateOnly: true,
    displayTime: '20 Dec 2026',
    venue: 'Online Portal',
    notes: 'Exact opening hour to be announced.'
  },
  {
    id: 'phase-02-registrations-close',
    phaseNumber: '02',
    phaseTitle: 'Deadline',
    title: 'Registrations Close',
    description:
      'Final deadline for team registration and challenge track selection.',
    startIso: '2027-01-24T23:59:59+05:30',
    endIso: null,
    dateOnly: true,
    displayTime: '24 Jan 2027',
    venue: 'Online Portal',
    notes: 'Registration deadline enforced in IST (Asia/Kolkata).'
  },
  {
    id: 'phase-03-day-1',
    phaseNumber: '03',
    phaseTitle: 'Day 1',
    title: 'Day 1: Opening Ceremony and Hacking Begins',
    description:
      'Opening ceremony, problem brief walkthroughs, and official kickoff of the hackathon build window.',
    startIso: '2027-01-30T00:00:00+05:30',
    endIso: null,
    dateOnly: true,
    displayTime: '30 Jan 2027',
    venue: 'To be announced',
    notes: 'Detailed Day 1 schedule and session timings to be announced.'
  },
  {
    id: 'phase-04-day-2',
    phaseNumber: '04',
    phaseTitle: 'Day 2',
    title: 'Day 2: Final Demos, Judging and Awards',
    description:
      'Final project demonstrations, technical evaluation by the jury, and winner award announcements.',
    startIso: '2027-01-31T00:00:00+05:30',
    endIso: null,
    dateOnly: true,
    displayTime: '31 Jan 2027',
    venue: 'To be announced',
    notes: 'Final demonstration slots and award ceremony schedule to follow.'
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
  if (!item.startIso || item.dateOnly) {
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
