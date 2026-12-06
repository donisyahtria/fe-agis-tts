/** URL publik yang boleh dibuka langsung/refresh; menu belajar tetap memakai view internal. */
export const ADMIN_LOGIN_PATH = '/admin/login';
export const PUBLIC_INFO_PATHS = {
  'tentang-karya': '/tentang-karya',
  'ketentuan-penggunaan': '/ketentuan-penggunaan',
};

export function isPublicInfoPath(pathname) {
  return Object.values(PUBLIC_INFO_PATHS).includes(pathname.replace(/\/$/, ''));
}

export function isEntryPath(pathname) {
  return isAdminLoginPath(pathname) || isPublicInfoPath(pathname);
}

export function isAdminLoginPath(pathname) {
  return pathname === ADMIN_LOGIN_PATH || pathname === ADMIN_LOGIN_PATH + '/';
}

/** Dipakai state awal/bootstrap agar refresh atau bookmark langsung membuka formulir admin. */
export function publicEntryView(pathname) {
  if (isAdminLoginPath(pathname)) return 'login-admin';
  return (
    Object.entries(PUBLIC_INFO_PATHS).find(
      ([, path]) => path === pathname.replace(/\/$/, ''),
    )?.[0] || 'home'
  );
}
