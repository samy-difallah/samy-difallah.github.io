// Remembers the language picked in the navbar, so the root page sends the visitor
// to it next time (js/redirect.js). Picking the current language does nothing.
(function () {
    const currentLang = document.documentElement.lang;

    document.querySelectorAll('.lang-switcher a').forEach(link => {
        link.addEventListener('click', function (e) {
            try {
                localStorage.setItem('lang', this.dataset.lang);
            } catch {}
            if (this.dataset.lang === currentLang) {
                e.preventDefault();
            }
        });
    });
})();
