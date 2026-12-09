### Фрагменти коду

## 1. Підключення CDN

```html
<link rel="stylesheet" href="[https://cdn.jsdelivr.net/npm/swiper@11.1.14/swiper-bundle.min.css](https://cdn.jsdelivr.net/npm/swiper@11.1.14/swiper-bundle.min.css)" crossorigin="anonymous">
<link rel="stylesheet" href="[https://unpkg.com/aos@2.3.4/dist/aos.css](https://unpkg.com/aos@2.3.4/dist/aos.css)" crossorigin="anonymous">
<link rel="stylesheet" href="[https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.css](https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.css)" crossorigin="anonymous">
```

## 2. функція initPromoSlider()
```js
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
```

## 3. Фунція refreshIcons()
```js
function refreshIcons() {
  if (typeof window.lucide !== 'undefined' && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}
```

## 4. Функція showToast()
```js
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
```

### Скріншоти 

## 1. Оновлений інтерфейс (нічна тема)
![](screenshot/laba19_1.png)
## 2. Оновлений інтерфейс (денна тема)
![](screenshot/laba19_1.png)
## 3. toast-сповіщення
![](screenshot/laba19_1.png)
## 4. вкладки Network
![](screenshot/laba19_1.png)

### Відповіді на питання:
## 1.CDN: мережа серверів для швидкої доставки файлів. Плюси - швидкість, кеш, не треба збирач; мінуси - залежність від інтернету та стороннього сервера.
## 2.Фіксація версії: щоб @latest не підвантажив несумісне оновлення і не зламав сайт.
## 3.integrity і crossorigin: integrity перевіряє хеш файлу від підміни на сервері, а crossorigin="anonymous" дозволяє цю CORS-перевірку без cookies.
## 4.Порядок підключення: CSS підключають до style.css, щоб свої стилі мали вищий пріоритет; JS — до наших скриптів, щоб об'єкти бібліотек уже існували.
## 5.Повторні createIcons() і AOS.refresh(): бо innerHTML створює нові DOM-елементи, які треба заново перетворити на SVG та прорахувати для анімації скролу.
## 6.Перевірка typeof ... !== 'undefined': щоб при збої CDN не вилетіла помилка ReferenceError і продовжив працювати решта сайту
## 7.CDN vs npm: CDN — для швидких прототипів і навчальних проєктів без збірки; npm + збирач — для великих проєктів із бандлами та автономністю.
