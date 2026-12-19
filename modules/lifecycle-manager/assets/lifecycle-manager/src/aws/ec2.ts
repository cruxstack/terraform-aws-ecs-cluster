import { DescribeInstancesCommand, EC2Client, type Instance } from '@aws-sdk/client-ec2';
import * as errors from '../common/errors';

const ECS_CLUSTER_TAG_NAME = process.env.ECS_CLUSTER_TAG_NAME || 'ecs_cluster_name';

export const EC2_INSTANCE_STATE_TERMINATED = 'terminated';

const ec2 = new EC2Client({});

export const describeInstance = async (id: string): Promise<Instance> => {
  let instance: Instance | undefined;
  try {
    const response = await ec2.send(new DescribeInstancesCommand({ InstanceIds: [id] }));
    instance = response.Reservations?.[0]?.Instances?.[0];
  } catch (e) {
    if (!(e instanceof Error && e.name === 'InvalidInstanceID.NotFound'))
      throw e;
  }
  if (!instance)
    throw new errors.ResourceNotFoundError('does not exists', id);
  return instance;
};

export const isInstanceTerminated = (instance: Instance): boolean => {
  return instance.State?.Name === EC2_INSTANCE_STATE_TERMINATED;
};

export const findEcsClusterName = (instance: Instance): string => {
  const tag = instance.Tags?.find(x => x.Key === ECS_CLUSTER_TAG_NAME);
  if (!tag?.Value)
    throw new errors.ResourceNotFoundError(`'${ECS_CLUSTER_TAG_NAME}' tag is missing`, instance.InstanceId);
  return tag.Value;
};
