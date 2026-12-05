## 1. Фрагменти коду
 
### convertKeysToSnakeCase()
```js
function toSnakeCase(str) {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}
 
function convertKeysToSnakeCase(data) {
  if (Array.isArray(data)) {
    return data.map(item => convertKeysToSnakeCase(item));
  }
 
  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toSnakeCase(key),
        convertKeysToSnakeCase(value)
      ])
    );
  }
 
  return data;
}
```
  
### deepFreeze()
```js
function deepFreeze(targetObject) {
  if (targetObject === null || typeof targetObject !== 'object') {
    return targetObject;
  }
 
  const propNames = Object.getOwnPropertyNames(targetObject);
 
  for (const name of propNames) {
    const value = targetObject[name];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }
 
  return Object.freeze(targetObject);
}
```
 
### buildOrderDTO()
```js
  buildOrderDTO(rawFormData, rawCartItems) {
    // 1. Ізолюємо кошик через structuredClone
    const safeCart = structuredClone(rawCartItems);
 
    if (!Array.isArray(safeCart) || safeCart.length === 0) {
      throw new Error('Неможливо оформити порожнє замовлення!');
    }
 
    // 2. Деструктуризація полів форми з перейменуванням та дефолтами
    const {
      client_name: rawName = '',
      client_phone: rawPhone = '',
      client_email: rawEmail = '',
      delivery_city: rawCity = '',
      delivery_branch: rawBranch = '',
      payment_type: rawPayment = 'card_online',
      order_comment: rawComment = '',
      promo_code: rawPromo = ''
    } = rawFormData || {};
 
    // 3. Санітизація даних покупця
    const cleanCustomer = {
      fullName: rawName.trim().replace(/\s+/g, ' '),
      phone: rawPhone.replace(/[^\d+]/g, '').trim(),
      email: rawEmail.trim().toLowerCase()
    };
 
    if (!cleanCustomer.fullName || cleanCustomer.phone.length < 10) {
      throw new Error('Перевірте коректність імені та номера телефону!');
    }
 
    // 4. Перевірка методу оплати за білим списком
    const paymentMethod = this.allowedPaymentMethods.includes(rawPayment)
      ? rawPayment
      : 'card_online';
 
    // 5. Нормалізація товарів кошика
    const cleanItems = safeCart.map(({ id, quantity = 1, price }) => {
      const parsedQty = Number.parseInt(quantity, 10);
      const parsedPrice = Number.parseFloat(price);
 
      if (Number.isNaN(parsedQty) || parsedQty <= 0) {
        throw new Error(`Некоректна кількість товару з ID ${id}`);
      }
 
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        throw new Error(`Некоректна ціна товару з ID ${id}`);
      }
 
      return {
        productId: id,
        quantity: parsedQty,
        clientUnitCost: Number(parsedPrice.toFixed(2))
      };
    });
 
    // 6. Збирання проміжного клієнтського об'єкта (camelCase)
    const parsedBranch = Number.parseInt(rawBranch, 10);
    const clientOrderObject = {
      customer: cleanCustomer,
      delivery: {
        city: rawCity.trim(),
        branchId: Number.isInteger(parsedBranch) && parsedBranch > 0 ? parsedBranch : null
      },
      paymentMethod,
      comment: rawComment.trim() || null,
      promoCode: rawPromo.trim() ? rawPromo.trim().toUpperCase() : null,
      items: cleanItems,
      currency: this.currency,
      clientTimestamp: new Date().toISOString()
    };
 
    // 7. Видалення необов'язкових null-властивостей на верхньому рівні
    const sanitizedOrder = Object.fromEntries(
      Object.entries(clientOrderObject).filter(([_, value]) => value !== null)
    );
 
    // 8. Конвертація ключів у snake_case для бекенда
    const serverPayloadDTO = convertKeysToSnakeCase(sanitizedOrder);
 
    // 9. Глибоке заморожування перед поверненням
    return deepFreeze(serverPayloadDTO);
  }
```
  
