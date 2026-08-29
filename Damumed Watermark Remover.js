// ==UserScript==
// @name         Damumed Watermark Remover
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Удаляет вотермарки на сайтах dmed.kz
// @author       Mortrus
// @match        http://*.dmed.kz/*
// @match        https://*.dmed.kz/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Функция для удаления вотермарков
    function removeWatermarks() {
        // Находим все элементы с классом watermark-diagonal
        const watermarks = document.querySelectorAll('.watermark-diagonal');

        // Также ищем возможные другие варианты вотермарков
        const additionalWatermarks = document.querySelectorAll('[class*="watermark"], [id*="watermark"]');

        // Удаляем найденные элементы
        watermarks.forEach(watermark => {
            watermark.remove();
            console.log('Watermark removed (class)');
        });

        additionalWatermarks.forEach(watermark => {
            // Проверяем, что элемент видимый и не является частью обычного интерфейса
            if (watermark.style.display !== 'none' && watermark.style.visibility !== 'hidden') {
                watermark.remove();
                console.log('Watermark removed (attribute)');
            }
        });
    }

    // Функция для удаления через CSS (более надежный способ)
    function removeWatermarksCSS() {
        const style = document.createElement('style');
        style.id = 'watermark-remover-style';
        style.textContent = `
            .watermark-diagonal,
            [class*="watermark"],
            [id*="watermark"] {
                display: none !important;
                opacity: 0 !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }
        `;

        // Удаляем старый стиль, если он есть
        const oldStyle = document.getElementById('watermark-remover-style');
        if (oldStyle) {
            oldStyle.remove();
        }

        document.head.appendChild(style);
        console.log('Watermark CSS rules applied');
    }

    // Ждем полной загрузки страницы
    function init() {
        // Применяем CSS правила
        removeWatermarksCSS();

        // Удаляем существующие вотермарки
        setTimeout(removeWatermarks, 100);
        setTimeout(removeWatermarks, 500);

        // Создаем наблюдатель за изменениями DOM
        const observer = new MutationObserver(function(mutations) {
            let shouldRemove = false;

            mutations.forEach(function(mutation) {
                // Проверяем добавленные узлы
                if (mutation.addedNodes && mutation.addedNodes.length > 0) {
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === 1) { // Элемент
                            // Проверяем сам элемент и его потомков
                            if (node.matches && (
                                node.matches('.watermark-diagonal') ||
                                node.matches('[class*="watermark"]') ||
                                node.matches('[id*="watermark"]')
                            )) {
                                shouldRemove = true;
                            }

                            // Проверяем потомков
                            if (node.querySelectorAll) {
                                const childWatermarks = node.querySelectorAll('.watermark-diagonal, [class*="watermark"], [id*="watermark"]');
                                if (childWatermarks.length > 0) {
                                    shouldRemove = true;
                                }
                            }
                        }
                    });
                }

                // Проверяем изменение атрибутов
                if (mutation.type === 'attributes') {
                    const target = mutation.target;
                    if (target.matches && (
                        target.matches('.watermark-diagonal') ||
                        target.matches('[class*="watermark"]') ||
                        target.matches('[id*="watermark"]')
                    )) {
                        shouldRemove = true;
                    }
                }
            });

            if (shouldRemove) {
                removeWatermarks();
            }
        });

        // Начинаем наблюдение за изменениями в DOM
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'id']
        });

        // Периодическая проверка для надежности
        setInterval(removeWatermarks, 2000);

        console.log('Watermark remover initialized for dmed.kz');
    }

    // Запускаем после загрузки DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Дополнительная проверка при полной загрузке страницы
    window.addEventListener('load', function() {
        setTimeout(removeWatermarks, 1000);
    });

})();
