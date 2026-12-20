import { EventEntity } from './activityGroups.types';
import { GroupUtility, GroupsBuildContext } from './GroupUtility';

import { IEvaluator } from '~/abstract/lib';
import { AvailabilityLabelType } from '~/entities/event';

export class ScheduledGroupEvaluator implements IEvaluator<EventEntity> {
  private utility: GroupUtility;

  constructor(inputParams: GroupsBuildContext) {
    this.utility = new GroupUtility(inputParams);
  }

  public evaluate(eventsEntities: Array<EventEntity>): Array<EventEntity> {
    const notInProgress = eventsEntities.filter((x) => !this.utility.isInProgress(x));

    const result: Array<EventEntity> = [];

    // An event is scheduled when its next occurrence opens later today,
    // nothing of it is live now, and it has no early access.
    for (const eventEntity of notInProgress) {
      const { event } = eventEntity;
      const { availabilityType, allowAccessBeforeFromTime } = event.availability;

      if (
        availabilityType !== AvailabilityLabelType.ScheduledAccess ||
        allowAccessBeforeFromTime ||
        this.utility.getLiveOccurrences(event).length > 0
      ) {
        continue;
      }

      const next = this.utility.getNextOccurrence(event);

      if (!next || !this.utility.isToday(next.open)) {
        continue;
      }

      // A completion made today hides the preview, unless it belonged to an
      // earlier overnight or multi-day occurrence that closed this morning.
      if (
        this.utility.isCompletedToday(eventEntity) &&
        (!this.utility.isSpreadToNextDay(event) ||
          !this.utility.isCompletedInsideAnOccurrence(eventEntity))
      ) {
        continue;
      }

      result.push(eventEntity);
    }

    return result;
  }
}
