// The meeting id lives in the customId, so the buttons keep working after a bot restart.
const BUTTON_PREFIX = "evt:checkin:";
const MODAL_PREFIX = "evt:checkin-modal:";

export const NAME_FIELD_ID = "name";
export const EMAIL_FIELD_ID = "email";

export const buildCheckinButtonId = (meetingId: string): string => `${BUTTON_PREFIX}${meetingId}`;
export const buildCheckinModalId = (meetingId: string): string => `${MODAL_PREFIX}${meetingId}`;

function parseWithPrefix(customId: string, prefix: string): string | null {
  return customId.startsWith(prefix) && customId.length > prefix.length ? customId.slice(prefix.length) : null;
}

export const parseCheckinButtonId = (customId: string): string | null => parseWithPrefix(customId, BUTTON_PREFIX);
export const parseCheckinModalId = (customId: string): string | null => parseWithPrefix(customId, MODAL_PREFIX);
