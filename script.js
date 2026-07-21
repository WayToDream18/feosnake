'use strict';

/* ==========================================================================
   Общие утилиты
   ========================================================================== */

function formatPrice(value) {
  // 11000 -> "11 000" (неразрывный пробел, как в макете)
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
  });
}


/* ==========================================================================
   Каталог: данные, рендер, фильтр по цене / полу / размеру, «Показать еще»
   ========================================================================== */

var PRICE_MIN = 1850;
var PRICE_MAX = 25768;
var PAGE_SIZE = 9;          // в макете видно 9 карточек, остальное — по кнопке

/* Карточки в макете одинаковые, поэтому товары генерируются по шаблону,
   но с разными параметрами — иначе фильтру нечего фильтровать. */
var PRODUCTS = (function () {
  var list = [];
  var prices = [11000, 11000, 11000, 8790, 25768, 11000, 1850, 14500, 11000,
                9990, 19300, 11000, 7560, 11000, 22400, 11000, 12800, 6400];

  for (var i = 0; i < prices.length; i++) {
    list.push({
      id: i,
      name: "Кроссовки Nike Air Force 1 '07 QS",
      price: prices[i],
      gender: i % 3 === 0 ? 'm' : 'w',
      sizes: [35 + (i % 3), 38 + (i % 3), 41 + (i % 3)],
      image: 'img/image.jpg'
    });
  }
  return list;
})();

var state = {
  priceMin: PRICE_MIN,
  priceMax: PRICE_MAX,
  genders: ['w'],           // в макете отмечен «женский»
  sizes: [],
  shown: PAGE_SIZE
};

var form      = document.getElementById('filters');
var grid      = document.querySelector('[data-products]');
var emptyMsg  = document.querySelector('[data-empty]');
var moreBtn   = document.querySelector('[data-more]');
var rangeMin  = document.querySelector('[data-range="min"]');
var rangeMax  = document.querySelector('[data-range="max"]');
var rangeFill = document.querySelector('[data-range-fill]');
var outMin    = document.querySelector('[data-price-min]');
var outMax    = document.querySelector('[data-price-max]');
var sizeBtns  = Array.prototype.slice.call(document.querySelectorAll('.size'));

/* ---------- Диапазон цены ---------- */

function updateRange() {
  // Бегунки не должны перескакивать друг через друга
  var min = Number(rangeMin.value);
  var max = Number(rangeMax.value);
  if (min > max) {
    if (this === rangeMin) { min = max; rangeMin.value = max; }
    else                   { max = min; rangeMax.value = min; }
  }

  state.priceMin = min;
  state.priceMax = max;

  outMin.textContent = formatPrice(min);
  outMax.textContent = formatPrice(max);

  var span = PRICE_MAX - PRICE_MIN;
  rangeFill.style.left  = ((min - PRICE_MIN) / span) * 100 + '%';
  rangeFill.style.right = ((PRICE_MAX - max) / span) * 100 + '%';
}

rangeMin.addEventListener('input', updateRange);
rangeMax.addEventListener('input', updateRange);

/* ---------- Размеры ---------- */

sizeBtns.forEach(function (btn) {
  btn.addEventListener('click', function () {
    btn.classList.toggle('is-active');
    btn.setAttribute('aria-pressed', btn.classList.contains('is-active'));
  });
});

/* ---------- Сбор состояния и фильтрация ---------- */

function collectState() {
  state.genders = Array.prototype.slice
    .call(form.querySelectorAll('input[name="gender"]:checked'))
    .map(function (input) { return input.value; });

  state.sizes = sizeBtns
    .filter(function (btn) { return btn.classList.contains('is-active'); })
    .map(function (btn) { return Number(btn.dataset.size); });
}

