/* In-app replacements for confirm() and prompt(). They follow the skin, work
   with the TV remote and resolve instead of blocking the page. */
import { S } from './state.js';

let last = Promise.resolve();

function show({ title, message, ok, cancel = 'Zrušiť', danger, input, content, setup }) {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'dlg';
    dialog.innerHTML =
      '<form method="dialog"><h2 id="dlgTitle"></h2><p id="dlgMsg"></p>' +
      '<div class="dlg-btns"><button type="button" class="copy-btn dlg-cancel"></button>' +
      '<button type="submit" class="copy-btn primary dlg-ok"></button></div></form>';
    dialog.setAttribute('aria-labelledby', 'dlgTitle');
    const messageEl = dialog.querySelector('p');
    const okBtn = dialog.querySelector('.dlg-ok');
    const cancelBtn = dialog.querySelector('.dlg-cancel');
    dialog.querySelector('h2').textContent = title;
    if (message) {
      messageEl.textContent = message;
      dialog.setAttribute('aria-describedby', 'dlgMsg');
    } else messageEl.remove();
    okBtn.textContent = ok;
    okBtn.classList.toggle('danger', !!danger);
    if (cancel) cancelBtn.textContent = cancel;
    else cancelBtn.remove();

    let field = null;
    if (input) {
      field = document.createElement('input');
      field.type = 'text';
      field.className = 'sett-key-inp dlg-input';
      field.value = input.value || '';
      field.readOnly = !!input.readOnly;
      field.placeholder = input.placeholder || '';
      field.setAttribute('aria-labelledby', 'dlgTitle');
      field.autocomplete = 'off';
      dialog.querySelector('.dlg-btns').before(field);
    }

    if (content) {
      dialog.classList.add('dlg-wide');
      dialog.querySelector('.dlg-btns').before(content);
      setup(okBtn);
    }

    let confirmed = false;
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      confirmed = true;
      dialog.close();
    });
    cancelBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      const value = field ? (confirmed ? field.value : null) : confirmed;
      dialog.remove();
      resolve(value);
    }, { once: true });

    document.body.appendChild(dialog);
    dialog.showModal();
    // A destructive action must not be one accidental OK press away.
    (field || (danger ? cancelBtn : okBtn)).focus();
    if (field) field.select();
  });
}

/* One dialog at a time; a second request waits for the first answer. */
function enqueue(options) {
  const result = last.then(() => show(options));
  last = result.catch(() => {});
  return result;
}

S.openDialog = function openDialog() { return document.querySelector('dialog.dlg[open]'); };

S.confirmDialog = function confirmDialog(message, options) {
  return enqueue({ title: 'Potvrdenie', ok: 'Pokračovať', ...options, message, input: null });
};

/* A confirmation with its own content element; setup(okButton) prepares it. */
S.contentDialog = function contentDialog(content, setup, options) {
  return enqueue({ ok: 'Pokračovať', ...options, content, setup });
};

/* Resolves to the text, or null when cancelled. */
S.promptDialog = function promptDialog(title, options) {
  const { message, ok = 'Uložiť', cancel, ...input } = options || {};
  return enqueue({ title, message, ok, cancel, input });
};
