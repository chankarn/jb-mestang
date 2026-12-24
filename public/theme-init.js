// ค่าเดียวกับ THEME_INIT_SCRIPT ของ kit แยกเป็นไฟล์เพราะ CSP ไม่ให้ใช้สคริปต์ในหน้า
try{var t=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light')}catch{}