function getFiltered() {
  return PRODUCTS.filter(function (product) {
    if (product.price < state.priceMin || product.price > state.priceMax) return false;

    // Пустой набор чекбоксов = без ограничения по полу
    if (state.genders.length && state.genders.indexOf(product.gender) === -1) return false;

    if (state.sizes.length) {
      var hasSize = state.sizes.some(function (size) {
        return product.sizes.indexOf(size) !== -1;
      });
      if (!hasSize) return false;
    }
    return true;
  });
}

/* ---------- Рендер ---------- */

var ICON_EYE = '<svg viewBox="0 0 30 30" fill="none" aria-hidden="true">' +
  '<path d="M15 8.5c-5 0-8.6 4-9.7 6.5 1.1 2.5 4.7 6.5 9.7 6.5s8.6-4 9.7-6.5C23.6 12.5 20 8.5 15 8.5z" ' +
  'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<circle cx="15" cy="15" r="3.2" stroke="currentColor" stroke-width="1.8"/></svg>';

var ICON_BASKET = '<svg viewBox="0 0 30 30" fill="none" aria-hidden="true">' +
  '<path d="M6 11h18l-1.9 10.2a2 2 0 0 1-2 1.6H9.9a2 2 0 0 1-2-1.6L6 11z" ' +
  'stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
  '<path d="M10.5 11 15 5.5 19.5 11" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round"/></svg>';

var ICON_TRASH = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
  '<path d="M3 5h14M8 5V3h4v2M5 5l1 12h8l1-12" stroke="currentColor" stroke-width="1.4" ' +
  'stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M8.5 8.5v5M11.5 8.5v5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

function render() {
  var filtered = getFiltered();
  var visible = filtered.slice(0, state.shown);

  grid.innerHTML = visible.map(function (product) {
    return '<article class="product">' +
             '<div class="product__media">' +
               '<img class="product__image" src="' + product.image + '" alt="' + escapeHtml(product.name) + '" loading="lazy">' +
               '<div class="product__actions">' +
                 '<button class="product__action" type="button" data-view="' + product.id + '" ' +
                   'aria-label="Смотреть товар">' + ICON_EYE + '</button>' +
                 '<button class="product__action" type="button" data-buy="' + product.id + '" ' +
                   'aria-label="Добавить в корзину">' + ICON_BASKET + '</button>' +
               '</div>' +
             '</div>' +
             '<p class="product__name">' + escapeHtml(product.name) + '</p>' +
             '<p class="product__price">' + formatPrice(product.price) + ' р</p>' +
           '</article>';
  }).join('');

  emptyMsg.hidden = filtered.length > 0;
  moreBtn.hidden  = filtered.length <= state.shown;
}

/* ---------- События формы ---------- */

form.addEventListener('submit', function (event) {
  event.preventDefault();
  collectState();
  state.shown = PAGE_SIZE;
  render();
});

form.addEventListener('reset', function () {
  // reset срабатывает до очистки полей — переносим сброс в конец очереди
  setTimeout(function () {
    rangeMin.value = PRICE_MIN;
    rangeMax.value = PRICE_MAX;
    updateRange();

    sizeBtns.forEach(function (btn) {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-pressed', 'false');
    });

    collectState();
    state.shown = PAGE_SIZE;
    render();
  }, 0);
});

moreBtn.addEventListener('click', function () {
  state.shown += PAGE_SIZE;
  render();
});

updateRange();
collectState();
render();


/* ==========================================================================
   Модалки (карточка товара 71:544, оформление заказа 65:742)
   ========================================================================== */

function openModal(name) {
  var modal = document.querySelector('[data-modal="' + name + '"]');
  if (!modal) return;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModals() {
  Array.prototype.forEach.call(document.querySelectorAll('.modal'), function (modal) {
    modal.hidden = true;
  });
  document.body.style.overflow = '';
}

document.addEventListener('click', function (event) {
  if (event.target.closest('[data-modal-close]')) closeModals();
});

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') { closeModals(); closeMiniCart(); }
});

