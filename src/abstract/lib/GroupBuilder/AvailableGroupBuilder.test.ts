import { addDays, addHours, addMinutes, subDays, subHours, subMinutes } from 'date-fns';
import { vi } from 'vitest';

import { Entity, EventEntity } from './activityGroups.types';
import { AvailableGroupEvaluator } from './AvailableGroupEvaluator';
import { GroupsBuildContext } from './GroupUtility';
import { ActivityType } from './types';

import { ActivityPipelineType, GroupProgressState } from '~/abstract/lib';
import { AvailabilityLabelType, EventAvailability, PeriodicityType } from '~/entities/event';
import { HourMinute } from '~/shared/utils';
import { mockEvent } from '~/test/utils/mock';

const getProgress = (startAt: Date, endAt: Date | null) => {
  const result: GroupProgressState = {
    'test-entity-id-1/test-event-id-1': {
      type: ActivityPipelineType.Regular,
      startAt: startAt.getTime(),
      endAt: endAt ? endAt.getTime() : null,
      submitId: 'test-key',
      context: {
        summaryData: {},
      },
      event: mockEvent,
    },
  };
  return result;
};

const getEmptyProgress = () => {
  const result: GroupProgressState = {};
  return result;
};

const getActivity = (): Entity => {
  const result: Entity = {
    description: 'test-description-1',
    id: 'test-entity-id-1',
    name: 'test-entity-name-1',
    pipelineType: ActivityPipelineType.Regular,
    isHidden: false,
    order: 0,
    type: ActivityType.NotDefined,
    image: null,
    autoAssign: true,
  };
  return result;
};

const TimeFrom = { hours: 12, minutes: 30 };

const TimeTo: HourMinute = { hours: 10, minutes: 15 };

const getScheduledSection = (): EventAvailability => {
  const result: EventAvailability = {
    availabilityType: AvailabilityLabelType.ScheduledAccess,
    oneTimeCompletion: false,
    periodicityType: PeriodicityType.Daily,
    allowAccessBeforeFromTime: false,
    endDate: null,
    startDate: null,
    timeFrom: TimeFrom,
    timeTo: TimeTo,
  };
  return result;
};

const getScheduledEventEntity = (settings: {
  startDate: Date;
  endDate: Date;
  scheduledAtDay: Date;
}): EventEntity => {
  const { startDate, endDate, scheduledAtDay } = settings;

  const section = getScheduledSection();

  const scheduledAt = new Date(scheduledAtDay);

  if (section.timeFrom === null) {
    throw new Error('[getScheduledEventEntity]: timeFrom is null');
  }

  scheduledAt.setHours(section.timeFrom.hours);
  scheduledAt.setMinutes(section.timeFrom.minutes);

  const result: EventEntity = {
    entity: getActivity(),
    event: {
      availability: {
        ...section,
        startDate,
        endDate,
      },
      entityId: 'test-id-1',
      id: 'test-event-id-1',
      notificationSettings: {
        notifications: [],
      },
      scheduledAt,
      selectedDate: null,
      timers: {
        idleTimer: null,
        timer: null,
      },
    },
    targetSubject: null,
  };

  return result;
};

const mockGetNow = (evaluator: AvailableGroupEvaluator, mockedNowDate: Date) => {
  //@ts-expect-error - private method
  evaluator.utility.getNow = vi.fn(() => new Date(mockedNowDate));
};

const buildDateTime = (startAt: Date, time: HourMinute): Date => {
  const result = new Date(startAt);
  result.setHours(time.hours);
  result.setMinutes(time.minutes);
  return result;
};

const getFridayInSeptember = () => new Date(2023, 8, 1);

