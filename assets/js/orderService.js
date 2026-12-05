// ===================== ЛР №18: демонстрація Shallow vs Deep Copy =====================
function runCopyExperiment() {
  const originalOrder = {
    id: 'ORD-100',
    createdAt: new Date(),
    customer: {
      name: 'Олена',
      address: { city: 'Київ' }
    },
    extraNote: undefined
  };

  // 1. Поверхнева копія (Spread): копіюється лише верхній рівень
  const shallowCopy = { ...originalOrder };
  shallowCopy.customer.address.city = 'Львів';

  console.log('Оригінал після зміни shallowCopy:', originalOrder.customer.address.city);

  // Повертаємо початкове значення для чистоти тесту
  originalOrder.customer.address.city = 'Київ';

  // 2. Клонування через JSON: втрачає Date (стає рядком) і видаляє undefined
  const jsonCopy = JSON.parse(JSON.stringify(originalOrder));
  console.log('JSON createdAt instanceof Date:', jsonCopy.createdAt instanceof Date); // false
  console.log('JSON has extraNote:', Object.hasOwn(jsonCopy, 'extraNote'));           // false

  // 3. Сучасний стандарт structuredClone(): повна ізоляція та збереження Date
  const deepCopy = structuredClone(originalOrder);
  deepCopy.customer.address.city = 'Одеса';

  console.log('Оригінал після зміни deepCopy:', originalOrder.customer.address.city); // 'Київ'
  console.log('deepCopy createdAt instanceof Date:', deepCopy.createdAt instanceof Date); // true
  console.log('deepCopy has extraNote:', Object.hasOwn(deepCopy, 'extraNote'));           // true
}

// ===================== ЛР №18: утиліти ключів та заморожування =====================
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

// Додаткове завдання: зворотна трансформація snake_case -> camelCase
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

// Додаткове завдання: порівняння двох об'єктів та повернення лише змінених полів
function diffObjects(prevObj = {}, nextObj = {}) {
  const changes = {};
  for (const [key, nextVal] of Object.entries(nextObj)) {
    if (!Object.hasOwn(prevObj, key) || prevObj[key] !== nextVal) {
      changes[key] = nextVal;
    }
  }
  return changes;
}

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

// ===================== ЛР №18: сервісний шар замовлення =====================
class OrderProcessingService {
  constructor({
    apiEndpoint = 'https://api.techshop.ua/v1/orders',
    allowedPaymentMethods = ['card_online', 'cash_on_delivery', 'apple_pay'],
    currency = 'UAH'
  } = {}) {
    this.apiEndpoint = apiEndpoint;
    this.currency = currency;
    this.allowedPaymentMethods = Object.freeze([...allowedPaymentMethods]);
  }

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

  prepareRequestPayload(orderDTO) {
    return {
      url: this.apiEndpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json'
      },
      body: JSON.stringify(orderDTO)
    };
  }

  parseServerResponse(rawJsonResponse) {
    const orderId = rawJsonResponse?.data?.order_id ?? 'UNKNOWN';
    const status = rawJsonResponse?.status ?? 500;
    const isSuccess = rawJsonResponse?.success === true;

    if (!rawJsonResponse || !isSuccess || Object.hasOwn(rawJsonResponse, 'error')) {
      const errorMessage =
        rawJsonResponse?.error?.message ?? 'Помилка обробки замовлення сервером';
      return {
        success: false,
        status,
        error: errorMessage
      };
    }

    return {
      success: true,
      orderId,
      status,
      confirmationMessage: `Дякуємо! Ваше замовлення #${orderId} успішно сформовано.`
    };
  }
}