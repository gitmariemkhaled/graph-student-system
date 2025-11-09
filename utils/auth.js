export function requireAuth(context) {
  if (!context.user) {
    throw new Error("UNAUTHENTICATED: You must be logged in to perform this action");
  }
  return context.user;
}