describe('AvailableGroupEvaluator cross-day tests when access before start time is OFF', () => {
  describe('Should not return item when now is 1 minute earlier than TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeFrom);
    now = subMinutes(now, 1);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should return item when now is equal to TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    const now = buildDateTime(startAt, TimeFrom);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is 10 minute later than TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeFrom);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should not return item when now is 10 minute later than TimeFrom and entity is completed after TimeFrom', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(startAt, TimeFrom);

    const progress: GroupProgressState = getProgress(addMinutes(now, 5), addMinutes(now, 6));

    now = addMinutes(now, 10);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should return item when now is 10 minute later than TimeFrom and entity is completed before TimeFrom', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(startAt, TimeFrom);

    const progress: GroupProgressState = getProgress(subMinutes(now, 6), subMinutes(now, 5));

    now = addMinutes(now, 10);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is 1 minute earlier than TimeTo in next day (Sat)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(addDays(startAt, 1), TimeTo);
    now = subMinutes(now, 1);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should not return item when now is 1 minute earlier than TimeTo in next day (Sat) and entity completed in Sat interval', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(addDays(startAt, 1), TimeTo);

    const progress: GroupProgressState = getProgress(subMinutes(now, 10), subMinutes(now, 5));

    now = subMinutes(now, 1);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is 1 minute earlier than TimeTo in next day (Sat) and entity completed in Fri interval', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(addDays(startAt, 1), TimeTo);

    const progressAnchorDate = buildDateTime(startAt, TimeFrom);

    const progress: GroupProgressState = getProgress(
      addMinutes(progressAnchorDate, 10),
      addMinutes(progressAnchorDate, 15),
    );

    now = subMinutes(now, 1);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is equal to TimeTo in next day', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    const now = buildDateTime(addDays(startAt, 1), TimeTo);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is 10 minutes later than TimeTo today (Fri)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeTo);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test is today Friday', () => {
      expect(now.getDay()).toEqual(5);
    });

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should return item when now is 10 minutes later or earlier than TimeTo today (Mon) and type is Weekdays', () => {
    let startAt = getFridayInSeptember();
    startAt = subDays(startAt, 4); // Mon

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    it('Test Weekdays when now is later', () => {
      let now = buildDateTime(startAt, TimeTo);
      now = addMinutes(now, 10);
      mockGetNow(evaluator, now);

      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays when now is earlier', () => {
      let now = buildDateTime(startAt, TimeTo);
      now = subMinutes(now, 10);
      mockGetNow(evaluator, now);

      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe("Should or shouldn't return item when now is 1 minute earlier than TimeTo today (Fri)", () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeTo);
    now = subMinutes(now, 1);
    mockGetNow(evaluator, now);

    it('Test is today Friday', () => {
      expect(now.getDay()).toEqual(5);
    });

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should not return item when now is equal to TimeTo today (Fri)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeTo);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test is today Friday', () => {
      expect(now.getDay()).toEqual(5);
    });

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is 10 minutes later than TimeTo in next day', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(addDays(startAt, 1), TimeTo);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });
});

