# terraform-aws-ecs-cluster

Terraform module to create an Amazon ECS cluster, with optional self-hosted EC2
capacity on spot and on-demand instances.

## Features

- Runs Fargate tasks out of the box, with Container Insights on by default
- Optional self-hosted EC2 capacity in separate spot and on-demand groups
- ECS capacity providers scale each group within the range you set
- Instances drain their tasks before they terminate
- Instances use the ECS-optimized Amazon Linux 2023 AMI and are replaced daily
- Docker data on instance store volumes, striped when there are several
- Instance logs and memory and disk metrics go to CloudWatch

## Usage

```hcl
module "ecs_cluster" {
  source = "github.com/cruxstack/terraform-aws-ecs-cluster?ref=v1.x.x"

  vpc_id         = "vpc-0123456789abcdef0"
  vpc_subnet_ids = ["subnet-0123456789abcdef0", "subnet-0123456789abcdef1"]
  self_hosted    = true
}
```

With `self_hosted`, the machine running Terraform needs Docker, which builds
the Lambda function that drains instances. Instances get no public IP, so the
subnets need a route to ECS and ECR, such as through a NAT gateway.

See [`examples/complete`](examples/complete) for a self-hosted cluster with
smaller instances.

## Inputs

This module also accepts the [`cloudposse/label/null`](https://registry.terraform.io/modules/cloudposse/label/null/latest) context inputs, such as `name`, `tags` and `context`.

| Name | Description | Type | Default | Required |
| --- | --- | --- | --- | --- |
| `vpc_id` | ID of the VPC for the resources. | `string` | n/a | yes |
| `vpc_subnet_ids` | IDs of the subnets in the VPC for the resources. | `list(string)` | n/a | yes |
| `self_hosted` | Toggle self-hosted cluster. | `bool` | `false` | no |
| `autoscale_count_range` | Autoscale range for spot and on-demand (format `"0-3"`). | `object` | `{}` | no |
| `instance_sizes` | List of instance sizes (aka types) for the cluster. | `list(string)` | `["m5d.large", "m5ad.large"]` | no |
| `instance_userdata_scripts` | List of user data scripts for the instances. | `list(string)` | `[]` | no |
| `vpc_security_groups` | List of security groups to attach to resources. | `list(string)` | `[]` | no |
| `iam_policy_arns` | List of IAM policy ARNs to attach. | `list(string)` | `[]` | no |
| `log_retention` | Number of days to retain logs. | `number` | `90` | no |
| `collected_metrics` | Configuration of the cluster and instance metrics collection settings. | `object` | `{}` | no |

See the [registry](https://registry.terraform.io/modules/cruxstack/ecs-cluster/aws/latest?tab=inputs)
for every input.

## Outputs

| Name | Description |
| --- | --- |
| `security_group_id` | Security group ID for the ECS cluster. |
| `security_group_name` | Security group name for the ECS cluster. |

## Self-hosted nodes

With `self_hosted = true`, the module adds two Auto Scaling groups, `spot` and
`ondemand`, each with its own ECS capacity provider. The cluster keeps Fargate
and Fargate Spot, and Fargate stays the default, so a service picks the EC2
providers in its capacity provider strategy. Provider names are the context
`name` and node type in upper case, such as `ECS_CLUSTER_SPOT` and
`ECS_CLUSTER_ONDEMAND` for the default name.

`autoscale_count_range` sets each group's `"min-max"` size, `"0-3"` by default.
ECS managed scaling moves each group within that range. Both groups launch any
of `instance_sizes`.

```hcl
self_hosted    = true
instance_sizes = ["m6i.large", "m6a.large"]

autoscale_count_range = {
  spot     = "1-10"
  ondemand = "0-2"
}
```

Each instance:

- Runs the recommended ECS-optimized Amazon Linux 2023 AMI, requires IMDSv2,
  and is replaced after 24 hours.
- Has a role with `AmazonSSMManagedInstanceCore`, `CloudWatchAgentServerPolicy`
  and the ECS agent's permissions, plus any `iam_policy_arns`.
- Joins a security group that allows all egress and TCP 8192 to 65535
  between instances, plus any `vpc_security_groups`.
- Keeps Docker's data on its instance store volumes, in RAID 0 when there are
  several.
- Runs `instance_userdata_scripts` at boot.
- Sends system, Docker, cloud-init and ECS agent logs to the cluster's log
  group, kept for `log_retention` days, and memory and disk metrics to
  CloudWatch.

Before an instance terminates, a lifecycle hook calls a Lambda function that
drains it and waits for its tasks to stop.

## Metrics

`collected_metrics` controls what the cluster reports. Every setting is on by
default:

```hcl
collected_metrics = {
  cluster = {
    insights_enabled = true # Container Insights
  }
  instance = {
    detailed_monitoring = true # 1-minute EC2 metrics
  }
  autoscaling_group = {
    granularity = "1Minute"
    metrics     = ["GroupDesiredCapacity", "GroupInServiceInstances"] # default: all
  }
}
```

## License

Apache-2.0. See [LICENSE](LICENSE).
