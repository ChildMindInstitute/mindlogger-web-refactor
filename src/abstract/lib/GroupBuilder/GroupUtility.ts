import { addDays, addYears, isEqual, startOfDay, subDays, subSeconds, subYears } from 'date-fns';

import { Activity, EventEntity } from './activityGroups.types';

import { GroupProgress, GroupProgressState, getProgressId } from '~/abstract/lib';
import { AvailabilityLabelType, ScheduleEvent } from '~/entities/event';
import {
  latestLiveOccurrence,
  listOccurrences,
  nextOccurrence,
  Occurrence,
  toOccurrenceRule,
} from '~/entities/event/model/operations/occurrences';
import { MINUTES_IN_HOUR, MS_IN_MINUTE } from '~/shared/constants';
import { DatesFromTo, HourMinute, getMsFromHours, getMsFromMinutes } from '~/shared/utils';

const ManyYears = 100;

export type GroupsBuildContext = {
  allAppletActivities: Activity[];
  progress: GroupProgressState;
};

export class GroupUtility {
  protected progress: GroupProgressState;

  protected _activities: Activity[];

  constructor(inputParams: GroupsBuildContext) {
    this.progress = inputParams.progress;
    this._activities = inputParams.allAppletActivities;
  }

  private getStartedAt(eventActivity: EventEntity): Date {
    const record = this.getProgressRecord(eventActivity);

    if (record === null) {
      throw new Error('[getStartedAt] Progress record is null');
    }

    if (record.startAt === null) {
      throw new Error('[getStartedAt] Progress record startAt is null');
    }

    return new Date(record.startAt);
  }

  public get activities(): Activity[] {
    return this._activities;
  }

  public getNow = () => new Date();

  public getToday = () => startOfDay(this.getNow());

  public getYesterday = () => subDays(this.getToday(), 1);

  public getEndOfDay = (date: Date = this.getToday()) => subSeconds(addDays(date, 1), 1);

  public getTomorrow = () => addDays(this.getToday(), 1);

  public isToday(date: Date | null | undefined): boolean {
    if (!date) {
      return false;
    }
    return isEqual(this.getToday(), startOfDay(date));
  }

  public isYesterday(date: Date | null | undefined): boolean {
    if (!date) {
      return false;
    }
    return isEqual(this.getYesterday(), startOfDay(date));
  }

  public getProgressRecord(eventEntity: EventEntity): GroupProgress | null {
    const record =
      this.progress[
        getProgressId(eventEntity.entity.id, eventEntity.event.id, eventEntity.targetSubject?.id)
      ];
    return record ?? null;
  }

  public getCompletedAt(eventEntity: EventEntity): Date | null {
    const progressRecord = this.getProgressRecord(eventEntity);

    return progressRecord?.endAt ? new Date(progressRecord.endAt) : null;
  }

  public isInProgress(eventEntity: EventEntity): boolean {
    const record = this.getProgressRecord(eventEntity);
    if (!record) {
      return false;
    }
    return !!record.startAt && !record.endAt;
  }

  public isInInterval(
    interval: Partial<DatesFromTo>,
    valueToCheck: Date | null,
    including: 'from' | 'to' | 'both' | 'none',
  ): boolean {
    if (!valueToCheck) {
      return false;
    }

    const deepPast = subYears(this.getToday(), ManyYears);
    const deepFuture = addYears(this.getToday(), ManyYears);

    const from = interval.from ?? deepPast;
    const to = interval.to ?? deepFuture;

    switch (including) {
      case 'both':
        return from <= valueToCheck && valueToCheck <= to;
      case 'from':
        return from <= valueToCheck && valueToCheck < to;
      case 'to':
        return from < valueToCheck && valueToCheck <= to;
      case 'none':
        return from < valueToCheck && valueToCheck < to;
    }
  }

  /**
   * Whether the event's occurrences close on a later day than they open. True
   * for an overnight window and for any window with lengthDays >= 1.
   */
  public isSpreadToNextDay(event: ScheduleEvent): boolean {
    return (
      event.availability.availabilityType === AvailabilityLabelType.ScheduledAccess &&
      (toOccurrenceRule(event).lengthDays ?? 0) >= 1
    );
  }

