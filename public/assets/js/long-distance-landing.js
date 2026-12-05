/**
 * AllDay Movers - Long Distance & Corporate Landing Pages JavaScript
 * Covers:
 * - Employee Relocation (/employee-relocation/)
 * - Interprovincial Moving (/interprovincial-moving/)
 * - Long-Distance Moving & Packing (/long-distance-moving-and-packing/)
 * 
 * Features:
 * 1. Scroll Reveal Animations (IntersectionObserver)
 * 2. Interactive Move Type Selector
 * 3. Responsive 3-Card Carousel Slider with Auto-Play & Touch Navigation
 * 4. Zero-Lag FAQ Accordion System
 * 5. Lightbox Modal Viewer
 */

let currentSlideIndex = 0;
let carouselTimer = null;

function bootLongDistance() {
    // 1. Scroll Reveal Observer
    const revealElements = document.querySelectorAll('.adm-reveal');
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('adm-active');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });

        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('adm-active'));
    }

    // 2. Initialize Carousel if present
    initCarousel();

    // 3. Close Lightbox on Backdrop Click or ESC Key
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

// Ensure execution even if DOMContentLoaded already fired
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootLongDistance);
} else {
    bootLongDistance();
}

// ==========================================
// 2. Move Type Selector
// ==========================================
function selectMoveType(btn, typeName) {
    document.querySelectorAll('.move-type-btn').forEach(b => {
        b.classList.remove('active', 'border-admGold', 'bg-admGold/20', 'text-admGold');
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
function getCarouselTrack() {
    return document.getElementById('carousel-track');
}

function getVisibleSlidesCount() {
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 640) return 2;
    return 1;
}

function initCarousel() {
    const track = getCarouselTrack();
    if (!track) return;

    window.addEventListener('resize', updateCarousel);
    setTimeout(updateCarousel, 50);

    // Bind prev / next buttons if they exist
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');

    if (prevBtn) {
        prevBtn.onclick = function(e) {
            e.preventDefault();
            prevSlide();
            resetAutoPlay();
        };
    }
    if (nextBtn) {
        nextBtn.onclick = function(e) {
            e.preventDefault();
            nextSlide();
            resetAutoPlay();
        };
    }

    // Auto-advance carousel every 4.5 seconds
    startAutoPlay();

    // Pause on hover
    const outerBox = track.closest('.adm-carousel-box') || track.parentElement;
    if (outerBox) {
        outerBox.addEventListener('mouseenter', stopAutoPlay);
        outerBox.addEventListener('mouseleave', startAutoPlay);
    }
}

function startAutoPlay() {
    stopAutoPlay();
    carouselTimer = setInterval(function () {
        nextSlide();
    }, 4500);
}

function stopAutoPlay() {
    if (carouselTimer) {
        clearInterval(carouselTimer);
        carouselTimer = null;
    }
}

function resetAutoPlay() {
    stopAutoPlay();
    startAutoPlay();
}

function updateCarousel() {
    const track = getCarouselTrack();
    if (!track || !track.children.length) return;

    const slides = track.children;
    const totalSlides = slides.length;
    const visibleSlides = getVisibleSlidesCount();
    const maxIndex = Math.max(0, totalSlides - visibleSlides);

    if (currentSlideIndex > maxIndex) {
        currentSlideIndex = maxIndex;
    }
    if (currentSlideIndex < 0) {
        currentSlideIndex = 0;
    }

    const firstSlide = slides[0];
    const trackStyles = window.getComputedStyle(track);
    const gap = parseFloat(trackStyles.gap) || 16;
    const slideWidth = firstSlide.getBoundingClientRect().width;
    const shiftAmount = currentSlideIndex * (slideWidth + gap);

    track.style.transform = `translateX(-${shiftAmount}px)`;

    // Update Dots Container (#carousel-dots)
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

function nextSlide() {
    const track = getCarouselTrack();
    if (!track) return;
    const totalSlides = track.children.length;
    const visibleSlides = getVisibleSlidesCount();
    const maxIndex = Math.max(0, totalSlides - visibleSlides);

    currentSlideIndex = (currentSlideIndex >= maxIndex) ? 0 : currentSlideIndex + 1;
    updateCarousel();
}

function prevSlide() {
    const track = getCarouselTrack();
    if (!track) return;
    const totalSlides = track.children.length;
    const visibleSlides = getVisibleSlidesCount();
    const maxIndex = Math.max(0, totalSlides - visibleSlides);

    currentSlideIndex = (currentSlideIndex <= 0) ? maxIndex : currentSlideIndex - 1;
    updateCarousel();
}

function goToSlide(index) {
    currentSlideIndex = index;
    updateCarousel();
}

// ==========================================
// 4. Zero-Lag FAQ Accordion
// ==========================================
function toggleFaq(btn) {
    const item = btn.closest('.faq-item');
    if (!item) return;

    const isActive = item.classList.contains('active');

    // Close other items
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

// Window scope bindings
window.prevSlide = prevSlide;
window.nextSlide = nextSlide;
window.goToSlide = goToSlide;
window.toggleFaq = toggleFaq;
window.selectMoveType = selectMoveType;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
