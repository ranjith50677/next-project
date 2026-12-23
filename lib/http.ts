export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function errorResponse(error: unknown) {
  const message =
    error instanceof Error ? error.message : "An unexpected error occurred.";
  if (message.includes("MONGODB_URI")) {
    return Response.json(
      { error: "Add MONGODB_URI to your .env.local file to connect MongoDB." },
      { status: 503 },
    );
  }
  if (message.includes("DATABASE_URL")) {
    return Response.json(
      { error: "Add DATABASE_URL to your .env.local file to connect PostgreSQL." },
      { status: 503 },
    );
  }
  if (message.includes("AUTH_SECRET")) {
    return Response.json(
      {
        error:
          "Set AUTH_SECRET to a random value of at least 32 characters in .env.local.",
      },
      { status: 503 },
    );
  }
  console.error(error);
  return Response.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  );
}
