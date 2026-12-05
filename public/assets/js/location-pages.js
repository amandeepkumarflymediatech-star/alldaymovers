/**
 * AllDay Movers - Location Landing Pages JavaScript
 * Covers: Cardston, Canmore, Beaumont, Brooks, Bonnyville, Camrose, Nanton AB
 */

let locCurrentSlideIndex = 0;
let locCarouselTimer = null;

function bootLocationPages() {
    // 1. Scroll Reveal Observer
    const revealElements = document.querySelectorAll('.loc-reveal');
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('loc-active');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });

        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('loc-active'));
    }

    // 2. Initialize Carousel
    initLocCarousel();

    // 3. Lightbox events
    const lightboxModal = document.getElementById('lightbox-modal');
    if (lightboxModal) {
        lightboxModal.addEventListener('click', function (e) {
            if (e.target === lightboxModal) {
                closeLightbox();
            }
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeLightbox();
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootLocationPages);
} else {
    bootLocationPages();
}

// ==========================================
// 2. Move Type Selector
// ==========================================
function selectMoveType(btn, typeName) {
    document.querySelectorAll('.move-type-btn').forEach(b => {
        b.classList.remove('active');
    });
    btn.classList.add('active');

    const serviceInput = document.getElementById('selected-service-type');
    if (serviceInput) {
        serviceInput.value = typeName;
    }
}

// ==========================================
// 3. Carousel Component
// ==========================================
function getLocCarouselTrack() {
    return document.getElementById('loc-carousel-track') || document.getElementById('carousel-track');
}

function getLocVisibleSlidesCount() {
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 640) return 2;
    return 1;
}

function initLocCarousel() {
    const track = getLocCarouselTrack();
    if (!track) return;

    window.addEventListener('resize', updateLocCarousel);
    setTimeout(updateLocCarousel, 50);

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

    const outerBox = track.closest('.loc-carousel-box') || track.parentElement;
    if (outerBox) {
        outerBox.addEventListener('mouseenter', stopLocAutoPlay);
        outerBox.addEventListener('mouseleave', startLocAutoPlay);
    }
}

function startLocAutoPlay() {
    stopLocAutoPlay();
    locCarouselTimer = setInterval(function () {
        nextSlide();
    }, 4500);
}

function stopLocAutoPlay() {
    if (locCarouselTimer) {
        clearInterval(locCarouselTimer);
        locCarouselTimer = null;
    }
}

function resetLocAutoPlay() {
    stopLocAutoPlay();
    startLocAutoPlay();
}

function updateLocCarousel() {
    const track = getLocCarouselTrack();
    if (!track || !track.children.length) return;

    const slides = track.children;
    const totalSlides = slides.length;
    const visibleSlides = getLocVisibleSlidesCount();
    const maxIndex = Math.max(0, totalSlides - visibleSlides);

    if (locCurrentSlideIndex > maxIndex) {
        locCurrentSlideIndex = maxIndex;
    }
    if (locCurrentSlideIndex < 0) {
        locCurrentSlideIndex = 0;
    }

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

function nextSlide() {
    const track = getLocCarouselTrack();
    if (!track) return;
    const totalSlides = track.children.length;
    const visibleSlides = getLocVisibleSlidesCount();
    const maxIndex = Math.max(0, totalSlides - visibleSlides);

    locCurrentSlideIndex = (locCurrentSlideIndex >= maxIndex) ? 0 : locCurrentSlideIndex + 1;
    updateLocCarousel();
}

function prevSlide() {
    const track = getLocCarouselTrack();
    if (!track) return;
    const totalSlides = track.children.length;
    const visibleSlides = getLocVisibleSlidesCount();
    const maxIndex = Math.max(0, totalSlides - visibleSlides);

    locCurrentSlideIndex = (locCurrentSlideIndex <= 0) ? maxIndex : locCurrentSlideIndex - 1;
    updateLocCarousel();
}

function goToSlide(index) {
    locCurrentSlideIndex = index;
    updateLocCarousel();
}

// ==========================================
// 4. Zero-Lag FAQ Accordion
// ==========================================
function toggleFaq(btn) {
    const item = btn.closest('.faq-item');
    if (!item) return;

    const isActive = item.classList.contains('active');

    document.querySelectorAll('.faq-item.active').forEach(i => {
        if (i !== item) {
            i.classList.remove('active');
        }
    });

    if (!isActive) {
        item.classList.add('active');
    } else {
        item.classList.remove('active');
    }
}

// ==========================================
// 5. Lightbox Modal Controls
// ==========================================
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

// Global scope bindings
window.prevSlide = prevSlide;
window.nextSlide = nextSlide;
window.goToSlide = goToSlide;
window.toggleFaq = toggleFaq;
window.selectMoveType = selectMoveType;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
