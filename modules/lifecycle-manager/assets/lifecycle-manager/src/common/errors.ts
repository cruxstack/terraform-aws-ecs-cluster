interface CustomErrorData {
  message: string;
  [key: string]: unknown;
}

interface CustomResourceErrorData extends CustomErrorData {
  resourceId: string;
}

export class CustomError extends Error {
  data: CustomErrorData;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    this.data = { message };
  }
}

export class CustomResourceError extends CustomError {
  declare data: CustomResourceErrorData;

  constructor(message: string, resourceId?: string) {
    super(message);
    this.data.resourceId = resourceId || 'unknown';
  }
}

export class ResourceNotFoundError extends CustomResourceError { }

export class ResourceNotInDesiredStateError extends CustomResourceError { }
