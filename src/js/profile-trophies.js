(function () {
  'use strict';

  function initGallery(gallery) {
    if (!gallery || gallery.dataset.trophyInitialized === '1') {
      return;
    }
    gallery.dataset.trophyInitialized = '1';

    var input = gallery.querySelector('[data-trophy-input]');
    var grid = gallery.querySelector('[data-trophy-grid]');
    var valueInput = gallery.querySelector('[data-trophy-value]');
    var status = gallery.querySelector('[data-trophy-status]');
    if (!input || !grid || !valueInput) {
      return;
    }

    function setStatus(message, isError) {
      if (!status) {
        return;
      }
      status.textContent = message || '';
      status.classList.toggle('is-error', !!isError);
    }

    function syncValue() {
      var urls = [];
      grid.querySelectorAll('.profile-trophies__item').forEach(function (item) {
        var url = item.getAttribute('data-trophy-url');
        if (url) {
          urls.push(url);
        }
      });
      valueInput.value = urls.join(',');
    }

    function addPhoto(url) {
      var item = document.createElement('div');
      item.className = 'profile-trophies__item';
      item.setAttribute('data-trophy-url', url);

      var image = document.createElement('img');
      image.className = 'profile-trophies__image';
      image.src = url;
      image.alt = '';

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'profile-trophies__remove';
      remove.setAttribute('data-trophy-remove', '');
      remove.setAttribute('aria-label', 'Удалить фото');
      remove.innerHTML = '&times;';

      item.appendChild(image);
      item.appendChild(remove);
      grid.appendChild(item);
      syncValue();
    }

    grid.addEventListener('click', function (event) {
      var button = event.target.closest('[data-trophy-remove]');
      if (!button) {
        return;
      }
      var item = button.closest('.profile-trophies__item');
      if (item) {
        item.remove();
        syncValue();
      }
    });

    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) {
        return;
      }

      var pending = files.length;
      setStatus('Загрузка...', false);

      files.forEach(function (file) {
        if (file.type && !/^image\/(jpeg|jpg|png|gif|webp)$/.test(file.type)) {
          setStatus('Можно загружать только изображения: jpg, png, gif, webp.', true);
          pending--;
          return;
        }
        if (file.size > 20 * 1024 * 1024) {
          setStatus('Файл больше 20 МБ.', true);
          pending--;
          return;
        }

        var formData = new FormData();
        formData.append('action', 'profile/trophy-upload');
        formData.append('csrf', (window.OfficeConfig && OfficeConfig.csrf) || '');
        formData.append('file', file);

        fetch('/assets/nemopro/actions.php', {
          method: 'POST',
          body: formData,
          credentials: 'same-origin',
          headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
          .then(function (response) {
            return response.json();
          })
          .then(function (data) {
            if (!data || !data.success || !data.url) {
              throw new Error((data && data.message) || 'Ошибка загрузки файла.');
            }
            addPhoto(data.url);
            setStatus('', false);
          })
          .catch(function (error) {
            setStatus((error && error.message) || 'Ошибка загрузки файла.', true);
          })
          .finally(function () {
            pending--;
            if (pending === 0) {
              input.value = '';
            }
          });
      });
    });

    syncValue();
  }

  function initAll() {
    document.querySelectorAll('[data-trophy-gallery]').forEach(initGallery);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
