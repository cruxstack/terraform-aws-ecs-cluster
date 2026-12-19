import { AutoScalingClient, CompleteLifecycleActionCommand } from '@aws-sdk/client-auto-scaling';

export interface AsgLifescycleEvent {
  Service: 'AWS Auto Scaling';
  AccountId: string;
  AutoScalingGroupARN?: string;
  AutoScalingGroupName: string;
  EC2InstanceId?: string;
  Event?: 'autoscaling:TEST_NOTIFICATION';
  LifecycleActionToken: string;
  LifecycleHookName: string;
  LifecycleTransition: string;
  RequestId: string;
}

export type AsgLifecycleActionResult = 'CONTINUE' | 'ABANDON';

export const ASG_LIFECYCLE_TEST_EVENT_NAME = 'autoscaling:TEST_NOTIFICATION';

const asg = new AutoScalingClient({});

export const completeLifecycleAction = async (event: AsgLifescycleEvent, result: AsgLifecycleActionResult) => {
  console.log(`${event.EC2InstanceId} - sending '${result}' for lifecycle action for instance `);
  await asg.send(new CompleteLifecycleActionCommand({
    AutoScalingGroupName: event.AutoScalingGroupName,
    LifecycleActionResult: result,
    LifecycleHookName: event.LifecycleHookName,
    InstanceId: event.EC2InstanceId,
  }));
};

export const signalContinueLifecycle = async (event: AsgLifescycleEvent) => {
  await completeLifecycleAction(event, 'CONTINUE');
};

export const signalAbandonLifecycle = async (event: AsgLifescycleEvent) => {
  await completeLifecycleAction(event, 'ABANDON');
};
