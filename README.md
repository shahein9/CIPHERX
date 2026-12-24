# PASSWORD VAULT

موقع تعليمي بسيط مبني باستخدام HTML وCSS وJavaScript فقط. لا يحتاج إلى Python أو Node.js لتشغيله على الاستضافة.

## الملفات
- index.html — الصفحة الرئيسية.
- encryption.html — مختبر التشفير.
- hashing.html — مختبر التجزئة.
- vault.html — الخزنة.
- files.html — تشفير الملفات.
- account.html — الحساب.
- guide.html — دليل الأمان.
- static/style.css — التصميم والألوان والاستجابة للشاشات الصغيرة.
- static/crypto.js — دوال AES-256-GCM وPBKDF2 وSHA-256.
- static/app.js — الوظائف المشتركة والتنقل والتخزين المحلي.
- static/encryption.js وhashing.js وvault.js وfiles.js وaccount.js — منطق كل صفحة على حدة.

## طريقة الاستخدام
فك ضغط الملف وافتح مجلد PASSWORD_VAULT في VS Code. باستخدام إضافة Live Server، اضغط بزر الفأرة الأيمن على index.html واختر Open with Live Server. لا تحتاج إلى تثبيت Python أو Node.js. يمكنك أيضاً الاستضافة على أي خادم ملفات ثابتة يدعم HTTPS. أنشئ ملفاً شخصياً محلياً بعبارة مرور تجريبية، ثم أضف كلمات مرور وهمية. يتم التشفير في المتصفح. يمكن تنزيل الملف الثنائي المشفر أو استيراده تحت اسم ملف شخصي جديد. لا تُحفظ عبارة المرور ولا المفتاح، ولا توجد خدمة تسجيل دخول حقيقية على الخادم. لا تستخدم بيانات حقيقية.

عند الانتقال بين ملفات HTML يُحفظ اسم الملف الشخصي في Session Storage فقط، وتُغلق الخزنة. أدخل عبارة المرور مرة أخرى لفتحها. لا يتم حفظ المفتاح أو عبارة المرور بين الصفحات.

يمكن إضافة Backend لاحقاً، مع فصل حساب الموقع عن مفتاح تشفير الخزنة. هذه نسخة تعليمية غير مدققة أمنياً.

## مراجع
- MDN Web Crypto API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API
- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
