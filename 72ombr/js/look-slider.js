/**
 * "Твій образ" slider
 * - Swiper, infinite loop, autoplay, drag/swipe
 * - Active person is sharp & full size; neighbours shrink, blur and fade by distance
 * - Info panel (name, sizes, colour, price, thumb) follows the active slide
 *
 * Product data lives in the data-* attributes of each .look-slide in index.html.
 */
document.addEventListener('DOMContentLoaded', () => {
    const root = document.querySelector('.look-section');
    if (!root || typeof Swiper === 'undefined') return;

    const wrapper = root.querySelector('.look-swiper .swiper-wrapper');
    const panel   = root.querySelector('.look-panel');

    // Loop mode needs more slides than are visible at once — duplicate the set.
    const originals = [...wrapper.children];
    originals.forEach((s, i) => { s.dataset.index = i; });
    originals.forEach((s) => wrapper.appendChild(s.cloneNode(true)));

    /* ---------- visual effect per slide, driven by its distance from centre ---------- */
    const SCALE_1 = 0.75;  // neighbours
    const SCALE_2 = 0.60;  // second row out
    const BLUR_PER_STEP = 4;   // px

    function applyDepth(swiper) {
        swiper.slides.forEach((slide) => {
            const d = Math.min(Math.abs(slide.progress), 3);
            const scale = d <= 1
                ? 1 - (1 - SCALE_1) * d
                : SCALE_1 - (SCALE_1 - SCALE_2) * Math.min(d - 1, 1);
            const opacity = d <= 1 ? 1 : Math.max(0.35, 1 - (d - 1) * 0.4);

            const fig = slide.querySelector('.look-figure');
            fig.style.transform = `scale(${scale})`;
            fig.style.filter = d < 0.02 ? 'none' : `blur(${(d * BLUR_PER_STEP).toFixed(2)}px)`;
            fig.style.opacity = opacity;
            slide.style.zIndex = String(100 - Math.round(d * 10));
        });
    }

    function setDuration(swiper, ms) {
        swiper.slides.forEach((slide) => {
            slide.querySelector('.look-figure').style.transitionDuration = `${ms}ms`;
        });
    }

    /* ---------- info panel ---------- */
    const els = {
        name:   panel.querySelector('[data-look="name"]'),
        thumb:  panel.querySelector('[data-look="thumb"]'),
        sizes:  panel.querySelector('[data-look="sizes"]'),
        colors: panel.querySelector('[data-look="colors"]'),
        prices: panel.querySelectorAll('[data-look="price"]'),
    };
    let current = -1;
    let swapTimer;

    function fillPanel(slide) {
        const d = slide.dataset;
        els.name.textContent = d.name;
        els.thumb.src = d.thumb;
        els.thumb.alt = d.name;
        els.prices.forEach((el) => { el.textContent = d.price; });

        const sizes = d.sizes.split(',').map((x) => x.trim());
        const preselect = sizes.includes('M') ? 'M' : sizes[0];
        els.sizes.innerHTML = sizes.map((sz) => `
            <input type="radio" class="btn-check" name="look-size" id="look-size-${sz}" value="${sz}"${sz === preselect ? ' checked' : ''}>
            <label class="look-size" for="look-size-${sz}">${sz}</label>`).join('');

        const colors = d.colors.split(',').map((x) => x.trim());
        els.colors.innerHTML = colors.map((c, i) => `
            <input type="radio" class="btn-check" name="look-color" id="look-color-${i}" value="${c}"${i === 0 ? ' checked' : ''}>
            <label class="look-dot" for="look-color-${i}" style="--dot:${c}" title="${c}"></label>`).join('');
    }

    function updatePanel(swiper, animate = true) {
        const slide = swiper.slides[swiper.activeIndex];
        if (!slide || Number(slide.dataset.index) === current) return;
        current = Number(slide.dataset.index);

        if (!animate) { fillPanel(slide); return; }
        clearTimeout(swapTimer);
        panel.classList.add('is-switching');            // fade out
        swapTimer = setTimeout(() => {
            fillPanel(slide);
            panel.classList.remove('is-switching');     // fade in
        }, 250);
    }

    /* ---------- swiper ---------- */
    const swiper = new Swiper(root.querySelector('.look-swiper'), {
        loop: true,
        centeredSlides: true,
        slidesPerView: 3,
        initialSlide: 2,
        speed: 900,
        grabCursor: true,
        watchSlidesProgress: true,
        slideToClickedSlide: true,
        autoplay: {
            delay: 3000,
            disableOnInteraction: false,
            pauseOnMouseEnter: false,
        },
        breakpoints: {
            768: { slidesPerView: 5 },
        },
        on: {
            init(sw)            { applyDepth(sw); updatePanel(sw, false); },
            progress(sw)        { applyDepth(sw); },
            setTranslate(sw)    { applyDepth(sw); },
            setTransition(sw, ms) { setDuration(sw, ms); },
            slideChange(sw)     { updatePanel(sw); },
            resize(sw)          { applyDepth(sw); },
        },
    });

    /* ---------- close / reopen panel ---------- */
    panel.querySelector('.look-close').addEventListener('click', () => {
        root.classList.add('panel-closed');
    });
    root.querySelector('.look-swiper').addEventListener('click', () => {
        root.classList.remove('panel-closed');
    });

    // Pause autoplay while the user is choosing a size/colour in the panel
    panel.addEventListener('mouseenter', () => swiper.autoplay.stop());
    panel.addEventListener('mouseleave', () => swiper.autoplay.start());
});
