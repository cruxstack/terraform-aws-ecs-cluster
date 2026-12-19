import {
  type ContainerInstance,
  DescribeContainerInstancesCommand,
  ECSClient,
  ListContainerInstancesCommand,
  UpdateContainerInstancesStateCommand,
} from '@aws-sdk/client-ecs';
import * as errors from '../common/errors';

const ecs = new ECSClient({});

export const checkContainerInstanceIsDrained = async (ecsInstance: ContainerInstance) => {
  console.log(`${ecsInstance.ec2InstanceId} - checking if instance has running ecs tasks`);
  if (ecsInstance.status !== 'DRAINING')
    throw new errors.ResourceNotInDesiredStateError("not in 'DRAINING' status", ecsInstance.ec2InstanceId);
  if ((ecsInstance.runningTasksCount ?? 0) > 0)
    throw new errors.ResourceNotInDesiredStateError('has running tasks', ecsInstance.ec2InstanceId);
};

export const drainContainerInstance = async (ecsCluster: string, ecsInstanceArn: string) => {
  console.log(`${ecsInstanceArn} - setting instance to draining ecs container instance state`);
  await ecs.send(new UpdateContainerInstancesStateCommand({
    cluster: ecsCluster,
    containerInstances: [ecsInstanceArn],
    status: 'DRAINING',
  }));
};

export const getClusterContainerInstance = async (ecsClusterName: string, ec2InstanceId: string): Promise<ContainerInstance & { containerInstanceArn: string }> => {
  const listed = await ecs.send(new ListContainerInstancesCommand({
    cluster: ecsClusterName,
    filter: `ec2InstanceId == ${ec2InstanceId}`,
  }));
  const arns = listed.containerInstanceArns ?? [];
  const described = arns.length > 0
    ? await ecs.send(new DescribeContainerInstancesCommand({ cluster: ecsClusterName, containerInstances: arns }))
    : undefined;
  const ecsInstance = described?.containerInstances?.find(x => x.ec2InstanceId === ec2InstanceId);
  if (!ecsInstance?.containerInstanceArn)
    throw new errors.ResourceNotFoundError(`not found in '${ecsClusterName}' ecs cluster`, ec2InstanceId);
  console.log(`${ec2InstanceId} - logging container instance arn: ${ecsInstance.containerInstanceArn}`);
  return { ...ecsInstance, containerInstanceArn: ecsInstance.containerInstanceArn };
};
