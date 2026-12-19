import { type MessageAttributeValue, PublishCommand, SNSClient } from '@aws-sdk/client-sns';

export interface SnsNotificationLambdaRecord {
  EventSource: 'aws:sns';
  EventSubscriptionArn: string;
  EventVersion: string;
  Sns: SnsNotification;
  Subject: string;
  Type: 'Notification';
  UnsubscribeUrl: string;
}

export interface SnsMessageAttribute {
  Type: string;
  Value: string;
}

export interface SnsNotification {
  SignatureVersion: string;
  Timestamp: string;
  Signature: string;
  SigningCertUrl: string;
  MessageId: string;
  Message: string;
  MessageAttributes?: Record<string, SnsMessageAttribute>;
  Type: string;
  UnsubscribeUrl: string;
  TopicArn: string;
  Subject: string | null;
}

const sns = new SNSClient({});

// Lambda delivers attributes as { Type, Value }; Publish takes { DataType, StringValue | BinaryValue }.
const toPublishAttribute = ({ Type, Value }: SnsMessageAttribute): MessageAttributeValue =>
  Type.startsWith('Binary')
    ? { DataType: Type, BinaryValue: Buffer.from(Value, 'base64') }
    : { DataType: Type, StringValue: Value };

export const resendNotification = async (notification: SnsNotification) => {
  console.log(`resending sns notification: ${JSON.stringify(notification)}`);
  await sns.send(new PublishCommand({
    Message: notification.Message,
    MessageAttributes: Object.fromEntries(
      Object.entries(notification.MessageAttributes ?? {}).map(([name, value]) => [name, toPublishAttribute(value)]),
    ),
    Subject: notification.Subject ?? undefined,
    TopicArn: notification.TopicArn,
  }));
};
