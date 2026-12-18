import ApiError from "@/utils/ApiError";

export function getAdminErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (Array.isArray(error.details?.errors)) {
      const first = error.details.errors.find(item => typeof item.message === "string");
      if (first?.message) return first.message;
    } else if (error.details?.errors) {
      const first = Object.values(error.details.errors).flat()[0];
      if (first) return first;
    }

    if (typeof error.details?.message === "string" && error.details.message) {
      return error.details.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export function getAdminFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.details?.errors || Array.isArray(error.details.errors)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(error.details.errors)
      .map(([field, messages]) => [field, messages[0]])
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
  );
}
