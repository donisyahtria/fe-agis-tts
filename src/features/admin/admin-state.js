/** Filter halaman admin disimpan sebagai state tampilan; tidak menjadi pengganti data server. */
import { subscribeAccessChanges } from '../../services/access-state.js';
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
subscribeAccessChanges((change) => {
  if (['identity', 'session'].includes(change.type))
    for (const key of Object.keys(adminFilters)) adminFilters[key] = key === 'page' ? 1 : '';
});
export function adminQuery(extra = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...adminFilters, ...extra }))
    if (value !== '' && value != null) params.set(key, String(value));
  return params.toString();
}
