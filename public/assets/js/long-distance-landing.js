/**
 * AllDay Movers - Long Distance & Corporate Landing Pages JavaScript
 * Covers:
 * - Cross Country Moving (/cross-country-moving/)
 * - Employee Relocation (/employee-relocation/)
 * - Interprovincial Moving (/interprovincial-moving/)
 * - Long-Distance Moving & Packing (/long-distance-moving-and-packing/)
 *
 * Safe for repeated Next.js App Router client-side navigations.
 */

(function () {
    let currentSlideIndex = 0;
    let carouselTimer = null;
    let activeCleanup = null;

    function stopAutoPlay() {
        if (carouselTimer) {
            clearInterval(carouselTimer);
            carouselTimer = null;
        }
    }

    function getCarouselTrack() {
        return document.getElementById('carousel-track');
    }

    function getVisibleSlidesCount() {
        if (window.innerWidth >= 1024) return 3;
        if (window.innerWidth >= 640) return 2;
        return 1;
    }

    function updateCarousel() {
        const track = getCarouselTrack();
        if (!track || !track.children.length) return;

        const slides = track.children;
        const totalSlides = slides.length;
        const visibleSlides = getVisibleSlidesCount();
        const maxIndex = Math.max(0, totalSlides - visibleSlides);

        if (currentSlideIndex > maxIndex) currentSlideIndex = maxIndex;
        if (currentSlideIndex < 0) currentSlideIndex = 0;

        const firstSlide = slides[0];
        const trackStyles = window.getComputedStyle(track);
        const gap = parseFloat(trackStyles.gap) || 16;
        const slideWidth = firstSlide.getBoundingClientRect().width;
        const shiftAmount = currentSlideIndex * (slideWidth + gap);

        track.style.transform = `translateX(-${shiftAmount}px)`;

        const dotsContainer = document.getElementById('carousel-dots');
        if (dotsContainer) {
            dotsContainer.innerHTML = '';
            for (let i = 0; i <= maxIndex; i++) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
                dot.className = `adm-carousel-dot ${i === currentSlideIndex ? 'active' : ''}`;
                dot.onclick = function (e) {
                    e.preventDefault();
                    goToSlide(i);
                    resetAutoPlay();
                };
                dotsContainer.appendChild(dot);
            }
        } else {
            const standaloneDots = document.querySelectorAll('.carousel-dot');
            standaloneDots.forEach((dot, index) => {
                if (index === currentSlideIndex) {
                    dot.classList.add('bg-amber-500', 'w-8');
                    dot.classList.remove('bg-slate-300', 'w-2.5');
                } else {
                    dot.classList.remove('bg-amber-500', 'w-8');
                    dot.classList.add('bg-slate-300', 'w-2.5');
                }
            });
        }
    }

    function startAutoPlay() {
        stopAutoPlay();
        carouselTimer = setInterval(function () {
            nextSlide();
        }, 4500);
    }

    function resetAutoPlay() {
        stopAutoPlay();
        startAutoPlay();
    }

    function nextSlide() {
        const track = getCarouselTrack();
        if (!track || !track.children.length) return;
        const totalSlides = track.children.length;
        const visibleSlides = getVisibleSlidesCount();
        const maxIndex = Math.max(0, totalSlides - visibleSlides);

        currentSlideIndex = currentSlideIndex >= maxIndex ? 0 : currentSlideIndex + 1;
        updateCarousel();
    }

    function prevSlide() {
        const track = getCarouselTrack();
        if (!track || !track.children.length) return;
        const totalSlides = track.children.length;
        const visibleSlides = getVisibleSlidesCount();
        const maxIndex = Math.max(0, totalSlides - visibleSlides);

        currentSlideIndex = currentSlideIndex <= 0 ? maxIndex : currentSlideIndex - 1;
        updateCarousel();
    }

    function goToSlide(index) {
        currentSlideIndex = index;
        updateCarousel();
    }

    function selectMoveType(btn, typeName) {
        document.querySelectorAll('.move-type-btn').forEach((b) => {
            b.classList.remove('active', 'border-admGold', 'bg-admGold/20', 'text-admGold');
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

    function bootLongDistance() {
        if (typeof activeCleanup === 'function') {
            activeCleanup();
            activeCleanup = null;
        }

        currentSlideIndex = 0;
        const cleanups = [];

        // 1. Reveal all .adm-reveal blocks immediately / on intersect with zero risk of blank sections
        const revealElements = document.querySelectorAll('.adm-reveal');
        revealElements.forEach((el) => el.classList.add('adm-active'));

        // 2. Initialize Carousel if present
        const track = getCarouselTrack();
        if (track) {
            window.addEventListener('resize', updateCarousel);
            cleanups.push(() => window.removeEventListener('resize', updateCarousel));

            const resizeInitTimer = setTimeout(updateCarousel, 50);
            cleanups.push(() => clearTimeout(resizeInitTimer));

            const prevBtn = document.getElementById('carousel-prev');
            const nextBtn = document.getElementById('carousel-next');

            if (prevBtn) {
                prevBtn.onclick = function (e) {
                    e.preventDefault();
                    prevSlide();
                    resetAutoPlay();
                };
            }
            if (nextBtn) {
                nextBtn.onclick = function (e) {
                    e.preventDefault();
                    nextSlide();
                    resetAutoPlay();
                };
            }

            startAutoPlay();
            cleanups.push(stopAutoPlay);

            const outerBox = track.closest('.adm-carousel-box') || track.parentElement;
            if (outerBox) {
                outerBox.addEventListener('mouseenter', stopAutoPlay);
                outerBox.addEventListener('mouseleave', startAutoPlay);
                cleanups.push(() => {
                    outerBox.removeEventListener('mouseenter', stopAutoPlay);
                    outerBox.removeEventListener('mouseleave', startAutoPlay);
                });
            }
        }

        // 3. Lightbox Listeners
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

    // Window scope bindings
    window.prevSlide = prevSlide;
    window.nextSlide = nextSlide;
    window.goToSlide = goToSlide;
    window.toggleFaq = toggleFaq;
    window.selectMoveType = selectMoveType;
    window.openLightbox = openLightbox;
    window.closeLightbox = closeLightbox;
    window.__bootLongDistance = bootLongDistance;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootLongDistance);
    } else {
        bootLongDistance();
    }
})();
