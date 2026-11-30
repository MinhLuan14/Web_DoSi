(function () {
  'use strict';

  var form = document.getElementById('adminLoginForm');
  if (!form) return;
  var errorBox = document.getElementById('adminLoginError');
  var submit = form.querySelector('button[type="submit"]');
  var params = new URLSearchParams(window.location.search);
  var next = params.get('next') || 'dang-ban.html';
  if (!/^[a-z0-9-]+\.html$/i.test(next)) next = 'dang-ban.html';

  function showError(message) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    var username = form.username.value.trim();
    var password = form.password.value;
    if (!username || !password) {
      showError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    if (errorBox) errorBox.hidden = true;
    submit.disabled = true;
    submit.textContent = 'Đang đăng nhập…';
    try {
      var response = await fetch('api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, password: password })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok) {
        showError(data.error || 'Không đăng nhập được. Thử lại nhé.');
        submit.disabled = false;
        submit.textContent = 'Đăng nhập';
        return;
      }
      window.location.replace(next);
    } catch (error) {
      showError('Không kết nối được máy chủ. Hãy chạy KHOI_DONG.bat rồi thử lại.');
      submit.disabled = false;
      submit.textContent = 'Đăng nhập';
    }
  });
})();
