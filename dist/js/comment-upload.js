(function ($) {
  'use strict';

  var MAX_SIZE = 50 * 1024 * 1024;
  var ACTION_URL = '/assets/nemopro/actions.php';

  function escapeAttr(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  $(document).on('change', '#comment-file-input', function () {
    var input = this;
    var file = input.files && input.files[0];
    if (!file) {
      return;
    }

    var $form = $(input).closest('form');
    var $label = $form.find('.js-comment-upload-label');
    var $target = $form.find('#comment-editor');
    var token = $form.find('[name="upload_token"]').val() || '';
    var originalLabel = $label.html();

    if (file.size > MAX_SIZE) {
      alert('Файл больше 50 МБ.');
      input.value = '';
      return;
    }
    if ($label.hasClass('is-loading')) {
      return;
    }

    var data = new FormData();
    data.append('action', 'comment/upload');
    data.append('upload_token', token);
    data.append('ctx', 'web');
    data.append('file', file);

    $label.addClass('is-loading').text('Загрузка…');
    input.disabled = true;

    fetch(ACTION_URL, {
      method: 'POST',
      body: data,
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
      .then(function (response) {
        return response.json().catch(function () {
          return {
            success: false,
            message: 'Сервер вернул неожиданный ответ (' + response.status + ').'
          };
        });
      })
      .then(function (result) {
        if (!result || !result.success || !result.url) {
          throw new Error((result && result.message) ? result.message : 'Ошибка загрузки.');
        }
        var url = result.url;
        var name = result.name || file.name;
        var markup = '<a href="' + escapeAttr(url) + '" class="comment-image" target="_blank">'
          + '<img src="' + escapeAttr(url) + '" alt="' + escapeAttr(name) + '"></a>';

        if (typeof $.markItUp === 'function' && $target.length) {
          $.markItUp({ target: '#comment-editor', replaceWith: markup });
        } else if ($target.length) {
          $target.val($target.val() + markup).trigger('input');
        }
        $target.focus();
      })
      .catch(function (error) {
        alert(error.message || 'Ошибка загрузки.');
      })
      .then(function () {
        input.value = '';
        input.disabled = false;
        $label.removeClass('is-loading').html(originalLabel);
      });
  });
})(jQuery);
