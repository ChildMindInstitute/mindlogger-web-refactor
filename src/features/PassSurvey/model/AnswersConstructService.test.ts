import { getUnixTime } from 'date-fns';

import AnswersConstructService from './AnswersConstructService';

import { ScheduleEventDto } from '~/shared/api';

const event = (
  overrides: Partial<ScheduleEventDto['availability']> = {},
  availabilityType = 'ScheduledAccess',
): ScheduleEventDto => ({
  id: 'e1',
  entityId: 'a1',
  availabilityType,
  selectedDate: null,
  timers: { timer: null, idleTimer: null },
  availability: {
    oneTimeCompletion: false,
    periodicityType: 'DAILY',
    timeFrom: { hours: 9, minutes: 0 },
    timeTo: { hours: 17, minutes: 0 },
    allowAccessBeforeFromTime: false,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    ...overrides,
  },
});

const scheduledTime = (dto: ScheduleEventDto): number | null => {
  const service = new AnswersConstructService({
    event: dto,
    activityId: 'a1',
    appletId: 'applet',
    appletVersion: '1.0.0',
    flow: null,
    flowId: null,
    encryption: null as never,
    groupProgress: null as never,
    items: [],
    userEvents: [],
    publicAppletKey: null,
  });

  return service['getEventScheduledTime']();
};

describe('AnswersConstructService: scheduledTime is the open of the answer occurrence', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is today's open inside a daily window, also when the open is on the hour", () => {
    // Before the schedule-model change this was null, because the minute is 0.
    vi.useFakeTimers().setSystemTime(new Date(2026, 11, 5, 12, 0));

    expect(scheduledTime(event())).toEqual(getUnixTime(new Date(2026, 11, 5, 9, 0)));
  });

  it("is yesterday's open after midnight in an overnight window", () => {
    vi.useFakeTimers().setSystemTime(new Date(2026, 11, 5, 2, 0));
    const overnight = event({
      timeFrom: { hours: 22, minutes: 30 },
      timeTo: { hours: 6, minutes: 0 },
    });

    expect(scheduledTime(overnight)).toEqual(getUnixTime(new Date(2026, 11, 4, 22, 30)));
  });

  it("is the most recent open for a submit that lands after the window closed, not the period's start", () => {
    // Before the change this was the period's startDate at timeFrom (Dec 1 09:30).
    vi.useFakeTimers().setSystemTime(new Date(2026, 11, 5, 10, 30));
    const short = event({
      timeFrom: { hours: 9, minutes: 30 },
      timeTo: { hours: 10, minutes: 15 },
    });

    expect(scheduledTime(short)).toEqual(getUnixTime(new Date(2026, 11, 5, 9, 30)));
  });

  it('is the open of the day a multi-day window opened', () => {
    vi.useFakeTimers().setSystemTime(new Date(2026, 11, 3, 12, 0));
    const long = event({
      periodicityType: 'ONCE',
      timeFrom: { hours: 9, minutes: 15 },
      timeTo: { hours: 17, minutes: 0 },
      lengthDays: 4,
      startDate: null,
      endDate: null,
    });
    long.selectedDate = '2026-12-01';

    expect(scheduledTime(long)).toEqual(getUnixTime(new Date(2026, 11, 1, 9, 15)));
  });

  it('is null for an always-available event', () => {
    vi.useFakeTimers().setSystemTime(new Date(2026, 11, 5, 12, 0));
    const always = event(
      {
        periodicityType: 'ALWAYS',
        timeFrom: { hours: 9, minutes: 30 },
      },
      'AlwaysAvailable',
    );

    expect(scheduledTime(always)).toBeNull();
  });
});
