(() => {
  const normalize = text => text.toLowerCase().replaceAll('ё', 'е').replace(/[\s‐‑–—-]+/g, '');

  for (const card of document.querySelectorAll('.service-card')) {
    const catalog = serviceCities[card.dataset.service];
    const name = card.querySelector('h3').textContent;
    const panel = card.querySelector('details');
    const summary = panel.querySelector('summary');
    const count = document.createElement('span');
    count.textContent = '(' + catalog.length + ')';
    summary.append(count);
    summary.setAttribute('aria-label', name + '. ' + summary.textContent);

    // Собираем длинные списки только при первом раскрытии карточки.
    panel.addEventListener('toggle', function initialize() {
      if (!panel.open) return;
      panel.removeEventListener('toggle', initialize);
      const picker = document.createElement('div');
      picker.className = 'place-picker';
      const search = document.createElement('input');
      search.type = 'search';
      search.placeholder = 'Найти город или район';
      search.autocomplete = 'off';
      search.setAttribute('aria-label', name + '. Поиск по городам и районам');
      const status = document.createElement('output');
      const list = document.createElement('ul');
      list.tabIndex = 0;
      list.id = card.dataset.service + '-places';
      list.setAttribute('aria-label', name + '. Города и районы');
      search.setAttribute('aria-controls', list.id);
      picker.append(search, status, list);
      summary.after(picker);

      const places = catalog.map(city => ({city, key: normalize(city)}));
      function render() {
        const query = normalize(search.value);
        const matches = places.filter(place => place.key.includes(query));
        list.replaceChildren(...matches.map(place => {
          const item = document.createElement('li');
          item.textContent = place.city;
          return item;
        }));
        list.scrollTop = 0;
        list.hidden = !matches.length;
        status.textContent = !matches.length ? 'Совпадений нет. Проверьте название или попробуйте соседний город.'
          : query ? 'Найдено ' + matches.length + ' из ' + places.length : '';
      }
      search.addEventListener('input', render);
      render();
    });
  }
})();