/* Переключение размеров и миниатюр внутри карточки товара */
document.addEventListener('click', function (event) {
  var size = event.target.closest('.product-size');
  if (size) {
    Array.prototype.forEach.call(size.parentNode.children, function (item) {
      item.classList.remove('is-active');
    });
    size.classList.add('is-active');
  }

  var thumb = event.target.closest('.product-view__thumb');
  if (thumb) {
    Array.prototype.forEach.call(thumb.parentNode.children, function (item) {
      item.classList.remove('is-active');
    });
    thumb.classList.add('is-active');
    document.querySelector('[data-product-main]').src = thumb.querySelector('img').src;
  }
});


/* ==========================================================================
   Корзина: мини-корзина в шапке (65:636) + состав заказа (65:742)
   ========================================================================== */

var cart = [];

var cartToggle    = document.querySelector('[data-cart-toggle]');
var miniCart      = document.querySelector('[data-mini-cart]');
var miniCartList  = document.querySelector('[data-mini-cart-list]');
var miniCartEmpty = document.querySelector('[data-mini-cart-empty]');
var miniCartTotal = document.querySelector('[data-mini-cart-total]');
var cartCount     = document.querySelector('[data-cart-count]');

var orderItems  = document.querySelector('[data-order-items]');
var orderEmpty  = document.querySelector('[data-order-empty]');
var orderCount  = document.querySelector('[data-order-count]');
var orderTotal  = document.querySelector('[data-order-total]');

function cartSum() {
  return cart.reduce(function (sum, item) { return sum + item.price; }, 0);
}

function renderCart() {
  // Мини-корзина в шапке
  miniCartList.innerHTML = cart.map(function (item, index) {
    return '<div class="mini-cart__item">' +
             '<img class="mini-cart__image" src="' + item.image + '" alt="" loading="lazy">' +
             '<div class="mini-cart__body">' +
               '<p class="mini-cart__name">' + escapeHtml(item.name) + '</p>' +
               '<p class="mini-cart__price">' + formatPrice(item.price) + ' ₽</p>' +
             '</div>' +
             '<button class="mini-cart__remove" type="button" data-remove="' + index + '" ' +
               'aria-label="Удалить из корзины">' + ICON_TRASH + '</button>' +
           '</div>';
  }).join('');

  // Состав заказа в модалке
  orderItems.innerHTML = cart.map(function (item, index) {
    return '<div class="order__item">' +
             '<img class="order__item-image" src="' + item.image + '" alt="" loading="lazy">' +
             '<div class="order__item-body">' +
               '<p class="order__item-name">' + escapeHtml(item.name) + '</p>' +
               '<p class="order__item-price">' + formatPrice(item.price) + ' ₽</p>' +
             '</div>' +
             '<button class="order__remove" type="button" data-remove="' + index + '">Удалить</button>' +
           '</div>';
  }).join('');

  var sum = cartSum();
  cartCount.textContent     = cart.length;
  miniCartTotal.textContent = formatPrice(sum) + ' ₽';
  orderCount.textContent    = cart.length + ' шт';
  orderTotal.textContent    = formatPrice(sum) + ' ₽';

  miniCartEmpty.hidden = cart.length > 0;
  orderEmpty.hidden    = cart.length > 0;
}

function addToCart(product) {
  cart.push(product);
  renderCart();
}

function closeMiniCart() {
  miniCart.hidden = true;
  cartToggle.setAttribute('aria-expanded', 'false');
}

cartToggle.addEventListener('click', function (event) {
  event.stopPropagation();
  var willOpen = miniCart.hidden;
  miniCart.hidden = !willOpen;
  cartToggle.setAttribute('aria-expanded', String(willOpen));
});

// Клик мимо мини-корзины закрывает её
document.addEventListener('click', function (event) {
  if (!miniCart.hidden && !event.target.closest('.cart-wrap')) closeMiniCart();
});

