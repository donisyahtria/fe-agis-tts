/** Filter halaman admin disimpan sebagai state tampilan; tidak menjadi pengganti data server. */
export const adminFilters = {
  schoolId: '',
  search: '',
  role: '',
  status: '',
  from: '',
  to: '',
  page: 1,
  action: '',
};
export function adminQuery(extra = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...adminFilters, ...extra }))
    if (value !== '' && value != null) params.set(key, String(value));
  return params.toString();
}
