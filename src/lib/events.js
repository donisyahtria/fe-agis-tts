/**
 * TUJUAN: Menghubungkan callback JavaScript dengan elemen dari string HTML hasil renderer.
 * DIPANGGIL DARI: Renderer memakai bindAction(); router.js dan modal.js memakai mountEvents().
 * TERHUBUNG KE: Atribut data-action hanya ID sementara; Map menyimpan callback sampai DOM siap. Fungsi tidak ditempelkan pada window.
 *
 * Panduan urutan baca: docs/alur-frontend.md (dari root repo ini).
 */
const pendingHandlers = new Map();
let sequence = 0;

/**
 * Simpan pasangan eventType dan callback, lalu kembalikan atribut data-action ber-ID unik untuk template. Handler baru dijalankan ketika event terjadi setelah mountEvents().
 */
export function bindAction(eventType, handler) {
  const id = `action-${++sequence}`;
  pendingHandlers.set(id, {
    eventTypes: Array.isArray(eventType) ? eventType : [eventType],
    handler,
  });
  return `data-action="${id}"`;
}
/**
 * Cari data-action pada turunan container, pasang addEventListener dari Map, lalu hapus ID sementara beserta catatan Map-nya. Dipanggil setelah innerHTML selesai.
 */
export function mountEvents(container) {
  for (const element of container.querySelectorAll('[data-action]')) {
    const id = element.dataset.action;
    const binding = pendingHandlers.get(id);
    if (!binding) continue;
    for (const eventType of binding.eventTypes)
      element.addEventListener(eventType, binding.handler);
    element.removeAttribute('data-action');
    pendingHandlers.delete(id);
  }
}
/**
 * Buang callback yang belum dipasang sebelum satu halaman baru dirender. Event pada node lama ikut hilang dari tampilan ketika #root diganti.
 */
export function resetBindings() {
  pendingHandlers.clear();
}
