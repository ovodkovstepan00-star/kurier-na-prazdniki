(() => {
  const form = document.querySelector('.estimate');
  const fields = form.elements;
  const city = document.getElementById('city');
  const cities = document.getElementById('cities');
  const hours = fields.hours;
  const friends = fields.friends;
  const whole = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 0});
  const decimal = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const names = Object.keys(courierRates).sort((a,b) => a.localeCompare(b, 'ru'));
  let selected = 'Екатеринбург';
  let cursor = -1;

  function setFormat() {
    const stable = fields.mode.value === 'stable';
    const currentHours = hours.valueAsNumber;
    hours.min = stable ? 40 : 1;
    if (currentHours < Number(hours.min)) hours.value = 60;
    document.getElementById('options-stable').hidden = !stable;
    document.getElementById('options-dynamic').hidden = stable;
    document.getElementById('mode-note').textContent = stable
      ? 'Выберите количество часов, способ доставки и удобный район, чтобы заранее знать сумму дохода.'
      : 'Выбирайте слоты и районы с повышенным спросом, выполняйте персональные цели и увеличивайте доход.';
    document.getElementById('result-title').textContent = stable
      ? 'Зафиксированный доход в месяц' : 'Примерный доход в месяц';
  }

  function calculate() {
    const stable = fields.mode.value === 'stable';
    const rates = courierRates[selected];
    const rate = stable ? rates.stable : rates[fields.transport.value];
    const monthlyHours = hours.valueAsNumber * 4;
    const base = rate * monthlyHours;
    const invited = friends.valueAsNumber;
    const rows = [['Базовая сумма', base]];
    if (invited) rows.push(['Друзья (' + invited + ')', invited * rates.friend]);
    if (stable) {
      if (fields.speed.checked) rows.push(['+5% за скорость', Math.round(base * .05)]);
      if (fields.tenure.checked) rows.push(['+5% за стаж', Math.round(base * .05)]);
      if (fields.season.checked) rows.push(['Сезонная надбавка', 50 * monthlyHours]);
    } else {
      if (fields.demand.checked) rows.push(['Повышенный спрос', base * .08]);
      if (fields.districts.checked) rows.push(['Районы с заказами', base * .23]);
      if (fields.goals.checked) rows.push(['Персональные цели', base * .03]);
    }
    const sum = rows.reduce((total, row) => total + row[1], 0);
    document.getElementById('total').value = (stable ? '' : '~') + whole.format(sum) + ' ₽';
    document.getElementById('rate-note').textContent = selected + ' · ' + rate + ' ₽/ч × ' + monthlyHours + ' ч';
    document.getElementById('breakdown').replaceChildren(...rows.map(([text, amount], index) => {
      const row = document.createElement('div');
      const title = document.createElement('dt');
      const value = document.createElement('dd');
      title.textContent = text;
      value.textContent = (index ? '+' : '') + (stable ? whole : decimal).format(amount) + ' ₽';
      row.append(title, value);
      return row;
    }));
    for (const range of [hours, friends]) {
      range.previousElementSibling.value = range.value;
      range.style.setProperty('--fill', (range.value - range.min) / (range.max - range.min) * 100 + '%');
    }
  }

  function closeList() {
    cities.hidden = true;
    city.value = selected;
    city.setAttribute('aria-expanded', 'false');
    city.removeAttribute('aria-activedescendant');
    cursor = -1;
  }
  function selectCity(name) {
    selected = name;
    closeList();
    calculate();
  }
  function highlight(index) {
    if (cities.children[cursor]) cities.children[cursor].setAttribute('aria-selected', 'false');
    cursor = index;
    const item = cities.children[cursor];
    if (!item || !item.id) return;
    item.setAttribute('aria-selected', 'true');
    city.setAttribute('aria-activedescendant', item.id);
    if (item.offsetTop < cities.scrollTop) cities.scrollTop = item.offsetTop;
    if (item.offsetTop + item.offsetHeight > cities.scrollTop + cities.clientHeight)
      cities.scrollTop = item.offsetTop + item.offsetHeight - cities.clientHeight;
  }
  const normalize = value => value.trim().toLowerCase().replaceAll('ё', 'е');
  function showCities(query) {
    const options = names.filter(name => normalize(name).startsWith(normalize(query)));
    cities.replaceChildren();
    cursor = -1;
    city.removeAttribute('aria-activedescendant');
    options.forEach((name, i) => {
      const item = document.createElement('li');
      item.textContent = name;
      item.id = 'city-' + i;
      item.setAttribute('role','option');
      cities.append(item);
    });
    if (!options.length) {
      const empty = document.createElement('li');
      empty.textContent = 'Город не найден';
      cities.append(empty);
    }
    cities.hidden = false;
    city.setAttribute('aria-expanded', 'true');
    highlight(query ? 0 : options.indexOf(selected));
  }
  function openList() {
    if (!cities.hidden) return;
    city.placeholder = 'Введите название';
    city.value = '';
    showCities('');
  }
  city.addEventListener('focus', openList);
  city.addEventListener('click', openList);
  city.addEventListener('blur', closeList);
  city.addEventListener('input', () => showCities(city.value));
  cities.addEventListener('mousedown', event => event.preventDefault());
  cities.addEventListener('click', event => {
    if (event.target.matches('[role=option]')) selectCity(event.target.textContent);
  });
  city.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeList();
    if (event.key === 'Enter') {
      event.preventDefault();
      const item = cities.children[cursor];
      if (!cities.hidden && item?.id) selectCity(item.textContent);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openList();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      highlight(Math.max(0, Math.min(cities.children.length - 1, cursor + step)));
    }
  });
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    if (event.target === city) return;
    if (event.target.name === 'mode') setFormat();
    calculate();
  });
  closeList();
  setFormat();
  calculate();
})();
