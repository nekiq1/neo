// Публичные настройки из .env (префикс VITE_ → попадают в клиентский бандл).
// Контакты редактируются в админке; пароль и токены здесь больше не хранятся.
const env = import.meta.env;

export const config = {
  telegramUrl: ((env.VITE_TELEGRAM_URL as string) || "").trim(),
  email: ((env.VITE_CONTACT_EMAIL as string) || "").trim(),
  /** Запасной приёмник заявок для статического хостинга без нашего сервера. */
  formEndpoint: ((env.VITE_FORM_ENDPOINT as string) || "").trim(),
};
