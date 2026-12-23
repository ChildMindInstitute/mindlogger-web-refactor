import { EventEntity } from './activityGroups.types';
import { GroupUtility, GroupsBuildContext } from './GroupUtility';

import { IEvaluator } from '~/abstract/lib';
import { AvailabilityLabelType } from '~/entities/event';

export class AvailableGroupEvaluator implements IEvaluator<EventEntity> {
  private utility: GroupUtility;

  constructor(inputParams: GroupsBuildContext) {
    this.utility = new GroupUtility(inputParams);
  }

  private isValidForAlwaysAvailable(eventEntity: EventEntity): boolean {
    const { event } = eventEntity;

    const isOneTimeCompletion = event.availability.oneTimeCompletion;

    const progressRecord = this.utility.getProgressRecord(eventEntity);

    const isNeverCompleted = !progressRecord;

    return (isOneTimeCompletion && isNeverCompleted) || !isOneTimeCompletion;
  }

  public evaluate(eventsEntities: Array<EventEntity>): Array<EventEntity> {
    const notInProgress = eventsEntities.filter((x) => !this.utility.isInProgress(x));

    const result: Array<EventEntity> = [];

    // An event is available when one of its occurrences is live now and that
    // occurrence has not been completed. Occurrences carry their own dates,
    // times, length and the end-date clip.
    for (const eventEntity of notInProgress) {
      const { availabilityType } = eventEntity.event.availability;

      if (availabilityType === AvailabilityLabelType.AlwaysAvailable) {
        if (
          this.utility.getLiveOccurrences(eventEntity.event).length > 0 &&
          this.isValidForAlwaysAvailable(eventEntity)
        ) {
          result.push(eventEntity);
        }
        continue;
      }

      if (
        availabilityType === AvailabilityLabelType.ScheduledAccess &&
        this.utility.getAvailableOccurrence(eventEntity)
      ) {
        result.push(eventEntity);
      }
    }

    return result;
  }
}
