// Opens and closes the experience cards and the toggle for the earlier roles with a short
// slide. A click during the slide turns it back from where it is. Without JavaScript, or
// when the visitor asks for less motion, the disclosures simply open and close.
(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const toggle = document.querySelector('details.more-jobs');
    // Cards are known by their rank, the same on the English and French pages
    const cards = [...document.querySelectorAll('details.job')];

    // The toggle and the open cards are kept for the tab session, in both languages, so the
    // page comes back as left after a language switch or a reload. Restored before the scroll
    // position (js/scroll-restore.js), so the page lands on the right spot
    try {
        const state = JSON.parse(sessionStorage.getItem('experience'));
        if (state) {
            toggle.open = state.more;
            cards.forEach((card, i) => {
                card.open = state.open.includes(i);
            });
        }
    } catch {}

    // Saves where each disclosure is going, even mid-slide. Cards inside a closing toggle
    // count as closed, since they close once it has slid shut
    const isOpen = details => details.open && !details.classList.contains('is-closing');
    const saveState = () => {
        const more = isOpen(toggle);
        const open = cards.flatMap((card, i) => (isOpen(card) && (more || !toggle.contains(card)) ? [i] : []));
        try {
            sessionStorage.setItem('experience', JSON.stringify({ more, open }));
        } catch {}
    };

    // Once "Show less" has closed the earlier roles, their cards close too, so "Show more"
    // always shows them closed. A card still sliding stops where it is
    const closeCards = toggle => {
        toggle.querySelectorAll('details.job').forEach(card => {
            const body = card.querySelector(':scope > summary').nextElementSibling;
            body.getAnimations().forEach(animation => animation.cancel());
            body.style.overflow = '';
            card.classList.remove('is-closing');
            card.open = false;
        });
    };

    document.querySelectorAll('details.job, details.more-jobs').forEach(details => {
        const summary = details.querySelector(':scope > summary');
        const body = summary.nextElementSibling;
        let animation = null;

        // Also catches a card opened by the browser's find in page
        details.addEventListener('toggle', saveState);

        summary.addEventListener('click', event => {
            // is-closing marks a disclosure still open while it slides shut: the chevron and the
            // toggle text already show the closed state
            const opening = !details.open || details.classList.contains('is-closing');
            event.preventDefault();
            if (reduceMotion.matches) {
                details.open = opening;
                if (!opening) {
                    closeCards(details);
                }
                saveState();
                return;
            }

            // Start from the current height and opacity, so a click mid-slide reverses smoothly
            const fromHeight = details.open ? body.offsetHeight : 0;
            const fromOpacity = details.open ? getComputedStyle(body).opacity : 0;
            animation?.cancel();
            details.classList.toggle('is-closing', !opening);
            details.open = true;
            saveState();
            const toHeight = opening ? body.scrollHeight : 0;

            body.style.overflow = 'hidden';
            animation = body.animate(
                [
                    { height: `${fromHeight}px`, opacity: fromOpacity },
                    { height: `${toHeight}px`, opacity: opening ? 1 : 0 },
                ],
                { duration: 300, easing: 'ease-in-out' }
            );
            animation.onfinish = () => {
                if (!opening) {
                    details.open = false;
                    details.classList.remove('is-closing');
                    closeCards(details);
                }
                body.style.overflow = '';
                animation = null;
            };
        });
    });
})();
