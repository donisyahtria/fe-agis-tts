/** Public reader only: existing content, attachment visibility and safe-link rule are retained. */
import { appState } from '../../app/state.js';
import { publicDialog, publicText as text } from '../../components/public-shell.js';
import { closeModal } from '../../components/modal.js';
import { button, badge } from '../../components/ui/components.js';
import { icon } from '../../components/ui/icons.js';
import { escapeHtml as safe } from '../../lib/dom.js';
import { studyGuides } from './guide-content.js';
import { guideMaterials, downloadWorksheet } from './guide-materials.js';
import { guideAsset } from './guide-exercises.js';
import { studentDialog } from '../../components/student-workspace.js';
export function openPublicGuide(index, { student = false } = {}) {
  const guide = studyGuides[index];
  const attachments = appState.db.guideAttachments[index] || [];
  const show = student ? studentDialog : publicDialog;
  show(
    text(guide.id, guide.en),
    `<article class="cp-guide-reader">${badge({ label: `${text('Panduan', 'Guide')} ${index + 1}` })}<p class="cp-guide-intro">${text(guide.bodyId, guide.bodyEn)}</p><figure class="guide-visual"><img src="${guideAsset(index, appState.language, 'visual')}" width="960" height="430" alt="${safe(text('Tiga langkah latihan: ' + guide.id, 'Three practice steps: ' + guide.en))}"><figcaption>${text('Ringkasan visual; langkah lengkap tersedia di bawah.', 'Visual summary; the full steps are listed below.')}</figcaption></figure><p><a class="ds-button ds-button--secondary" href="${guideAsset(index, appState.language, 'latihan')}" download>${icon('download')}${text('Unduh lembar latihan PDF', 'Download PDF worksheet')}</a></p><section class="cp-guide-steps"><h3>${text('Coba langkah berikut', 'Try these steps')}</h3><ol class="guide-steps">${text(
      guideMaterials[index].id,
      guideMaterials[index].en,
    )
      .map((step) => `<li>${safe(step)}</li>`)
      .join(
        '',
      )}</ol><p class="cp-guide-example">${safe(text(guideMaterials[index].exampleId, guideMaterials[index].exampleEn))}</p>${button({ label: text('Unduh lembar latihan (.txt)', 'Download worksheet (.txt)'), variant: 'ghost', icon: 'download', onClick: () => downloadWorksheet(index, text(guide.id, guide.en), appState.language) })}</section><section class="cp-guide-attachments"><h3>${text('Lampiran Pendukung (File / Video)', 'Supporting Attachments (Files / Videos)')}</h3><p class="ds-muted">${text('Lampiran materi dikelola oleh admin.', 'Learning attachments are managed by administrators.')}</p>${attachments.map((attachment) => `<div class="att-card">${icon(attachment.type === 'video' ? 'book-open' : 'download')}<div>${badge({ label: attachment.type === 'video' ? 'Video' : attachment.type === 'file' ? text('Dokumen', 'Document') : text('Catatan', 'Note') })}<h4>${safe(attachment.title)}</h4>${attachment.note ? `<p class="ds-muted">${safe(attachment.note)}</p>` : ''}${attachment.url && /^https?:\/\//i.test(attachment.url) ? `<a href="${safe(attachment.url)}" target="_blank" rel="noopener noreferrer">${text('Buka Tautan', 'Open Link')}</a>` : ''}</div></div>`).join('') || `<p class="ds-muted">${text('Belum ada lampiran tambahan pada topik ini.', 'No additional attachments for this topic yet.')}</p>`}</section></article>`,
    button({ label: text('Tutup', 'Close'), onClick: closeModal }),
  );
  document.getElementById('md').classList.add('cp-guide-modal');
}
