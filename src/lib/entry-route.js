/** Satu URL masuk khusus admin. Menu aplikasi lainnya tetap memakai view internal. */
export const ADMIN_LOGIN_PATH = '/admin/login';

export function isAdminLoginPath(pathname) {
  return pathname === ADMIN_LOGIN_PATH || pathname === ADMIN_LOGIN_PATH + '/';
}

/** Dipakai state awal/bootstrap agar refresh atau bookmark langsung membuka formulir admin. */
export function publicEntryView(pathname) {
  return isAdminLoginPath(pathname) ? 'login-admin' : 'home';
}
