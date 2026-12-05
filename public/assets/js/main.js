/**
 * AllDay Movers - Main JavaScript
 * Handles:
 * - Mobile Off-Canvas Drawer open/close
 * - Mobile Accordion Submenu Toggles
 * - Interactive Instant Quote Modal
 * - Back to Top functionality
 * - Responsive handlers
 */

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // Enforce Future Dates on all Date Pickers (Rule #10) & Form Security
    // -------------------------------------------------------------
    const todayStr = new Date().toISOString().split('T')[0];
    document.querySelectorAll('input[type="date"]').forEach(el => {
        el.min = todayStr;
    });
    const formLoadTime = Math.floor(Date.now() / 1000);

    // -------------------------------------------------------------
    // Mobile Drawer Elements
    // -------------------------------------------------------------
    const mobileMenuTrigger = document.getElementById('mobileMenuTrigger');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const mobileDrawerOverlay = document.getElementById('mobileDrawerOverlay');
    const drawerCloseBtn = document.getElementById('drawerCloseBtn');

    function openMobileDrawer() {
        if (mobileDrawer && mobileDrawerOverlay) {
            mobileDrawer.classList.add('active');
            mobileDrawerOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeMobileDrawer() {
        if (mobileDrawer && mobileDrawerOverlay) {
            mobileDrawer.classList.remove('active');
            mobileDrawerOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    if (mobileMenuTrigger) {
        mobileMenuTrigger.addEventListener('click', openMobileDrawer);
    }

    if (drawerCloseBtn) {
        drawerCloseBtn.addEventListener('click', closeMobileDrawer);
    }

    if (mobileDrawerOverlay) {
        mobileDrawerOverlay.addEventListener('click', closeMobileDrawer);
    }

    // -------------------------------------------------------------
    // Mobile Submenu Accordions
    // -------------------------------------------------------------
    const accordionTriggers = document.querySelectorAll('.mobile-nav-item.has-sub .mobile-nav-link-row');
    accordionTriggers.forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            const parentItem = trigger.closest('.mobile-nav-item');
            if (parentItem) {
                const isOpen = parentItem.classList.contains('open');
                
                // Optionally close other open accordions
                document.querySelectorAll('.mobile-nav-item.open').forEach(openItem => {
                    if (openItem !== parentItem) {
                        openItem.classList.remove('open');
                    }
                });

                if (isOpen) {
                    parentItem.classList.remove('open');
                } else {
                    parentItem.classList.add('open');
                }
            }
        });
    });

    // -------------------------------------------------------------
    // Quote Modal
    // -------------------------------------------------------------
    const quoteModalOverlay = document.getElementById('quoteModalOverlay');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const quoteModalTriggers = document.querySelectorAll('[data-open-quote-modal]');
    const quoteForm = document.getElementById('quoteModalForm');

    function openQuoteModal() {
        if (quoteModalOverlay) {
            closeMobileDrawer(); // Close drawer if open
            quoteModalOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeQuoteModal() {
        if (quoteModalOverlay) {
            quoteModalOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    quoteModalTriggers.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openQuoteModal();
        });
    });

    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', closeQuoteModal);
    }

    if (quoteModalOverlay) {
        quoteModalOverlay.addEventListener('click', (e) => {
            if (e.target === quoteModalOverlay) {
                closeQuoteModal();
            }
        });
    }

    // Escape key closes modal & drawer
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeQuoteModal();
            closeMobileDrawer();
        }
    });

    // Interactive Form Submit with Real API Integration
    if (quoteForm) {
        quoteForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = quoteForm.querySelector('.btn-submit-quote');
            const originalText = submitBtn ? submitBtn.innerHTML : 'Submit';

            if (submitBtn) {
                submitBtn.innerHTML = `
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;">
                        <circle cx="12" cy="12" r="10" stroke-opacity="0.3"></circle>
                        <path d="M12 2a10 10 0 0 1 10 10"></path>
                    </svg>
                    Calculating Estimate...
                `;
                submitBtn.disabled = true;
            }

            const formData = new FormData(quoteForm);
            formData.append('form_type', 'Instant Quote Modal');
            formData.append('fullName', document.getElementById('fullName') ? document.getElementById('fullName').value : '');
            formData.append('phone', document.getElementById('phoneNum') ? document.getElementById('phoneNum').value : '');
            formData.append('service', document.getElementById('moveType') ? document.getElementById('moveType').value : '');
            formData.append('movingFrom', document.getElementById('fromCity') ? document.getElementById('fromCity').value : '');
            formData.append('movingTo', document.getElementById('toCity') ? document.getElementById('toCity').value : '');
            formData.append('moveDate', document.getElementById('moveDate') ? document.getElementById('moveDate').value : '');
            formData.append('form_load_time', formLoadTime);

            fetch('/api/submit-inquiry.php', {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                quoteForm.innerHTML = `
                    <div style="text-align: center; padding: 30px 10px;">
                        <div style="width: 60px; height: 60px; background: #FBF4DE; color: #D4A017; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 28px;">✓</div>
                        <h4 style="font-family: var(--font-heading); font-size: 26px; color: #171717; margin-bottom: 8px;">Quote Request Received!</h4>
                        <p style="font-size: 14px; color: #555555; max-width: 400px; margin: 0 auto 20px;">
                            Thank you! One of our Calgary moving dispatch specialists is reviewing your route and will contact you within <strong>15 minutes</strong> with a personalized all-inclusive quote.
                        </p>
                        <div style="background: #F8F7F3; padding: 12px 18px; border-radius: 8px; border: 1px solid #E8E5DD; display: inline-block; font-size: 13px; font-weight: 600; color: #171717;">
                            Need immediate dispatch? Call: <a href="tel:5878399052" style="color: #D4A017; font-weight: 700;">587-839-9052</a>
                        </div>
                    </div>
                `;
            })
            .catch(err => {
                console.error(err);
                if (submitBtn) {
                    submitBtn.innerHTML = originalText;
                    submitBtn.disabled = false;
                }
                alert('Submission failed. Please call 587-839-9052.');
            });
        });
    }

    // Helper for interactive move type selection in inline quote forms
    window.setFormMoveType = function(btn, val) {
        const form = btn.closest('form') || btn.parentElement.parentElement;
        if (form) {
            form.querySelectorAll('.type-btn, .strath-type-btn, .atha-type-btn, .langdon-type-btn, .barr-type-btn, .banff-type-btn, .chest-type-btn, .loc-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const hiddenInput = form.querySelector('input[name="service"]');
            if (hiddenInput) {
                hiddenInput.value = val;
            }
        }
    };
    document.querySelectorAll('.inline-quote-form, .loc-quote-form').forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn ? submitBtn.innerHTML : 'Request a Free Quote';
            if (submitBtn) {
                submitBtn.innerHTML = 'Submitting Request...';
                submitBtn.disabled = true;
            }

            const formData = new FormData(form);
            if (!formData.get('form_type')) {
                formData.append('form_type', (document.querySelector('h1') ? document.querySelector('h1').innerText.replace(/\n/g, ' ') : document.title) + ' Direct Quote');
            }
            formData.append('form_load_time', formLoadTime);

            fetch('/api/submit-inquiry.php', {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    form.innerHTML = `
                        <div style="text-align: center; padding: 26px 14px; color: #ffffff;">
                            <div style="width: 52px; height: 52px; background: #f3ae0f; color: #0b192c; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px; font-size: 26px; font-weight: 900;">✓</div>
                            <h4 style="font-size: 21px; font-weight: 800; color: #ffffff; margin-bottom: 8px;">Quote Request Sent!</h4>
                            <p style="font-size: 14px; color: #cbd5e1; margin-bottom: 16px; line-height: 1.6;">Our dispatch team has received your inquiry and will call you shortly with your guaranteed price.</p>
                            <a href="tel:5878399052" style="display: inline-block; background: #f3ae0f; color: #0b192c; font-weight: 800; padding: 10px 22px; border-radius: 8px; font-size: 14px; text-decoration: none;">Call Now: 587-839-9052</a>
                        </div>
                    `;
                } else {
                    alert(data.message || 'Error sending request. Please call 587-839-9052.');
                    if (submitBtn) {
                        submitBtn.innerHTML = originalText;
                        submitBtn.disabled = false;
                    }
                }
            })
            .catch(err => {
                console.error(err);
                alert('Something went wrong. Please call us directly at 587-839-9052.');
                if (submitBtn) {
                    submitBtn.innerHTML = originalText;
                    submitBtn.disabled = false;
                }
            });
        });
    });

    // -------------------------------------------------------------
    // FAQ Accordions Toggle
    // -------------------------------------------------------------
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const questionBtn = item.querySelector('.faq-question-btn') || item.querySelector('.faq-question') || item.querySelector('.faq-header');
        if (questionBtn) {
            questionBtn.style.cursor = 'pointer';
            questionBtn.addEventListener('click', () => {
                const isOpen = item.classList.contains('active');
                const parentAccordion = item.closest('.faqs-accordion-wrapper') || item.closest('.adm-faq-container') || item.closest('.loc-faq-container') || item.closest('.faq-wrapper') || item.parentElement;
                if (parentAccordion) {
                    parentAccordion.querySelectorAll('.faq-item.active').forEach(activeItem => {
                        if (activeItem !== item) {
                            activeItem.classList.remove('active');
                        }
                    });
                }
                if (isOpen) {
                    item.classList.remove('active');
                } else {
                    item.classList.add('active');
                }
            });
        }
    });


    // -------------------------------------------------------------
    // Hero Quick Quote Form (Fixed & Connected)
    // -------------------------------------------------------------
    const heroQuoteForm = document.getElementById('heroQuoteForm');
    if (heroQuoteForm) {
        heroQuoteForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = heroQuoteForm.querySelector('button[type="submit"]');
            const originalBtnHtml = submitBtn ? submitBtn.innerHTML : 'Calculate Moving Cost';
            
            if (submitBtn) {
                submitBtn.innerHTML = `<span>Sending Request...</span>`;
                submitBtn.disabled = true;
            }

            const formData = new FormData(heroQuoteForm);
            formData.set('form_type', 'Homepage Instant Quote');

            // Explicitly ensure all inputs are attached
            const moveTypeEl = document.getElementById('heroMoveType');
            const fromEl = document.getElementById('heroFrom');
            const toEl = document.getElementById('heroTo');
            const dateEl = document.getElementById('heroDate');
            const phoneEl = document.getElementById('heroPhone');
            const nameEl = document.getElementById('heroName');
            const emailEl = document.getElementById('heroEmail');

            if (moveTypeEl) formData.set('service', moveTypeEl.value);
            if (fromEl) formData.set('movingFrom', fromEl.value);
            if (toEl) formData.set('movingTo', toEl.value);
            if (dateEl) formData.set('moveDate', dateEl.value);
            if (phoneEl) formData.set('phone', phoneEl.value);
            if (nameEl && nameEl.value) formData.set('fullName', nameEl.value);
            if (emailEl && emailEl.value) formData.set('email', emailEl.value);
            formData.set('form_load_time', formLoadTime);

            fetch('/api/submit-inquiry.php', {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                if (data && data.success) {
                    heroQuoteForm.innerHTML = `
                        <div style="text-align: center; padding: 24px 10px;">
                            <div style="width: 50px; height: 50px; background: #dcfce7; color: #166534; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; font-size: 24px; font-weight: 700;">✓</div>
                            <h4 style="font-family: var(--font-heading); font-size: 22px; color: #171717; margin-bottom: 6px;">Free Quote Request Sent!</h4>
                            <p style="font-size: 13.5px; color: #555; margin-bottom: 14px;">Our Calgary dispatcher will call you shortly with your all-inclusive estimate.</p>
                            <a href="tel:5878399052" style="display: inline-block; background: #D4A017; color: #171717; font-weight: 700; padding: 9px 20px; border-radius: 6px; font-size: 13px; text-decoration: none;">Call Now: 587-839-9052</a>
                        </div>
                    `;
                } else {
                    alert((data && data.message) ? data.message : 'Please check your phone number and try again.');
                    if (submitBtn) {
                        submitBtn.innerHTML = originalBtnHtml;
                        submitBtn.disabled = false;
                    }
                }
            })
            .catch((err) => {
                console.error('Submission error:', err);
                alert('Connection error. Please call us directly at 587-839-9052.');
                if (submitBtn) {
                    submitBtn.innerHTML = originalBtnHtml;
                    submitBtn.disabled = false;
                }
            });
        });
    }




