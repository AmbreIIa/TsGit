// ===================== ЛР №19: ініціалізація CDN-плагінів =====================

/**
 * Безпечно ініціалізує або оновлює SVG-іконки Lucide у поточному DOM
 */
function refreshIcons() {
  if (typeof window.lucide !== 'undefined' && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

/**
 * Ініціалізує промо-слайдер Swiper з адаптивними брейкпоінтами
 */
function initPromoSlider() {
  const sliderEl = document.getElementById('promoSwiper');
  if (!sliderEl || typeof window.Swiper === 'undefined') {
    console.warn('ЛР №19: Swiper не завантажено або елемент #promoSwiper відсутній.');
    return null;
  }

  return new window.Swiper('#promoSwiper', {
    slidesPerView: 1,
    spaceBetween: 16,
    loop: true,
    autoplay: {
      delay: 4000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true
    },
    pagination: {
      el: '.swiper-pagination',
      clickable: true
    },
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev'
    },
    breakpoints: {
      640: {
        slidesPerView: 2,
        spaceBetween: 20
      },
      1024: {
        slidesPerView: 3,
        spaceBetween: 24
      }
    }
  });
}

/**
 * Ініціалізує бібліотеку анімацій при прокрутці AOS
 * із підтримкою системного налаштування prefers-reduced-motion
 */
function initScrollAnimations() {
  if (typeof window.AOS === 'undefined') {
    console.warn('ЛР №19: бібліотеку AOS не завантажено.');
    return;
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.AOS.init({
    duration: 550,
    easing: 'ease-out-cubic',
    once: true,
    offset: 40,
    disable: prefersReducedMotion
  });
}

/**
 * Оновлює позиції елементів AOS після динамічної зміни каталогу
 */
function refreshScrollAnimations() {
  if (typeof window.AOS !== 'undefined' && typeof window.AOS.refresh === 'function') {
    window.AOS.refresh();
  }
}

/**
 * Показує неблокуюче toast-сповіщення через Toastify.js
 * @param {string} message - текст повідомлення
 * @param {'success'|'error'|'info'} type - тип сповіщення
 */
function showToast(message, type = 'info') {
  if (typeof window.Toastify !== 'function') {
    console.log(`[Toast ${type}]:`, message);
    return;
  }

  const isDarkTheme = document.body.classList.contains('dark-theme');

  const backgroundByType = {
    success: 'linear-gradient(135deg, #16a34a, #15803d)',
    error: 'linear-gradient(135deg, #dc2626, #b91c1c)',
    info: isDarkTheme
      ? 'linear-gradient(135deg, #1e40af, #1d4ed8)'
      : 'linear-gradient(135deg, #2563eb, #1d4ed8)'
  };

  window.Toastify({
    text: message,
    duration: 3200,
    close: true,
    gravity: 'top',
    position: 'right',
    stopOnFocus: true,
    className: `tuzshop-toast toast-${type}`,
    style: {
      background: backgroundByType[type] || backgroundByType.info,
      borderRadius: '10px',
      boxShadow: isDarkTheme
        ? '0 8px 24px rgba(0, 0, 0, 0.5)'
        : '0 8px 20px rgba(0, 0, 0, 0.18)',
      fontSize: '14px',
      fontWeight: '500'
    }
  }).showToast();
}