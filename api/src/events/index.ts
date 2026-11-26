import { registerActivityHandlers } from './handlers/activity';
import { registerEmailHandlers } from './handlers/email';
import { registerNotificationHandlers } from './handlers/notification';

let registered = false;

export function registerEventHandlers() {
  if (registered) return;
  registered = true;
  registerActivityHandlers();
  registerNotificationHandlers();
  registerEmailHandlers();
}
