/** Peta akses frontend. Router dan login memakai fungsi ini; backend tetap wajib memeriksa peran. */
export function homeForRole(role) {
  return { siswa: 'beranda', guru: 'g-dasbor', admin: 'a-ringkasan' }[role] || 'home';
}

/** Halaman publik dapat dibuka siapa saja; halaman lain hanya untuk pemilik peran. */
export function canOpen(view, role) {
  if (
    [
      'home',
      'login-siswa',
      'login-guru',
      'login-admin',
      'tentang-karya',
      'ketentuan-penggunaan',
    ].includes(view)
  )
    return true;
  if (view.startsWith('a-')) return role === 'admin';
  if (view.startsWith('g-')) return role === 'guru';
  if (view === 'panduan') return ['siswa', 'guru'].includes(role);
  return role === 'siswa';
}
