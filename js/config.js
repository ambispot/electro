/* Усе, що змінюється в одному місці. Після правки достатньо оновити сторінку. */
window.JOURNAL = {
  // Назва мода: у заголовку, шапці, текстах, підвалі, вкладці браузера.
  MOD_NAME: { uk: "Електра", en: "Electro" },

  // Промовідео для кожної мови: посилання на YouTube (будь-якого вигляду) або файл, наприклад "media/promo.mp4".
  // Поки порожньо в обох мовах, у шапці стоїть заглушка. Якщо заповнена одна мова, інша показує те саме відео.
  PROMO_VIDEO: { uk: "https://youtu.be/pR5LloawB3U", en: "https://youtu.be/DRUawF7VzsU" },
  // Кадр, який видно до запуску відео.
  PROMO_POSTER: { uk: "media/shots/cover-uk.webp", en: "media/shots/cover-en.webp" },

  // Логотип для кожної мови: файл, ширина, висота.
  LOGO: { uk: ["media/logo/uk.svg", 1143, 445], en: ["media/logo/en.svg", 921, 427] },

  // Кнопки під відео. Поки адреса порожня, кнопки немає.
  NEXUS: "https://www.nexusmods.com/stalker2heartofchornobyl/mods/3667",
  // PayPal: після підтвердження особи в PayPal вставте сюди https://www.paypal.com/donate/?business=EK34WVWR3N4F4&no_recurring=0&item_name=Electro%20mod&currency_code=EUR
  PAYPAL: "",
  COFFEE: "https://www.buymeacoffee.com/alexkukharyk",

  // Канал і соцмережі. До посилання на YouTube сторінка сама дописує мітки utm_…: з якої саме кнопки прийшли
  // (header: у шапці, tune: під клавіатурою, end: наприкінці). Замість адреси каналу тут може стояти
  // коротке посилання зі статистикою натискань (наприклад, Bitly), тоді воно лишається без змін.
  YOUTUBE: "https://www.youtube.com/@ambi-spot",
  TIKTOK: "https://www.tiktok.com/@ambispot",
  INSTAGRAM: "https://www.instagram.com/ambispot/",
  FACEBOOK: "https://www.facebook.com/ambispot/",
  REDDIT: "https://www.reddit.com/user/ambispot/",
  NEXUS_PROFILE: "https://www.nexusmods.com/profile/Ambispot",

  // Мова, з якої сторінка відкривається вперше: "uk" або "en".
  // Посилання з ?lang=en або ?lang=uk наприкінці одразу відкриває потрібну мову.
  DEFAULT_LANG: "uk"
};
