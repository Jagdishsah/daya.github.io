const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('index.html');
const script = read('demo.js');

test('there is no form or submit/credential control', () => {
    assert.doesNotMatch(html, /<form\b|\bformaction\s*=|type=["']?(?:submit|password|email)\b/i);
    assert.doesNotMatch(html, /https?:\/\/|mailto:/i);
    assert.match(html, /Historical classroom demo/);
    assert.equal((html.match(/<button[^>]*type="button"/g)||[]).length, 2);
});

test('policy restricts network and form submissions even without JavaScript', () => {
    assert.match(html, /http-equiv="Content-Security-Policy"/i);
    assert.match(html, /default-src 'none'/);
    assert.match(html, /form-action 'none'/);
    assert.match(html, /connect-src 'none'/);
    assert.doesNotMatch(script, /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB)\b/);
});

test('classroom controls are local, labelled and retain the original subjects', () => {
    for (const id of ['alias','fictional-date','fictional-time','remarks']) {
        assert.match(html, new RegExp('for="' + id + '"'));
        assert.match(html, new RegExp('id="' + id + '"'));
    }
    assert.equal((html.match(/type="radio"/g)||[]).length, 2);
    assert.equal((html.match(/type="checkbox"/g)||[]).length, 4);
    assert.match(html, /role="status"/);
    assert.match(html, /<noscript>/);
});

function fixture() {
    const controls = [
        {type:'text', value:'Student A'}, {type:'date', value:'2099-01-02'},
        {type:'time', value:'12:30'}, {type:'radio', checked:true},
        {type:'checkbox', checked:true}, {type:'checkbox', checked:true},
        {type:'checkbox', checked:false}, {type:'textarea', value:'Fictional data'}
    ];
    const events = {};
    const status = {textContent:''};
    const fields = {querySelectorAll(selector) {
        if (selector === 'input[type=checkbox]:checked') return controls.filter(x=>x.type==='checkbox' && x.checked);
        assert.equal(selector,'input, textarea'); return controls;
    }};
    const document = {getElementById(id) {
        if (id === 'practice-fields') return fields;
        if (id === 'demo-status') return status;
        return {addEventListener(event, callback) { assert.equal(event,'click'); events[id] = callback; }};
    }};
    vm.runInNewContext(script, {document});
    return {controls,events,status};
}

test('preview reports counts, not entered text', () => {
    const {controls,events,status} = fixture();
    events.preview();
    assert.equal(status.textContent,'Local preview: 2 subjects selected. Nothing was sent.');
    controls[5].checked = false;
    events.preview();
    assert.equal(status.textContent,'Local preview: 1 subject selected. Nothing was sent.');
    controls[4].checked = false;
    events.preview();
    assert.equal(status.textContent,'Local preview: 0 subjects selected. Nothing was sent.');
});

test('reset clears every type of input and is repeatable', () => {
    const {controls,events,status} = fixture();
    for (let i=0;i<2;i++) {
        events.clear();
        assert(controls.every(x=>x.type==='checkbox'||x.type==='radio' ? !x.checked : x.value===''));
        assert.equal(status.textContent, 'Demo reset. Nothing was sent.');
    }
    events.preview();
    assert.equal(status.textContent,'Local preview: 0 subjects selected. Nothing was sent.');
});
