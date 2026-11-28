// Profile agent: given the current HEC profile and the member's LinkedIn
// changes (Portability API changelog, PDF export or voice note), update the
// matching fields and write one sentence telling the member what changed.
// Never infers a field that is not in the source. Every change can be undone.

// Profile fields the agent is allowed to touch.
const SYNCABLE_FIELDS = ['role', 'company', 'sector', 'city', 'country', 'status', 'name'];

/**
 * Apply a LinkedIn sync to a member's HEC profile.
 * Returns { profile, changes, notification, life_moment }.
 */
export function applySync({ alum, sync }) {
  const profile = { ...alum };
  const changes = [];

  for (const change of sync.changes ?? []) {
    // Never infer: only fields explicitly present in the changelog source,
    // and only fields the HEC profile actually carries.
    if (SYNCABLE_FIELDS.includes(change.field) && change.field in profile) {
      if (profile[change.field] !== change.to) {
        changes.push(change);
        profile[change.field] = change.to;
      }
    }
  }

  if (changes.length === 0) {
    return {
      profile,
      changes: [],
      notification: 'Nothing to update — your HEC profile is already current.',
      life_moment: null,
    };
  }

  return {
    profile,
    changes,
    notification: writeNotification(changes),
    life_moment: detectLifeMoment(changes),
  };
}

/**
 * Undo every applied change in one call.
 */
export function undoSync({ profile, changes }) {
  const restored = { ...profile };
  for (const change of changes ?? []) {
    if (change.field in restored) restored[change.field] = change.from;
  }
  return restored;
}

// One sentence, in the voice of a WhatsApp note from the profile agent.
function writeNotification(changes) {
  const segments = [];
  const byField = Object.fromEntries(changes.map((c) => [c.field, c]));

  if (byField.role) {
    const at = byField.company ? ` at ${byField.company.to}` : byField.company === undefined ? '' : '';
    segments.push(`your new role, ${byField.role.to}${byField.company ? ` at ${byField.company.to}` : ''}`);
  } else if (byField.company && !byField.role) {
    segments.push(`your new company, ${byField.company.to}`);
  }
  if (byField.status) segments.push(`your status as "${byField.status.to}"`);
  if (byField.city) segments.push(`your move to ${byField.city.to}`);
  if (byField.sector && !byField.role && !byField.company) segments.push(`your sector, ${byField.sector.to}`);

  return `Your HEC profile now shows ${segments.join(', and ')} — synced from your LinkedIn, and you can undo this in one tap.`;
}

function detectLifeMoment(changes) {
  const city = changes.find((c) => c.field === 'city');
  if (city) return { type: 'new_city', city: city.to, hint: 'Relays work best right after a move — a first meeting in your new city is how the chapter meets you.' };
  const role = changes.find((c) => c.field === 'role');
  if (role) return { type: 'new_role', role: role.to, hint: 'A new role is a good moment to refresh what you give back to the network.' };
  return null;
}
