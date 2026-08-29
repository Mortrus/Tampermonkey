// ==UserScript==
// @name         Thingiverse Ad Remover
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Hide ads on thingiverse.com
// @author       Mortrus
// @match        https://www.thingiverse.com/*
// @match        https://thingiverse.com/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const style = document.createElement('style');

    style.textContent = `
        [class^="AdBanner__adBanner--"],
        [class*="AdCard__adCard--"] {
            display: none !important;
        }
    `;

    document.head.appendChild(style);

    console.log('Thingiverse Ad Remover активирован');
})();
