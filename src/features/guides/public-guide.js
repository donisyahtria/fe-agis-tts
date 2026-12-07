import { controlIcon } from '../../components/ui/control-icons.js';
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
  if (student) {
    const modal = document.getElementById('md'),
      figure = modal.querySelector('.guide-visual');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ds-button ds-button--ghost sw-guide-zoom';
    trigger.innerHTML = `${controlIcon('zoom')}<span>${text('Perbesar gambar materi', 'Enlarge material image')}</span>`;
    figure.append(trigger);
    trigger.addEventListener('click', () => {
      const card = modal.firstElementChild,
        reader = card.firstElementChild;
      const previousTitle = card.getAttribute('aria-labelledby'),
        previousScroll = card.scrollTop;
      const zoom = document.createElement('div');
      zoom.className = 'sw-image-view';
      zoom.innerHTML = `<div class="sw-dialog-heading"><h2>${safe(text('Gambar materi', 'Material image'))}</h2><button type="button" class="ds-button ds-button--secondary">${text('Kembali ke materi', 'Back to material')}</button></div><div class="sw-image-scroll" tabindex="0" role="region" aria-label="${safe(text('Gambar dapat digulir horizontal dan vertikal', 'Image can be scrolled horizontally and vertically'))}"><img src="${guideAsset(index, appState.language, 'visual')}" alt="${safe(text(guide.id, guide.en))}" width="960" height="430"></div>`;
      reader.hidden = true;
      card.append(zoom);
      card.scrollTop = 0;
      zoom.querySelector('h2').id = 'sw-image-title';
      card.setAttribute('aria-labelledby', 'sw-image-title');
      const returnButton = zoom.querySelector('button');
      const close = () => {
        zoom.remove();
        reader.hidden = false;
        card.setAttribute('aria-labelledby', previousTitle);
        card.scrollTop = previousScroll;
        trigger.focus({ preventScroll: true });
      };
      returnButton.addEventListener('click', close);
      zoom.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      });
      returnButton.focus();
    });
  }
}