// Кнопки на карточках каталога
document.addEventListener('click', function (event) {
  var viewBtn = event.target.closest('[data-view]');
  if (viewBtn) {
    var viewed = PRODUCTS[Number(viewBtn.dataset.view)];
    document.querySelector('[data-product-name]').textContent = viewed.name;
    document.querySelector('[data-product-price]').textContent = formatPrice(viewed.price) + ' ₽';
    openModal('product');
    return;
  }

  var buyBtn = event.target.closest('[data-buy]');
  if (buyBtn) {
    addToCart(PRODUCTS[Number(buyBtn.dataset.buy)]);
    miniCart.hidden = false;
    cartToggle.setAttribute('aria-expanded', 'true');
  }
});

// Удаление позиции (работает и в мини-корзине, и в модалке заказа)
document.addEventListener('click', function (event) {
  var removeBtn = event.target.closest('[data-remove]');
  if (!removeBtn) return;
  cart.splice(Number(removeBtn.dataset.remove), 1);
  renderCart();
});

// «Заказать» в карточке товара
document.querySelector('[data-add-to-cart]').addEventListener('click', function () {
  var name  = document.querySelector('[data-product-name]').textContent;
  var price = Number(document.querySelector('[data-product-price]').textContent.replace(/\D/g, ''));
  addToCart({ name: name, price: price, image: 'img/image.jpg' });
  closeModals();
  miniCart.hidden = false;
});

// «Перейти в корзину» из мини-корзины
document.querySelector('[data-open-order]').addEventListener('click', function () {
  closeMiniCart();
  openModal('order');
});

// Сворачивание состава заказа
var orderToggle = document.querySelector('[data-order-toggle]');
orderToggle.addEventListener('click', function () {
  var expanded = orderToggle.getAttribute('aria-expanded') === 'true';
  orderToggle.setAttribute('aria-expanded', String(!expanded));
  orderItems.hidden = expanded;
});

// Отправка заказа
var orderForm = document.getElementById('order-form');
orderForm.addEventListener('submit', function (event) {
  event.preventDefault();

  // Бэкенда пока нет — подтверждаем оформление на клиенте
  Array.prototype.forEach.call(orderForm.querySelectorAll('.order__field'), function (field) {
    field.hidden = true;
  });
  orderForm.querySelector('.order__submit').hidden = true;
  document.querySelector('[data-order-done]').hidden = false;
});

renderCart();


/* ==========================================================================
   Квиз «Мы подберем идеальную пару для вас»
   Шаги 47:482 / 65:485 / 68:489, финальный экран 68:556
   ========================================================================== */

var QUIZ_IMAGE = 'img/фото кроссовка.jpg';

var QUIZ_STEPS = [
  {
    type: 'cards',
    question: 'Какой тип кроссовок рассматриваете?',
    options: ['кеды', 'кеды', 'кеды', 'кеды', 'кеды', 'кеды']
  },
  {
    type: 'sizes',
    question: 'Какой размер вам подойдет?',
    options: ['менее 36', '36-38', '39-41', '42-44', '45 и больше'],
    banner: 'img/Rectangle 45.png'
  },
  {
    type: 'text',
    question: 'Уточните какие-либо моменты',
    placeholder: 'Введите сообщение'
  }
];

var quizForm    = document.getElementById('quiz-form');
var quizBody    = document.querySelector('[data-quiz-body]');
var quizCounter = document.querySelector('[data-quiz-counter]');
var quizNext    = document.querySelector('[data-quiz-next]');
var quizHead    = document.querySelector('.quiz__title');
var quizLead    = document.querySelector('.quiz__lead');
var quizFooter  = document.querySelector('.quiz__footer');

var quizStep = 0;
var quizAnswers = [];

function checkboxHtml(label, index) {
  return '<label class="checkbox">' +
           '<input type="checkbox" name="quiz-option" value="' + index + '">' +
           '<span class="checkbox__box"></span>' +
           '<span class="checkbox__text">' + escapeHtml(label) + '</span>' +
         '</label>';
}

