import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  actorId: string | null;
  ip: string | null;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function runWithRequestContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function getRequestContext(): RequestContext {
  return storage.getStore() ?? { actorId: null, ip: null };
}

/** Called by the authenticate middleware once the request's user is known. */
export function setRequestActor(actorId: string | null): void {
  const ctx = storage.getStore();
  if (ctx) ctx.actorId = actorId;
}
