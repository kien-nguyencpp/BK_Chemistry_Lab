// Đặt theme trước khi trang hiện ra để không bị nháy màu
try {
  document.documentElement.dataset.theme = localStorage.getItem('vcl-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch (e) {
  /* trình duyệt chặn localStorage */
}
