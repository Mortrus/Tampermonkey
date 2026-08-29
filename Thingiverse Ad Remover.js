// ==UserScript==
// @name         Thingiverse Ad Remover
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Remove ads from thingiverse.com
// @author       Mortrus
// @match        https://www.thingiverse.com/*
// @match        https://thingiverse.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Функция для удаления рекламных блоков
    function removeAds() {
        // Удаляем блоки AdBanner
        document.querySelectorAll('[class^="AdBanner__adBanner--"]').forEach(el => {
            if (el.closest('.margin-bottom--xxl')) {
                el.closest('.margin-bottom--xxl').remove();
            } else {
                el.remove();
            }
        });

        // Удаляем блоки AdCard
        document.querySelectorAll('[class*="AdCard__adCard--"]').forEach(el => {
            const container = el.closest('.item-card-container');
            if (container) {
                container.remove();
            } else {
                el.remove();
            }
        });

        // Дополнительная фильтрация для ItemCardContainer с рекламой
        document.querySelectorAll('[class^="ItemCardContainer__itemCard--"]').forEach(el => {
            if (el.classList.toString().includes('AdCard__adCard--')) {
                const container = el.closest('.item-card-container');
                if (container) {
                    container.remove();
                } else {
                    el.remove();
                }
            }
        });
    }

    // Запускаем удаление при загрузке
    removeAds();

    // Наблюдаем за изменениями в DOM (для динамически подгружаемого контента)
    const observer = new MutationObserver(function(mutations) {
        let shouldRemove = false;
        for (let mutation of mutations) {
            if (mutation.addedNodes.length > 0) {
                shouldRemove = true;
                break;
            }
        }
        if (shouldRemove) {
            removeAds();
        }
    });

    // Начинаем наблюдение за всем документом
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Также перезапускаем удаление при изменении URL (для SPA навигации)
    let lastUrl = location.href;
    setInterval(() => {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            setTimeout(removeAds, 500);
        }
    }, 1000);

    console.log('Thingiverse Ad Remover активирован!');
})();
