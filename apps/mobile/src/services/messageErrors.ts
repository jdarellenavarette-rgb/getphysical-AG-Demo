/** Why a message was not sent, in words a person can act on. */
export function sendErrorText(message: string): string {
  if (/RATE_LIMITED/.test(message)) return "You're sending messages too fast. Wait a little and retry.";
  if (/BLOCKED/.test(message)) return "You can't message this person.";
  if (/ATTACHMENTS_NOT_ALLOWED/.test(message)) return "Chats with a business are text only.";
  return "Message not sent. Check your connection and retry.";
}
