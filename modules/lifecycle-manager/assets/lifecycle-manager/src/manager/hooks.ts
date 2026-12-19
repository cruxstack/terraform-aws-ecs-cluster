import type { Instance } from '@aws-sdk/client-ec2';
import type { AsgLifescycleEvent } from '../aws/asg';
import * as ec2 from '../aws/ec2';
import * as ecs from '../aws/ecs';
import * as errors from '../common/errors';

// lifecycle hook names
const ASG_LIFECYCLE_ECS_TERMINATING_HOOK = process.env.ASG_LIFECYCLE_ECS_TERMINATING_HOOK || 'ECS_CONTAINER_INSTANCE_TERMINATING';

const stopEcsOperations = async (ec2Instance: Instance & { InstanceId: string }) => {
  if (ec2.isInstanceTerminated(ec2Instance))
    return; // do not continue if instance is terminated

  console.log(`${ec2Instance.InstanceId} - stopping ecs operations on instance`);
  const ecsClusterName = ec2.findEcsClusterName(ec2Instance);
  const ecsInstance = await ecs.getClusterContainerInstance(ecsClusterName, ec2Instance.InstanceId);

  if (ecsInstance.status !== 'DRAINING')
    await ecs.drainContainerInstance(ecsClusterName, ecsInstance.containerInstanceArn);
  await ecs.checkContainerInstanceIsDrained(ecsInstance);
  console.log(`${ec2Instance.InstanceId} - ecs operation on instance is stopped`);
};

export const handleHook = async (event: AsgLifescycleEvent) => {
  if (!event.EC2InstanceId)
    throw new errors.ResourceNotFoundError('lifecycle event has no instance id', event.RequestId);
  const ec2Instance = { ...await ec2.describeInstance(event.EC2InstanceId), InstanceId: event.EC2InstanceId };
  console.log(`${ec2Instance.InstanceId} - logging instance description: ${JSON.stringify(ec2Instance)}`);

  if (event.LifecycleHookName === ASG_LIFECYCLE_ECS_TERMINATING_HOOK)
    await stopEcsOperations(ec2Instance);
};
