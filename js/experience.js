// Opens and closes the experience cards and the toggle for the earlier roles with a short
// slide. A click during the slide turns it back from where it is. Without JavaScript, or
// when the visitor asks for less motion, the disclosures simply open and close.
(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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

        summary.addEventListener('click', event => {
            // is-closing marks a disclosure still open while it slides shut: the chevron and the
            // toggle text already show the closed state
            const opening = !details.open || details.classList.contains('is-closing');
            if (reduceMotion.matches) {
                if (!opening) {
                    closeCards(details);
                }
                return;
            }
            event.preventDefault();

            // Start from the current height and opacity, so a click mid-slide reverses smoothly
            const fromHeight = details.open ? body.offsetHeight : 0;
            const fromOpacity = details.open ? getComputedStyle(body).opacity : 0;
            animation?.cancel();
            details.classList.toggle('is-closing', !opening);
            details.open = true;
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
