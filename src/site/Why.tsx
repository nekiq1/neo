import { Icon } from "../icons";

const journey = [
  { n: "01", title: "Знакомится", text: "Понимает, чем занимается компания и подходит ли ему предложение.", tag: "Первый экран" },
  { n: "02", title: "Выбирает", text: "Сравнивает услуги, изучает работы, цены и ответы на вопросы.", tag: "Контент и доверие" },
  { n: "03", title: "Обращается", text: "Оставляет заявку, выбирает время или переходит в мессенджер.", tag: "Форма / запись" },
];

const bad = ["Шаблон, как у десятков конкурентов", "Тяжёлые картинки, долгая загрузка", "Непонятно, куда нажать", "На телефоне всё мелкое"];
const good = ["Свой стиль и ваш тон голоса", "Лёгкий код, оптимизированные фото", "Одно ясное действие на экран", "Отдельный макет для телефона"];

export function Problems() {
  return (
    <div className="vs">
      <div className="vs-col bad">
        <h3><Icon n="x" size={18} />Обычный сайт</h3>
        <ul>{bad.map((t, i) => <li key={t} style={{ ["--i" as string]: i }}><Icon n="x" size={16} />{t}</li>)}</ul>
        <div className="vs-meter"><span>Посетитель уходит</span><i><b /></i></div>
      </div>
      <div className="vs-mid" aria-hidden="true"><i /><span>NEO</span><i /></div>
      <div className="vs-col good">
        <h3><Icon n="check" size={18} />Сайт от NEO</h3>
        <ul>{good.map((t, i) => <li key={t} style={{ ["--i" as string]: i }}><Icon n="check" size={16} />{t}</li>)}</ul>
        <div className="vs-meter"><span>Посетитель оставляет заявку</span><i><b /></i></div>
      </div>
    </div>
  );
}

export default function Why() {
  return (
    <section id="why" className="wrap sec why">
      <div className="why-heading">
        <div><p className="eyebrow">ЦИФРОВОЙ КАНАЛ ДЛЯ БИЗНЕСА</p><h2>Сайт помогает пройти путь <em>до обращения</em></h2></div>
        <p className="lead">Не просто красивая страница. Продуманный маршрут, в котором посетитель понимает предложение, находит ответы и легко связывается с вами.</p>
      </div>
      <div className="journey" aria-label="Путь посетителя сайта">
        <div className="journey-line" aria-hidden="true" />
        {journey.map((item) => (
          <article className="journey-step" key={item.n}>
            <span className="journey-index">{item.n}</span>
            <div><small>{item.tag}</small><h3>{item.title}</h3><p>{item.text}</p></div>
          </article>
        ))}
      </div>
      <div className="bento">
        <article className="bt bt-a"><div className="mv mv-dev" aria-hidden="true"><i className="d1" /><i className="d2" /></div><h3>Всегда под рукой</h3><p>Информация о бизнесе доступна с любого устройства и в любое время.</p></article>
        <article className="bt bt-b"><div className="mv mv-price" aria-hidden="true"><p><u />от 12 000 ₽</p><p><u />от 25 000 ₽</p><p><u />от 45 000 ₽</p></div><h3>Без лишних вопросов</h3><p>Клиент заранее видит услуги, условия и ориентиры по цене.</p></article>
        <article className="bt bt-c"><div className="mv mv-chat" aria-hidden="true"><span>Сколько стоит?</span><span className="me">От 12 000 ₽, срок 5 дней</span><span>Беру!</span></div><h3>Удобно связаться</h3><p>Форма и мессенджер там, где их ждёт посетитель.</p></article>
        <article className="bt bt-d"><div className="mv mv-grow" aria-hidden="true"><i /><i /><i /><i /></div><h3>Можно развивать</h3><p>Позже добавим запись, каталог или личный кабинет, не переделывая всё заново.</p></article>
      </div>
      <p className="why-footnote">Состав и функции подбираются под задачу конкретного бизнеса. Сам по себе сайт не гарантирует поток клиентов — он помогает не терять заинтересованных посетителей.</p>
    </section>
  );
}