describe('AvailableGroupEvaluator cross-day tests when access before start time is ON', () => {
  describe('Should return item when now is start of day', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    const now = buildDateTime(startAt, { hours: 0, minutes: 0 });
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is 1 minute earlier than TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeFrom);
    now = subMinutes(now, 1);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is equal to TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    const now = buildDateTime(startAt, TimeFrom);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is 10 minute later than TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeFrom);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should not return item when now is 10 minute later than TimeFrom and entity is completed in interval later than TimeFrom', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(startAt, TimeFrom);

    const progress: GroupProgressState = getProgress(addMinutes(now, 5), addMinutes(now, 6));

    now = addMinutes(now, 10);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is 10 minute later than TimeFrom and entity is completed in interval earlier than TimeFrom', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(startAt, TimeFrom);

    const progress: GroupProgressState = getProgress(subHours(now, 6), subHours(now, 5));

    now = addMinutes(now, 10);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should return item when now is 1 minute earlier than TimeTo in next day (Sat)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(addDays(startAt, 1), TimeTo);
    now = subMinutes(now, 1);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should not return item when now is 1 minute earlier than TimeTo in next day (Sat) and entity completed in Sat interval', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(addDays(startAt, 1), TimeTo);

    const progress: GroupProgressState = getProgress(subMinutes(now, 10), subMinutes(now, 5));

    now = subMinutes(now, 1);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is 1 minute earlier than TimeTo in next day (Sat) and entity completed in Fri interval after TimeFrom', () => {
    const startAt = getFridayInSeptember();

    const progressAnchorDate = buildDateTime(startAt, TimeFrom);

    const progress: GroupProgressState = getProgress(
      addMinutes(progressAnchorDate, 10),
      addMinutes(progressAnchorDate, 15),
    );

    let now = buildDateTime(addDays(startAt, 1), TimeTo);
    now = subMinutes(now, 1);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is 1 minute earlier than TimeTo in next day (Sat) and entity completed in Fri interval before TimeFrom', () => {
    const startAt = getFridayInSeptember();

    let now = buildDateTime(addDays(startAt, 1), TimeTo);

    const progress: GroupProgressState = getProgress(addHours(startAt, 1), addHours(startAt, 2));

    now = subMinutes(now, 1);

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should not return item when now is equal to TimeTo in next day', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    const now = buildDateTime(addDays(startAt, 1), TimeTo);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('Should return item when now is 10 minutes later than TimeTo today (Fri)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeTo);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test is today Friday', () => {
      expect(now.getDay()).toEqual(5);
    });

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is 1 minute earlier than TimeTo today (Fri)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeTo);
    now = subMinutes(now, 1);
    mockGetNow(evaluator, now);

    it('Test is today Friday', () => {
      expect(now.getDay()).toEqual(5);
    });

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should return item when now is equal to TimeTo today (Fri)', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(startAt, TimeTo);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test is today Friday', () => {
      expect(now.getDay()).toEqual(5);
    });

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });
  });

  describe('Should not return item when now is 10 minutes later than TimeTo in next day', () => {
    const startAt = getFridayInSeptember();

    const progress: GroupProgressState = getEmptyProgress();

    const input: GroupsBuildContext = {
      allAppletActivities: [],
      progress,
    };

    const eventEntity: EventEntity = getScheduledEventEntity({
      scheduledAtDay: startAt,
      startDate: subDays(startAt, 2),
      endDate: addDays(startAt, 2),
    });
    eventEntity.event.availability.allowAccessBeforeFromTime = true;

    const evaluator = new AvailableGroupEvaluator(input);

    let now = buildDateTime(addDays(startAt, 1), TimeTo);
    now = addMinutes(now, 10);
    mockGetNow(evaluator, now);

    it('Test Once', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Once;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    // A daily event opens a new occurrence every day, and with early access
    // Saturday's occurrence has been open since 00:00. This row used to expect
    // [] only because the fixture pins scheduledAt to Friday, which production
    // never does for a daily event on a Saturday (the same row on the mobile
    // app was measured on the old evaluator: scheduledAt Friday -> [],
    // Saturday -> available).
    it('Test Daily', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Daily;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([eventEntity]);
    });

    it('Test Weekly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Monthly', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Monthly;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });

    it('Test Weekdays', () => {
      eventEntity.event.availability.periodicityType = PeriodicityType.Weekdays;
      const result = evaluator.evaluate([eventEntity]);
      expect(result).toEqual([]);
    });
  });

  describe('AvailableGroupEvaluator when startDate equals scheduled day and now is before TimeFrom and allowAccessBeforeFromTime is true', () => {
    const startAt = getFridayInSeptember();
    let now = buildDateTime(startAt, TimeFrom);
    now = subMinutes(now, 1);

    it.each([
      PeriodicityType.Once,
      PeriodicityType.Daily,
      PeriodicityType.Weekly,
      PeriodicityType.Monthly,
      PeriodicityType.Weekdays,
    ] as const)('Test %s', (periodicity: PeriodicityType) => {
      const input: GroupsBuildContext = {
        allAppletActivities: [],
        progress: getEmptyProgress(),
      };
      const eventEntity = getScheduledEventEntity({
        scheduledAtDay: startAt,
        startDate: startAt,
        endDate: addDays(startAt, 2),
      });
      eventEntity.event.availability.periodicityType = periodicity;
      eventEntity.event.availability.allowAccessBeforeFromTime = true;

      const evaluator = new AvailableGroupEvaluator(input);
      mockGetNow(evaluator, now);

      expect(evaluator.evaluate([eventEntity])).toEqual([eventEntity]);
    });
  });

  describe('AvailableGroupEvaluator when startDate equals scheduled day and now is before TimeFrom and allowAccessBeforeFromTime is false', () => {
    const startAt = getFridayInSeptember();
    let now = buildDateTime(startAt, TimeFrom);
    now = subMinutes(now, 1);

    it.each([
      PeriodicityType.Once,
      PeriodicityType.Daily,
      PeriodicityType.Weekly,
      PeriodicityType.Monthly,
      PeriodicityType.Weekdays,
    ] as const)('Test %s', (periodicity: PeriodicityType) => {
      const input: GroupsBuildContext = {
        allAppletActivities: [],
        progress: getEmptyProgress(),
      };
      const eventEntity = getScheduledEventEntity({
        scheduledAtDay: startAt,
        startDate: startAt,
        endDate: addDays(startAt, 2),
      });
      eventEntity.event.availability.periodicityType = periodicity;
      eventEntity.event.availability.allowAccessBeforeFromTime = false;

      const evaluator = new AvailableGroupEvaluator(input);
      mockGetNow(evaluator, now);

      expect(evaluator.evaluate([eventEntity])).toEqual([]);
    });
  });
});
