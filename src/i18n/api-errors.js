/** Terjemahkan pesan backend lama yang dikenal. Layanan baru dapat mengirim messageEn secara eksplisit. */
const english = {
  'Email atau kata sandi salah.': 'Incorrect email, password, or account role.',
  'Email atau nama sudah terdaftar.': 'This email or name is already registered.',
  'Silakan masuk kembali.': 'Please sign in again.',
  'Fitur ini hanya untuk guru BK.': 'This feature is for counselors only.',
  'Fitur ini hanya untuk siswa.': 'This feature is for students only.',
  'Pendaftaran mandiri hanya untuk siswa. Akun guru dan admin dibuat oleh admin.':
    'Self-registration is for students only. Counselor and administrator accounts are created by an administrator.',
  'Kelas tidak tersedia atau pendaftaran ditutup.':
    'The class is unavailable or registration is closed.',
  'Isi nama sekolah.': 'Enter the school name.',
  'Server atau database belum tersedia. Periksa konfigurasi atau coba lagi.':
    'The service is unavailable. Please try again later.',
  'Terlalu banyak percobaan. Coba lagi dalam 15 menit.':
    'Too many attempts. Please try again in 15 minutes.',
  'Data berubah di tab atau perangkat lain. Salin perubahanmu lalu muat ulang.':
    'Data changed in another tab or device. Copy your changes, then reload.',
  'Data sekolah berubah di tab atau perangkat lain. Muat ulang sebelum mengedit lagi.':
    'School data changed elsewhere. Reload before editing again.',
  'Pesan sudah diperbarui. Muat ulang kotak masuk.': 'This message has changed. Refresh the inbox.',
  'ID pesan sudah digunakan. Kirim ulang pesan.':
    'The message ID is already in use. Check your message history before retrying.',
};
export function apiErrorMessage(data, status, language) {
  if (language !== 'en') return data.error || 'Permintaan gagal.';
  if (data.messageEn) return data.messageEn;
  if (english[data.error]) return english[data.error];
  if (data.error?.startsWith('Data tidak valid:'))
    return 'Please check your input: ' + data.error.split(':')[1].split('—')[0].trim();
  return (
    data.error ||
    {
      401: 'Please sign in again.',
      403: 'Access denied.',
      404: 'This service is not available yet.',
      409: 'Data has changed. Refresh before trying again.',
    }[status] ||
    'The request failed. Please try again.'
  );
}
