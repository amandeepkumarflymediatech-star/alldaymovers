/**
 * AllDay Movers - Location Landing Pages JavaScript
 * Covers: Cardston, Canmore, Beaumont, Brooks, Bonnyville, Camrose, Nanton AB
 *
 * Safe for repeated Next.js App Router client-side navigations.
 */

(function () {
    let locCurrentSlideIndex = 0;
    let locCarouselTimer = null;
    let activeCleanup = null;

    function stopLocAutoPlay() {
        if (locCarouselTimer) {
            clearInterval(locCarouselTimer);
            locCarouselTimer = null;
        }
    }

    function getLocCarouselTrack() {
        return document.getElementById('loc-carousel-track') || document.getElementById('carousel-track');
    }

    function getLocVisibleSlidesCount() {
        if (window.innerWidth >= 1024) return 3;
        if (window.innerWidth >= 640) return 2;
        return 1;
    }

    function updateLocCarousel() {
        const track = getLocCarouselTrack();
        if (!track || !track.children.length) return;

        const slides = track.children;
        const totalSlides = slides.length;
        const visibleSlides = getLocVisibleSlidesCount();
        const maxIndex = Math.max(0, totalSlides - visibleSlides);

        if (locCurrentSlideIndex > maxIndex) locCurrentSlideIndex = maxIndex;
        if (locCurrentSlideIndex < 0) locCurrentSlideIndex = 0;

        const firstSlide = slides[0];
        const trackStyles = window.getComputedStyle(track);
        const gap = parseFloat(trackStyles.gap) || 16;
        const slideWidth = firstSlide.getBoundingClientRect().width;
        const shiftAmount = locCurrentSlideIndex * (slideWidth + gap);

        track.style.transform = `translateX(-${shiftAmount}px)`;

        const dotsContainer = document.getElementById('loc-carousel-dots') || document.getElementById('carousel-dots');
        if (dotsContainer) {
            dotsContainer.innerHTML = '';
            for (let i = 0; i <= maxIndex; i++) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
                dot.className = `loc-carousel-dot ${i === locCurrentSlideIndex ? 'active' : ''}`;
                dot.onclick = function (e) {
                    e.preventDefault();
                    goToSlide(i);
                    resetLocAutoPlay();
                };
                dotsContainer.appendChild(dot);
            }
        }
    }

    function startLocAutoPlay() {
        stopLocAutoPlay();
        locCarouselTimer = setInterval(function () {
            nextSlide();
        }, 4500);
    }

    function resetLocAutoPlay() {
        stopLocAutoPlay();
        startLocAutoPlay();
    }

    function nextSlide() {
        const track = getLocCarouselTrack();
        if (!track || !track.children.length) return;
        const totalSlides = track.children.length;
        const visibleSlides = getLocVisibleSlidesCount();
        const maxIndex = Math.max(0, totalSlides - visibleSlides);

        locCurrentSlideIndex = locCurrentSlideIndex >= maxIndex ? 0 : locCurrentSlideIndex + 1;
        updateLocCarousel();
    }

    function prevSlide() {
        const track = getLocCarouselTrack();
        if (!track || !track.children.length) return;
        const totalSlides = track.children.length;
        const visibleSlides = getLocVisibleSlidesCount();
        const maxIndex = Math.max(0, totalSlides - visibleSlides);

        locCurrentSlideIndex = locCurrentSlideIndex <= 0 ? maxIndex : locCurrentSlideIndex - 1;
        updateLocCarousel();
    }

    function goToSlide(index) {
        locCurrentSlideIndex = index;
        updateLocCarousel();
    }

    function selectMoveType(btn, typeName) {
        document.querySelectorAll('.move-type-btn').forEach((b) => {
            b.classList.remove('active');
        });
        btn.classList.add('active');

        const serviceInput = document.getElementById('selected-service-type');
        if (serviceInput) {
            serviceInput.value = typeName;
        }
    }

    function toggleFaq(btn) {
        const item = btn.closest('.faq-item');
        if (!item) return;

        const isActive = item.classList.contains('active');
        document.querySelectorAll('.faq-item.active').forEach((i) => {
            if (i !== item) {
                i.classList.remove('active');
            }
        });

        item.classList.toggle('active', !isActive);
    }

    function openLightbox(src) {
        const modal = document.getElementById('lightbox-modal');
        const img = document.getElementById('lightbox-img');
        if (modal && img) {
            img.src = src;
            modal.classList.remove('inactive');
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeLightbox() {
        const modal = document.getElementById('lightbox-modal');
        if (modal) {
            modal.classList.remove('active');
            modal.classList.add('inactive');
            document.body.style.overflow = '';
        }
    }

    function bootLocationPages() {
        if (typeof activeCleanup === 'function') {
            activeCleanup();
            activeCleanup = null;
        }

        locCurrentSlideIndex = 0;
        const cleanups = [];

        // 1. Reveal all .loc-reveal blocks immediately so SPA navigation never leaves blank sections
        const revealElements = document.querySelectorAll('.loc-reveal');
        revealElements.forEach((el) => el.classList.add('loc-active'));

        // 2. Initialize Carousel
        const track = getLocCarouselTrack();
        if (track) {
            window.addEventListener('resize', updateLocCarousel);
            cleanups.push(() => window.removeEventListener('resize', updateLocCarousel));

            const resizeInitTimer = setTimeout(updateLocCarousel, 50);
            cleanups.push(() => clearTimeout(resizeInitTimer));

            const prevBtn = document.getElementById('loc-carousel-prev') || document.getElementById('carousel-prev');
            const nextBtn = document.getElementById('loc-carousel-next') || document.getElementById('carousel-next');

            if (prevBtn) {
                prevBtn.onclick = function (e) {
                    e.preventDefault();
                    prevSlide();
                    resetLocAutoPlay();
                };
            }
            if (nextBtn) {
                nextBtn.onclick = function (e) {
                    e.preventDefault();
                    nextSlide();
                    resetLocAutoPlay();
                };
            }

            startLocAutoPlay();
            cleanups.push(stopLocAutoPlay);

            const outerBox = track.closest('.loc-carousel-box') || track.parentElement;
            if (outerBox) {
                outerBox.addEventListener('mouseenter', stopLocAutoPlay);
                outerBox.addEventListener('mouseleave', startLocAutoPlay);
                cleanups.push(() => {
                    outerBox.removeEventListener('mouseenter', stopLocAutoPlay);
                    outerBox.removeEventListener('mouseleave', startLocAutoPlay);
                });
            }
        }

        // 3. Lightbox events
        const lightboxModal = document.getElementById('lightbox-modal');
        if (lightboxModal) {
            const onBackdropClick = function (e) {
                if (e.target === lightboxModal) {
                    closeLightbox();
                }
            };
            lightboxModal.addEventListener('click', onBackdropClick);
            cleanups.push(() => lightboxModal.removeEventListener('click', onBackdropClick));
        }

        const onKeyDown = function (e) {
            if (e.key === 'Escape') {
                closeLightbox();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        cleanups.push(() => document.removeEventListener('keydown', onKeyDown));

        activeCleanup = function () {
            cleanups.forEach((fn) => fn());
        };
    }

    // Global scope bindings
    window.prevSlide = prevSlide;
    window.nextSlide = nextSlide;
    window.goToSlide = goToSlide;
    window.toggleFaq = toggleFaq;
    window.selectMoveType = selectMoveType;
    window.openLightbox = openLightbox;
    window.closeLightbox = closeLightbox;
    window.__bootLocationPages = bootLocationPages;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootLocationPages);
    } else {
        bootLocationPages();
    }
})();
