import { logError } from "@acenuke-cards/shared/utils/logging";

export const unavailableOrMisconfiguredError = (entity: string | undefined): void => {
  logError(`Entity "${entity ?? "Unknown"}" is not available or misconfigured`);
};
