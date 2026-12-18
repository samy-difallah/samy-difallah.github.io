// Brings the page back where the visitor left it. After a switch to the other language, the
// same spot shows at the top: the element under the navbar, at the same point of it, since
// the text of each language takes a different height. After a reload or Back and Forward,
// the same position. Runs at the end of the page, once the experience cards have reopened
{
    // The browser's own restoration on reload is animated by scroll-behavior: smooth,
    // so the position is restored here, instantly
    history.scrollRestoration = 'manual';

    // Both languages share the same templates: an element has the same rank on both pages
    const elements = () => [...document.querySelectorAll('main, main *, footer, footer *')];
    const navbarBottom = () => document.querySelector('.navbar')?.getBoundingClientRect().bottom ?? 0;

    // The deepest element across the line under the navbar, and how far down it the line is
    const currentSpot = () => {
        const line = navbarBottom();
        const list = elements();
        for (let i = list.length - 1; i >= 0; i--) {
            const { top, bottom, height } = list[i].getBoundingClientRect();
            if (height && top <= line && bottom > line) {
                return { index: i, tag: list[i].tagName, ratio: (line - top) / height };
            }
        }
        return null;
    };

    const scrollTo = top => window.scrollTo({ top, behavior: 'instant' });

    let langSwitch = null;
    let reloadScroll = null;
    try {
        langSwitch = JSON.parse(sessionStorage.getItem('langSwitch'));
        sessionStorage.removeItem('langSwitch');
        const navigationType = performance.getEntriesByType('navigation')[0]?.type;
        if (navigationType === 'reload' || navigationType === 'back_forward') {
            reloadScroll = JSON.parse(sessionStorage.getItem(`scroll:${location.pathname}`));
        }
    } catch {}

    if (langSwitch?.to === location.pathname) {
        const element = langSwitch.spot && elements()[langSwitch.spot.index];
        if (langSwitch.y === 0) {
            scrollTo(0);
        } else if (element?.tagName === langSwitch.spot.tag) {
            const { top, height } = element.getBoundingClientRect();
            scrollTo(window.scrollY + top + langSwitch.spot.ratio * height - navbarBottom());
        } else {
            scrollTo(langSwitch.y);
        }
    } else if (typeof reloadScroll === 'number') {
        scrollTo(reloadScroll);
    }

    // A plain click on the other language: a click with a modifier opens a new tab instead,
    // and navbar.js cancels a click on the current language
    document.querySelectorAll('.lang-switcher a').forEach(link => {
        link.addEventListener('click', event => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
                return;
            }
            try {
                sessionStorage.setItem('langSwitch', JSON.stringify({
                    to: new URL(link.href).pathname,
                    y: window.scrollY,
                    spot: currentSpot(),
                }));
            } catch {}
        });
    });

    window.addEventListener('pagehide', () => {
        try {
            sessionStorage.setItem(`scroll:${location.pathname}`, JSON.stringify(window.scrollY));
        } catch {}
    });
}
