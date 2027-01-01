'use strict';

const fields = document.getElementById('practice-fields');
const status = document.getElementById('demo-status');

document.getElementById('preview').addEventListener('click', () => {
    const subjects = fields.querySelectorAll('input[type=checkbox]:checked').length;
    status.textContent = 'Local preview: ' + subjects + (subjects === 1 ? ' subject' : ' subjects') + ' selected. Nothing was sent.';
});

document.getElementById('clear').addEventListener('click', () => {
    for (const control of fields.querySelectorAll('input, textarea')) {
        if (control.type === 'checkbox' || control.type === 'radio') {
            control.checked = false;
        } else {
            control.value = '';
        }
    }
    status.textContent = 'Demo reset. Nothing was sent.';
});