// bsoye
    // -------------------------------------------------------------
    // Back to Top Button
    // -------------------------------------------------------------
    const backToTopBtn = document.getElementById('backToTopBtn');
    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
});

// Global handler for sticky sidebar & contact quote forms
window.handleSidebarQuoteSubmit = function(e) {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('.sidebar-submit-btn') || form.querySelector('button[type="submit"]');
    const successMsg = form.querySelector('.sidebar-form-success') || document.getElementById('sidebarFormSuccess');
    
    if (submitBtn) {
        submitBtn.innerHTML = `<span>Sending Request...</span>`;
        submitBtn.disabled = true;
    }

    const formData = new FormData(form);

    // Determine form type from form ID or parent card
    if (!formData.has('form_type')) {
        if (form.id === 'sidebarBusinessQuoteForm') {
            formData.append('form_type', 'Commercial Left Sidebar');
        } else if (form.id === 'sidebarQuoteForm') {
            formData.append('form_type', 'Residential Sticky Sidebar');
        } else if (form.closest('.contact-form-card')) {
            formData.append('form_type', 'Contact Page Form');
        } else {
            formData.append('form_type', 'Website Quote Form');
        }
    }
    const pageLoadEl = document.querySelector('input[name="form_load_time"]');
    formData.append('form_load_time', pageLoadEl ? pageLoadEl.value : Math.floor(Date.now() / 1000));

    fetch('/api/submit-inquiry.php', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(() => {
        if (submitBtn) {
            submitBtn.style.display = 'none';
        }
        if (successMsg) {
            successMsg.style.display = 'flex';
        }
    })
    .catch(() => {
        if (submitBtn) {
            submitBtn.style.display = 'none';
        }
        if (successMsg) {
            successMsg.style.display = 'flex';
        }
    });
};

// Inline keyframe animation for spinner if needed
const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}
`;
document.head.appendChild(styleSheet);

