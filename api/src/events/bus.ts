import { EventEmitter } from 'node:events';
import { waitUntil } from '@vercel/functions';
import type { Actor } from '../lib/types';
import type { EventMap, EventName, EventPayload, Handler } from './types';

/**
 * Typed in-process event bus. Handlers run after the request's write has committed,
 * never block the response, and cannot break each other: each failure is caught and logged.
 */
class EventBus {
  private readonly emitter = new EventEmitter();
  private readonly pending = new Set<Promise<void>>();

  on<K extends EventName>(name: K, label: string, handler: Handler<K>) {
    this.emitter.on(name, (event: EventPayload<K>) => {
      const job: Promise<void> = Promise.resolve()
        .then(() => handler(event))
        .catch((err) => console.error(`Event handler "${label}" failed for ${name}`, err))
        .finally(() => this.pending.delete(job));
      this.pending.add(job);
      // On Vercel the function may be frozen once the response is sent; this keeps it alive
      // until the handler finishes. Outside Vercel it does nothing.
      waitUntil(job);
    });
  }

  publish<K extends EventName>(name: K, actor: Actor, payload: EventMap[K]) {
    this.emitter.emit(name, { ...payload, actor, occurredAt: new Date() });
  }

  /** Waits for running handlers. Used on shutdown and in tests. */
  async drain() {
    while (this.pending.size > 0) await Promise.all(this.pending);
  }
}

export const bus = new EventBus();