function renderQuizStep() {
  var step = QUIZ_STEPS[quizStep];
  var html = '<p class="quiz__question">' + escapeHtml(step.question) + '</p>';

  if (step.type === 'cards') {
    html += '<div class="quiz__options">' + step.options.map(function (label, i) {
      return '<div class="quiz__option">' +
               '<img class="quiz__option-image" src="' + encodeURI(QUIZ_IMAGE) + '" alt="" loading="lazy">' +
               checkboxHtml(label, i) +
             '</div>';
    }).join('') + '</div>';

  } else if (step.type === 'sizes') {
    html += '<div class="quiz__sizes">' + step.options.map(checkboxHtml).join('') + '</div>';
    html += '<img class="quiz__banner" src="' + encodeURI(step.banner) + '" alt="" loading="lazy">';

  } else {
    html += '<textarea class="quiz__textarea" name="quiz-message" placeholder="' +
            escapeHtml(step.placeholder) + '"></textarea>';
  }

  quizBody.innerHTML = html;
  quizCounter.textContent = (quizStep + 1) + ' из ' + QUIZ_STEPS.length;
  quizNext.textContent = quizStep === QUIZ_STEPS.length - 1 ? 'Отправить' : 'Следующий шаг';
}

/* Финальный экран: панель «Получить предложение» + телефон */
function renderQuizOffer() {
  quizHead.textContent = 'Ваша подборка готова!';
  quizLead.textContent = 'Оставьте свои контактные данные, чтобы бы мы могли отправить ' +
                         'подготовленный для вас каталог';
  quizFooter.hidden = true;

  quizBody.innerHTML =
    '<div class="offer">' +
      '<div class="offer__panel">' +
        '<h3 class="offer__title">Получить предложение</h3>' +
        '<p class="offer__lead">Получите подборку подходящих для вас моделей на почту</p>' +
        '<input class="offer__field" type="text"  name="offer-name"  placeholder="Ваше имя" required>' +
        '<input class="offer__field" type="email" name="offer-email" placeholder="E-mail" required>' +
        '<button class="btn btn--accent offer__submit" type="submit">Получить</button>' +
      '</div>' +
      '<div class="phone" data-phone>' +
        '<div class="phone__screen"><span class="phone__sent">Отправлено</span></div>' +
      '</div>' +
    '</div>';
}

function readQuizAnswer() {
  var step = QUIZ_STEPS[quizStep];

  if (step.type === 'text') {
    var field = quizBody.querySelector('.quiz__textarea');
    return field ? field.value.trim() : '';
  }

  return Array.prototype.slice
    .call(quizBody.querySelectorAll('input[name="quiz-option"]:checked'))
    .map(function (input) { return step.options[Number(input.value)]; });
}

quizForm.addEventListener('submit', function (event) {
  event.preventDefault();

  // Финальный экран: отправка контактов — гасим экран телефона
  var phone = quizBody.querySelector('[data-phone]');
  if (phone) {
    phone.classList.add('is-sent');
    quizBody.querySelector('.offer__submit').disabled = true;
    return;
  }

  quizAnswers[quizStep] = readQuizAnswer();

  if (quizStep < QUIZ_STEPS.length - 1) {
    quizStep++;
    renderQuizStep();
    quizBody.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }

  renderQuizOffer();
});

renderQuizStep();


/* ==========================================================================
   Форма «Есть вопросы?» (нода 47:599)
   ========================================================================== */

var askForm = document.getElementById('ask-form');
var askDone = document.querySelector('[data-ask-done]');

askForm.addEventListener('submit', function (event) {
  event.preventDefault();

  // Бэкенда пока нет — подтверждаем отправку на клиенте
  askForm.querySelector('.ask__submit').hidden = true;
  Array.prototype.forEach.call(askForm.querySelectorAll('.ask__field'), function (field) {
    field.hidden = true;
  });
  askDone.hidden = false;
});