  private occurrencesLiveAt(event: ScheduleEvent, at: Date): Occurrence[] {
    return listOccurrences(toOccurrenceRule(event), at, new Date(at.getTime() + 1)).filter(
      (x) => x.accessFrom <= at && at < x.close,
    );
  }

  /** Occurrences a respondent could use right now, oldest first. */
  public getLiveOccurrences(event: ScheduleEvent): Occurrence[] {
    return this.occurrencesLiveAt(event, this.getNow());
  }

  /**
   * The live occurrence a respondent is working in: the newest one. A completion
   * counts against every occurrence live when it was made, so if any live
   * occurrence is still uncompleted, the newest one is.
   */
  public getLatestLiveOccurrence(event: ScheduleEvent): Occurrence | null {
    return latestLiveOccurrence(toOccurrenceRule(event), this.getNow());
  }

  /**
   * Whether the latest completion counts against this occurrence: it counts
   * against every occurrence that was live when it was made.
   */
  public isCompletedInOccurrence(eventEntity: EventEntity, occurrence: Occurrence): boolean {
    const completedAt = this.getCompletedAt(eventEntity);
    return !!completedAt && occurrence.accessFrom <= completedAt && completedAt < occurrence.close;
  }

  /** Whether the latest completion was made inside some occurrence. */
  public isCompletedInsideAnOccurrence(eventEntity: EventEntity): boolean {
    const completedAt = this.getCompletedAt(eventEntity);
    return !!completedAt && this.occurrencesLiveAt(eventEntity.event, completedAt).length > 0;
  }

  /** The oldest live occurrence the latest completion does not count against. */
  public getAvailableOccurrence(eventEntity: EventEntity): Occurrence | null {
    return (
      this.getLiveOccurrences(eventEntity.event).find(
        (x) => !this.isCompletedInOccurrence(eventEntity, x),
      ) ?? null
    );
  }

  /** The first occurrence that opens after now. */
  public getNextOccurrence(event: ScheduleEvent): Occurrence | null {
    return nextOccurrence(toOccurrenceRule(event), this.getNow());
  }

  public isInsideAvailabilityDatesInterval(event: ScheduleEvent, isAccessBeforeTimeFrom: boolean) {
    const { startDate, endDate, timeFrom } = event.availability;

    const now = this.getNow();

    // If the event can be accessed before the timeFrom, the timeFrom need not be included in the interval.
    const includeFromTime = startDate && timeFrom && !isAccessBeforeTimeFrom;

    const from = includeFromTime
      ? new Date(
          startDate.getFullYear(),
          startDate.getMonth(),
          startDate.getDate(),
          timeFrom.hours,
          timeFrom.minutes,
        )
      : (startDate ?? undefined);
    // The period ends at the end of endDate (the clip ruling), whatever timeTo is.
    const to = endDate ? this.getEndOfDay(endDate) : undefined;

    return this.isInInterval(
      {
        from,
        to,
      },
      now,
      'both',
    );
  }

  public isCompletedToday(eventEntity: EventEntity): boolean {
    const date = this.getCompletedAt(eventEntity);

    return !!date && this.isToday(date);
  }

  public getTimeToComplete(eventEntity: EventEntity): HourMinute | null {
    const { event } = eventEntity;
    const timer = event.timers.timer;

    if (timer === null) {
      throw new Error('[getTimeToComplete] Timer is null');
    }

    const startedTime = this.getStartedAt(eventEntity);

    const activityDuration: number = getMsFromHours(timer.hours) + getMsFromMinutes(timer.minutes);

    const alreadyElapsed: number = this.getNow().getTime() - startedTime.getTime();

    if (alreadyElapsed < activityDuration) {
      const left: number = activityDuration - alreadyElapsed;

      const hours = Math.floor(left / MS_IN_MINUTE / MINUTES_IN_HOUR);
      const minutes = Math.floor((left - getMsFromHours(hours)) / MS_IN_MINUTE);

      return { hours, minutes };
    } else {
      return null;
    }
  }
}