### Обробник відправки форми
```js
if (orderForm) {
  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();
 
    // Збираємо всі поля форми через FormData у звичайний об'єкт
    const rawFormData = Object.fromEntries(new FormData(orderForm).entries());
 
    const cleanName = (rawFormData.client_name || '').trim().replace(/\s+/g, ' ');
    const cleanPhone = (rawFormData.client_phone || '').replace(/[^\d+]/g, '');
    const cleanEmail = (rawFormData.client_email || '').trim().toLowerCase();
 
    const cleanCity = (rawFormData.delivery_city || '').trim();
 
    if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail, cleanCity)) {
      return;
    }
 
    try {
      // 1. Формуємо захищений заморожений DTO без мутації кошика
      const orderDTO = orderService.buildOrderDTO(rawFormData, cart);
 
      // 2. Готуємо конфігурацію HTTP-запиту
      const requestConfig = orderService.prepareRequestPayload(orderDTO);
      lastGeneratedDtoJson = JSON.stringify(orderDTO, null, 2);
 
      console.log('ЛР №18 — Заморожений DTO:', orderDTO);
      console.log('ЛР №18 — Payload для fetch():', requestConfig);
 
      if (dtoPreviewOutput) {
        dtoPreviewOutput.textContent = lastGeneratedDtoJson;
      }
 
      // 3. Симуляція відповіді бекенда та її безпечний розбір
      const mockServerResponse = {
        success: true,
        status: 201,
        data: {
          order_id: `ORD-${Date.now()}`,
          created_at: new Date().toISOString()
        }
      };
 
      const result = orderService.parseServerResponse(mockServerResponse);
 
      if (result.success) {
        alert(result.confirmationMessage);
        clearCart();
        sessionStorage.removeItem(DRAFT_ORDER_KEY);
        orderForm.reset();
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Помилка підготовки замовлення:', error.message);
      alert(error.message);
    }
  });
}
```
 
## 2. Скріншоти
 
### Результат runCopyExperiment()
![Результат роботи скрипта](screnshots/laba18_1.png)
 
Очікуваний вивід:
```
Оригінал після зміни shallowCopy: Львів
JSON createdAt instanceof Date: false
JSON has extraNote: false
Оригінал після зміни deepCopy: Київ
deepCopy createdAt instanceof Date: true
deepCopy has extraNote: true
```
 
### Попередній перегляд DTO
![DTO у форматі snake_case](screenshots/laba18_4.png)
 
### Перевірка Object.isFrozen()
Команди для консолі:
```js
const dto = orderService.buildOrderDTO({ client_name: 'Іван Петренко', client_phone: '+380971234567' }, cart);
Object.isFrozen(dto.customer);   // true
Object.isFrozen(dto.items[0]);   // true
dto.items[0].quantity = 999;
dto.items[0].quantity;           // значення не змінилося
```
![Результат роботи скрипта](screnshots/laba18_2.png)
 
## 3. Відповіді на контрольні запитання
 
**1. Stack і Heap. Чому `===` повертає `false`?**
У спрощеній моделі в стеку зберігаються кадри викликів, локальні примітиви та посилання, а в купі зберігаються об’єкти. `===` для об’єктів порівнює посилання, а не вміст. Два окремо створені об’єкти мають різні посилання, тому результат `false`.
 
**2. Чому властивості `const`-об’єкта можна змінювати? `Object.freeze()` і `deepFreeze()`.**
`const` забороняє лише переприсвоєння змінної, а сам об’єкт лишається змінним. `Object.freeze()` заморожує тільки перший рівень. `deepFreeze()` (власна функція) рекурсивно заморожує також усі вкладені об’єкти та масиви.
 
**3. Коли достатньо поверхневого копіювання, а коли потрібне глибоке?**
Поверхневого достатньо, коли об’єкт плоский або змінюється лише верхній рівень. Також у незмінних оновленнях, де кожен змінюваний рівень копіюється окремо. Глибоке потрібне, коли копію з вкладеними структурами треба повністю ізолювати від оригіналу.
 
**4. Обмеження `JSON.parse(JSON.stringify())` та переваги `structuredClone()`.**
JSON-спосіб перетворює `Date` на рядок, пропускає у властивостях `undefined`, функції та символи, перетворює `NaN` та `Infinity` на `null`, не зберігає вміст `Map` і `Set`, падає на циклічних посиланнях та `BigInt`. `structuredClone()` зберігає `Date`, `Map`, `Set`, `undefined`, `BigInt` і циклічні посилання. Проте він не клонує функції та DOM-вузли й не зберігає прототипи класів.
 
