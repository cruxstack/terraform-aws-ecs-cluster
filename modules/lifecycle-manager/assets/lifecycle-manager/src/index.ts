import type { SnsNotificationLambdaRecord } from './aws/sns';
import { describeError } from './common/utils';
import * as lifecycleHandlers from './manager/handlers';
import type { LifecycleExecutionResponse } from './manager/handlers';

export interface LambdaTriggerEvent {
  Records: SnsNotificationLambdaRecord[];
}

export interface LambdaTriggerResponse {
  data: LifecycleExecutionResponse[];
  error?: Error;
}

export const handler = async (event: LambdaTriggerEvent): Promise<LambdaTriggerResponse> => {
  console.log(`lambda trigger event: ${JSON.stringify(event)}`);
  const response: LambdaTriggerResponse = { data: [] };

  try {
    for (const record of event.Records) {
      response.data.push(await lifecycleHandlers.handleSnsMessage(record));
    }
  } catch (e) {
    console.log(`CRITICAL ERROR: ${describeError(e)}`);
    response.error = JSON.parse(JSON.stringify(e, Object.getOwnPropertyNames(e)));
  }

  return response;
};
