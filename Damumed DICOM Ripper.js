// ==UserScript==
// @name         Damumed DICOM Ripper
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Скрипт позволяет скачивать DICOM архивы из Кометы
// @author       Mortrus
// @match        https://viewer.dmed.kz/*
// @require      https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js
// @grant        none
// ==/UserScript==


(() => {

const files = new Map();
const seen = new Set(); // Теперь хранит уникальные ключи "sId_obj", а не URL
let counter = 0;

// Функция проверки заголовка DICOM
function isDicom(buf) {
    if (!buf || buf.byteLength < 132) return false;
    const v = new Uint8Array(buf);
    return v[128] === 68 && v[129] === 73 && v[130] === 67 && v[131] === 77;
}

// Получение уникального идентификатора снимка в обход сессий и кэш-бастеров
function getUniqueKey(url) {
    try {
        const u = new URL(url, window.location.origin);
        const sId = u.searchParams.get('sId');
        const obj = u.searchParams.get('obj');

        // Если есть главные маркеры снимка — строим ключ из них
        if (sId && obj) {
            return `${sId}_${obj}`;
        }

        // Резервный вариант: удаляем динамический ssn и маркеры времени, если sId/obj не найдены
        u.searchParams.delete('ssn');
        u.searchParams.delete('_');
        return u.toString();
    } catch (e) {
        return url;
    }
}

function makeName(url, index) {
    try {
        const u = new URL(url, window.location.origin);
        const sId = u.searchParams.get('sId') || 'noStudy';
        const obj = u.searchParams.get('obj') || 'noObj';
        const shortObj = obj.length > 60 ? obj.slice(0, 60) : obj;

        return (
            `${sId}_${String(index).padStart(4, '0')}_` +
            `${shortObj}`
        )
        .replace(/[^\w.-]/g, '_')
        .slice(0, 180) + '.dcm';
    } catch (e) {
        return `dicom_${String(index).padStart(4, '0')}.dcm`;
    }
}

// Единая точка обработки и фильтрации данных
async function processData(url, dataPromiseOrBlob) {
    const key = getUniqueKey(url);

    // КРИТИЧЕСКИЙ БАРЬЕР: Если ключ уже в обработке или сохранен — выходим СИНХРОННО
    if (seen.has(key)) return;
    seen.add(key);

    try {
        const data = await dataPromiseOrBlob;
        let buf;

        if (data instanceof ArrayBuffer) {
            buf = data;
        } else if (data instanceof Blob) {
            buf = await data.arrayBuffer();
        } else {
            seen.delete(key);
            return;
        }

        if (isDicom(buf)) {
            // Счетчик увеличивается только здесь — для гарантированно уникального DICOM файла
            const name = makeName(url, ++counter);
            files.set(name, buf);
            render();
        } else {
            seen.delete(key); // Если прилетел не DICOM (например, ошибка html), освобождаем ключ
        }
    } catch (e) {
        seen.delete(key); // В случае падения сети даем шанс перекачать в fallback
    }
}

// 1. ПЕРЕХВАТ FETCH
const _fetch = window.fetch;
window.fetch = async (...args) => {
    const res = await _fetch(...args);
    try {
        const url = res.url || (typeof args[0] === 'string' ? args[0] : args[0].url);
        if (url && url.includes('wdi.php')) {
            processData(url, res.clone().arrayBuffer());
        }
    } catch (e) {}

    return res;
};

// 2. ПЕРЕХВАТ XHR
const _open = XMLHttpRequest.prototype.open;
const _send = XMLHttpRequest.prototype.send;

XMLHttpRequest.prototype.open = function (m, url) {
    this._url = url;
    return _open.apply(this, arguments);
};

XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', () => {
        try {
            if (this._url && this._url.includes('wdi.php')) {
                processData(this._url, this.response);
            }
        } catch (e) {}
    });
    return _send.apply(this, arguments);
};

// 3. Fallback (Performance API)
setInterval(() => {
    try {
        const entries = performance.getEntriesByType('resource');

        for (const e of entries) {
            if (!e.name.includes('wdi.php')) continue;

            const key = getUniqueKey(e.name);
            if (seen.has(key)) continue; // Пропускаем, если fetch или XHR его уже забрали

            // Запускаем безопасную потоковую обработку
            processData(e.name, fetch(e.name).then(r => r.arrayBuffer()));
        }
    } catch (e) {}
}, 2000);

// ZIP ARCHIVER
function zip() {
    if (files.size === 0) return alert('Нет загруженных снимков!');

    const jszip = new JSZip();
    let i = 0;

    for (const [name, buf] of files) {
        jszip.file(name || `file_${++i}.dcm`, buf);
    }

    jszip.generateAsync({ type: 'blob' }).then(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `dicom_${Date.now()}.zip`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
}

// UI
const box = document.createElement('div');
box.style = 'position:fixed;bottom:10px;right:10px;background:#000;color:#0f0;padding:8px;font:12px monospace;z-index:999999;border:1px solid #0f0;';

const info = document.createElement('div');

function render() {
    info.textContent = `DICOM: ${files.size}`;
}

const btn = document.createElement('button');
btn.textContent = 'ZIP';
btn.style = 'margin-top: 5px; color: #000; background: #0f0; border: none; cursor: pointer; padding: 2px 5px; font-weight: bold; width: 100%;';
btn.onclick = zip;

box.append(info, btn);
document.body.appendChild(box);

render();

})();