**5. Навіщо поєднувати `Object.entries()` та `Object.fromEntries()` з `.map()` і `.filter()`?**
`entries()` перетворює об’єкт на масив пар «ключ, значення». `map()` змінює пари, `filter()` відсіює зайві, а `fromEntries()` збирає новий об’єкт без мутації старого.
 
**6. Патерн Options Object і роль `= {}`.**
Функція приймає один об’єкт налаштувань і деструктурує його. Порядок аргументів не важливий, а для полів можна задати типові значення. `= {}` дозволяє викликати функцію без аргументу: без нього деструктуризація `undefined` спричинить `TypeError`.
 
**7. Що таке DTO і навіщо його готувати?**
DTO (Data Transfer Object) — об’єкт для передавання даних між частинами системи. Візуальні поля бекенду не потрібні й збільшують запит. Санітизація та приведення типів дають передбачуваний формат, а `snake_case` застосовується за домовленістю з API. Сервер усе одно повинен перевіряти дані та ціни самостійно.
 
**8. Навіщо `Object.hasOwn()`, `?.` та `??`?**
`Object.hasOwn()` перевіряє власну властивість, не враховуючи прототип, і працює з об’єктами без прототипу. `?.` безпечно читає вкладене поле, якщо проміжне значення `null` або `undefined`. `??` підставляє запасне значення лише для `null` та `undefined`, тому `0`, `''` і `false` зберігаються.
 
## 4. Додаткові завдання
 
### toCamelCase() та convertKeysToCamelCase()
```js
function toCamelCase(str) {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}
 
function convertKeysToCamelCase(data) {
  if (Array.isArray(data)) {
    return data.map(item => convertKeysToCamelCase(item));
  }
 
  if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        toCamelCase(key),
        convertKeysToCamelCase(value)
      ])
    );
  }
 
  return data;
}
```
 
Перевірка: `convertKeysToCamelCase({ order_id: 1, data: { created_at: 'x' } })` повертає `{ orderId: 1, data: { createdAt: 'x' } }`.
 
### sanitizeProductForCart()
```js
function sanitizeProductForCart(product) {
  const { description, rating, ...cartSnapshot } = product;
  return {
    ...cartSnapshot,
    quantity: 1
  };
}
```
 
Перевірка: `localStorage.getItem('techshop_cart')` не містить `description` та `rating`.
 
### diffObjects()
```js
function diffObjects(prevObj = {}, nextObj = {}) {
  const changes = {};
  for (const [key, nextVal] of Object.entries(nextObj)) {
    if (!Object.hasOwn(prevObj, key) || prevObj[key] !== nextVal) {
      changes[key] = nextVal;
    }
  }
  return changes;
}
```
 
Перевірка: `diffObjects({ name: 'Іван', city: 'Київ' }, { name: 'Іван', city: 'Львів' })` повертає `{ city: 'Львів' }`. Порівняння поверхневе: вкладені об’єкти порівнюються за посиланням.
 
### Кнопка «Копіювати JSON DTO»
```js
if (copyDtoBtn) {
  copyDtoBtn.addEventListener('click', async () => {
    if (!lastGeneratedDtoJson) {
      alert('Спочатку сформуйте замовлення, щоб отримати JSON DTO.');
      return;
    }
 
    const originalText = copyDtoBtn.textContent;
    try {
      await navigator.clipboard.writeText(lastGeneratedDtoJson);
      copyDtoBtn.textContent = '✅ Скопійовано!';
    } catch (error) {
      console.error('Не вдалося скопіювати JSON DTO:', error);
      window.prompt('Скопіюйте JSON DTO вручну:', lastGeneratedDtoJson);
    }
 
    setTimeout(() => {
      copyDtoBtn.textContent = originalText;
    }, 1500);
  });
}
```
 
Перевірка: оформити замовлення, натиснути кнопку та вставити вміст буфера в редактор.
 
![Результат роботи скрипта](screnshots/laba18_3.png)
