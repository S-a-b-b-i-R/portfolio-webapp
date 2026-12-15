// Field checks shared by the contact form and the admin login. The email
// pattern is the API's (server/src/models/fields.ts), so the page never
// accepts what the API would refuse.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An error message for an email address, or undefined if it looks right. */
export function checkEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (!EMAIL.test(email))
    return "Enter an email address like name@example.com.";
  return undefined;
}
