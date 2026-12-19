export const sleep = async (ms?: number): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, ms || 1000);
  });
};

export const describeError = (e: unknown): string => (e instanceof Error ? `${e}\n${e.stack}` : String(e));
