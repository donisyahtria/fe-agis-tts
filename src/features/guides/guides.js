import { icon } from '../../components/ui/icons.js';
/**
 * TUJUAN: Menampilkan sembilan panduan dan lampiran materi dalam mode baca untuk siswa/guru.
 * TERHUBUNG: Home/router → openGuide() → db.guideAttachments dari GET /state.
 * Pengelolaan lampiran berada di features/admin/admin-materials.js melalui API admin.
 */
import { appState } from '../../app/state.js';
import { closeModal, openModal } from '../../components/modal.js';
import { appShell, pageHeader } from '../../components/navigation.js';
import { translate } from '../../i18n/index.js';
import { escapeHtml } from '../../lib/dom.js';
import { bindAction } from '../../lib/events.js';
import { guideMaterials, downloadWorksheet } from './guide-materials.js';
import { guideAsset } from './guide-exercises.js';
import { studyGuides } from './guide-content.js';
import { openPublicGuide } from './public-guide.js';
import { studentPage, badge } from '../../components/student-workspace.js';
import { button as uiButton } from '../../components/ui/components.js';
import {
  appShell as staffShell,
  pageHeader as staffHeader,
} from '../../components/staff-workspace.js';

/** Semua peran pembaca melihat materi yang sama; tidak ada form/tombol tambah atau hapus. */
function openGuide(i) {
  if (document.body.classList.contains('calm-public')) return openPublicGuide(i);
  if (['siswa', 'guru'].includes(appState.user?.role)) return openPublicGuide(i, { student: true });
  const g = studyGuides[i];
  const atts = appState.db.guideAttachments[i] || [];
  openModal(`
    <span class="chip y">${appState.language === 'id' ? 'Panduan' : 'Guide'} ${i + 1}</span>
    <div style="font-size:2.2rem;margin-top:10px">${g.ic}</div>
    <h3 style="margin-top:4px">${appState.language === 'id' ? g.id : g.en}</h3>
    <p style="margin:10px 0 16px">${appState.language === 'id' ? g.bodyId : g.bodyEn}</p>
    <figure class="guide-visual"><img src="${guideAsset(i, appState.language, 'visual')}" alt="${escapeHtml(appState.language === 'id' ? 'Tiga langkah latihan: ' + g.id : 'Three practice steps: ' + g.en)}" width="960" height="430"><figcaption>${appState.language === 'id' ? 'Ringkasan visual; langkah lengkap tersedia di bawah.' : 'Visual summary; the full steps are listed below.'}</figcaption></figure>
    <p><a class="btn g sm" href="${guideAsset(i, appState.language, 'latihan')}" download>${appState.language === 'id' ? 'Unduh lembar latihan PDF' : 'Download PDF worksheet'}</a></p>
    <section class="card"><h4>${appState.language === 'id' ? 'Coba langkah berikut' : 'Try these steps'}</h4><ol class="guide-steps">${(appState.language === 'id' ? guideMaterials[i].id : guideMaterials[i].en).map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol><p class="note">${escapeHtml(appState.language === 'id' ? guideMaterials[i].exampleId : guideMaterials[i].exampleEn)}</p><button class="btn g sm section-gap" ${bindAction('click', () => downloadWorksheet(i, appState.language === 'id' ? g.id : g.en, appState.language))}>${appState.language === 'id' ? 'Unduh lembar latihan (.txt)' : 'Download worksheet (.txt)'}</button></section>
    <section class="section-gap" style="border-top:1px solid var(--bd);padding-top:14px">
      <h4>📎 ${appState.language === 'id' ? 'Lampiran Pendukung (File / Video)' : 'Supporting Attachments (Files / Videos)'}</h4>
      <p class="muted">${appState.language === 'id' ? 'Lampiran materi dikelola oleh admin.' : 'Learning attachments are managed by administrators.'}</p>
      ${atts.map((a) => `<div class="att-card"><div><span class="chip ${a.type === 'video' ? 'o' : 't'}">${a.type === 'video' ? '🎬 Video' : a.type === 'file' ? (appState.language === 'id' ? '📄 Dokumen' : '📄 Document') : appState.language === 'id' ? '📝 Catatan' : '📝 Note'}</span><div style="font-weight:700;margin-top:4px">${escapeHtml(a.title)}</div>${a.note ? `<p class="muted">${escapeHtml(a.note)}</p>` : ''}${a.url && /^https?:\/\//i.test(a.url) ? `<a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer">${appState.language === 'id' ? 'Buka Tautan' : 'Open Link'}</a>` : ''}</div></div>`).join('') || `<p class="muted section-gap">${appState.language === 'id' ? 'Belum ada lampiran tambahan pada topik ini.' : 'No additional attachments for this topic yet.'}</p>`}
    </section>
    <div class="row section-gap" style="justify-content:flex-end"><button class="btn" ${bindAction('click', closeModal)}>${appState.language === 'id' ? 'Tutup' : 'Close'}</button></div>
  `);
}

/** Daftar panduan hanya membuka modal baca; admin mengelola lampiran melalui menu terpisah. */
function renderGuidesPage() {
  if (['siswa', 'guru'].includes(appState.user?.role)) {
    // Reuse the approved shared guide composition and reader; no new guide design or editing rights.
    const page =
      appState.user.role === 'guru'
        ? (title, description, body) =>
            staffShell(staffHeader(title, description) + `<div class="sw">${body}</div>`)
        : studentPage;
    return page(
      translate('guideSectionTitle'),
      translate('guideSectionSub'),
      `<div class="sw-guide-grid">${studyGuides
        .map((guide, index) => {
          const count = (appState.db.guideAttachments[index] || []).length;
          return `<article class="sw-guide"><span class="sw-guide-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}<span class="sw-guide-glyph">${icon('book-open')}</span></span><h2>${escapeHtml(appState.language === 'id' ? guide.id : guide.en)}</h2><p class="ds-muted">${escapeHtml(appState.language === 'id' ? guide.dId : guide.dEn)}</p><div class="sw-actions">${uiButton({ label: translate('exploreBtn'), variant: 'secondary', icon: 'book-open', onClick: () => openGuide(index) })}${count ? badge({ label: `${count} ${appState.language === 'id' ? 'lampiran' : 'items'}` }) : ''}</div></article>`;
        })
        .join('')}</div>`,
      '',
      'guides',
    );
  }
  return appShell(
    pageHeader(translate('guideSectionTitle'), translate('guideSectionSub')) +
      `<div class="grid g2">${studyGuides
        .map((g, i) => {
          const count = (appState.db.guideAttachments[i] || []).length;
          return `<div class="card fcard"><div class="row" style="justify-content:space-between"><div style="font-size:2rem">${g.ic}</div><span class="chip y">${appState.language === 'id' ? 'Panduan' : 'Guide'} ${i + 1}</span></div><h3 style="margin-top:8px">${appState.language === 'id' ? g.id : g.en}</h3><p class="muted" style="margin-top:6px;flex:1">${appState.language === 'id' ? g.dId : g.dEn}</p><div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn g sm" ${bindAction('click', () => openGuide(i))}>${translate('exploreBtn')}</button>${count ? `<span class="chip t">📎 ${count} ${appState.language === 'id' ? 'lampiran' : 'items'}</span>` : ''}</div></div>`;
        })
        .join('')}</div>`,
  );
}
export { studyGuides, openGuide, renderGuidesPage };
