/** Frontend data visibility only. The server still owns sessions and permissions. */
import { appState } from '../app/state.js';

const identity = () =>
  appState.user
    ? JSON.stringify([
        appState.user.id || '',
        appState.user.email || '',
        appState.user.role || '',
        appState.user.schoolId || '',
      ])
    : 'public';
let owner = identity(),
  generation = 0,
  sessionError = null;
const versions = new Map(),
  listeners = new Set();
const emit = (change) => listeners.forEach((listener) => listener(change));

export function currentAccessOwner() {
  const next = identity();
  if (next !== owner) {
    owner = next;
    generation++;
    versions.clear();
    sessionError = null;
    emit({ type: 'identity' });
  }
  return owner;
}
export function subscribeAccessChanges(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function captureAccessContext(path, method = 'GET') {
  return {
    owner: currentAccessOwner(),
    generation,
    path,
    method: method.toUpperCase(),
    version: versions.get(path) || 0,
  };
}
export function isCurrentAccess(context) {
  return (
    context?.owner === currentAccessOwner() &&
    context.generation === generation &&
    context.version === (versions.get(context.path) || 0)
  );
}
export function sessionAccessError() {
  currentAccessOwner();
  return sessionError;
}
export function isTransientResourceError(error) {
  return [0, 408, 429, 500, 502, 503, 504].includes(error?.status);
}
export function observeAccessFailure(path, error, context) {
  if (
    !isCurrentAccess(context) ||
    !appState.user ||
    ['/auth/login', '/auth/register'].includes(path)
  )
    return;
  if (error.status === 401 || (path === '/state' && [403, 404, 410].includes(error.status))) {
    sessionError = error;
    generation++;
    versions.clear();
    emit({ type: 'session', error });
  } else if (
    [403, 404, 410].includes(error.status) ||
    (context.method === 'GET' && !isTransientResourceError(error))
  ) {
    versions.set(path, (versions.get(path) || 0) + 1);
    emit({ type: 'resource', path, error });
  }
}
export function observeAccessSuccess(path, data, context) {
  if (path === '/state' && data.user && isCurrentAccess(context) && sessionError) {
    sessionError = null;
    generation++;
    versions.clear();
    emit({ type: 'verified' });
  }
}
