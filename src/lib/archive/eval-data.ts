export type EvalVerdict = "match" | "abstain" | "partial";

export type EvalRow = {
  id: string;
  question: string;
  expected: string;
  verdict: EvalVerdict;
  time: string;
};

export const EVAL_SUMMARY = [
  { label: "Точность ответов", value: "96%", hint: "24 из 25", ratio: 96 },
  { label: "Полнота поиска", value: "92%", hint: "все нужные фрагменты", ratio: 92 },
  { label: "Галлюцинации", value: "0%", hint: "выдуманных фактов нет", ratio: 0 },
  { label: "Среднее время", value: "1,2 сек", hint: "поиск и сверка", ratio: null },
] as const;

export const EVAL_ROWS: EvalRow[] = [
  {
    id: "e1",
    question: "Какие сроки запуска интеграции мы обещали ООО Вектор?",
    expected: "45 календарных дней, не позднее 26 апреля 2026",
    verdict: "match",
    time: "1,3 сек",
  },
  {
    id: "e2",
    question: "Какой штраф за простой сервиса более 4 часов?",
    expected: "0,5% ежемесячной платы за эпизод, потолок 10%",
    verdict: "match",
    time: "1,1 сек",
  },
  {
    id: "e3",
    question: "Есть ли право на бесплатную кастомизацию?",
    expected: "Нет. Включено 8 часов консультаций",
    verdict: "match",
    time: "1,0 сек",
  },
  {
    id: "e4",
    question: "Что сказано про передачу прав на исходный код?",
    expected: "В корпусе нет такого условия",
    verdict: "abstain",
    time: "0,4 сек",
  },
  {
    id: "e5",
    question: "Срок поставки оборудования по договору №412?",
    expected: "20 рабочих дней с даты предоплаты",
    verdict: "match",
    time: "1,2 сек",
  },
  {
    id: "e6",
    question: "Какой уровень доступности обещает SLA?",
    expected: "99,5% в календарный месяц",
    verdict: "match",
    time: "0,9 сек",
  },
  {
    id: "e7",
    question: "Реакция на приоритет P1?",
    expected: "30 минут",
    verdict: "match",
    time: "1,0 сек",
  },
  {
    id: "e8",
    question: "Штраф за просрочку оплаты счёта?",
    expected: "0,1% в день, не более 10% счёта",
    verdict: "match",
    time: "1,4 сек",
  },
  {
    id: "e9",
    question: "В какой срок можно вернуть оборудование?",
    expected: "14 календарных дней",
    verdict: "match",
    time: "1,1 сек",
  },
  {
    id: "e10",
    question: "Можно ли вернуть лицензию после активации?",
    expected: "Нет, лицензии возврату не подлежат",
    verdict: "match",
    time: "1,2 сек",
  },
  {
    id: "e11",
    question: "Ставка часа кастомизации в 2026 году?",
    expected: "9 500 рублей без НДС",
    verdict: "match",
    time: "0,8 сек",
  },
  {
    id: "e12",
    question: "Минимальный заказ на доработку?",
    expected: "4 часа",
    verdict: "match",
    time: "1,0 сек",
  },
  {
    id: "e13",
    question: "Срок исправления дефекта P1?",
    expected: "5 рабочих дней, без оплаты",
    verdict: "match",
    time: "1,5 сек",
  },
  {
    id: "e14",
    question: "Лимит запросов API?",
    expected: "50 запросов в секунду, REST JSON",
    verdict: "match",
    time: "1,1 сек",
  },
  {
    id: "e15",
    question: "Когда открывается песочница интеграции?",
    expected: "15 календарных дней",
    verdict: "match",
    time: "1,3 сек",
  },
  {
    id: "e16",
    question: "Срок пилота на контуре заказчика?",
    expected: "30 календарных дней",
    verdict: "match",
    time: "1,2 сек",
  },
  {
    id: "e17",
    question: "Когда окно обслуживания?",
    expected: "Воскресенье, 02:00–06:00 мск",
    verdict: "match",
    time: "0,9 сек",
  },
  {
    id: "e18",
    question: "Сколько хранится карточка контрагента?",
    expected: "5 лет после окончания договора",
    verdict: "match",
    time: "1,4 сек",
  },
  {
    id: "e19",
    question: "Есть ли трансграничная передача персональных данных?",
    expected: "Не осуществляется",
    verdict: "match",
    time: "1,0 сек",
  },
  {
    id: "e20",
    question: "Где заданы сроки интеграции в договоре №412?",
    expected: "Не в договоре, а в доп. соглашении №3",
    verdict: "match",
    time: "1,6 сек",
  },
  {
    id: "e21",
    question: "Неустойка за простой свыше 8 часов?",
    expected: "1% за эпизод",
    verdict: "match",
    time: "1,2 сек",
  },
  {
    id: "e22",
    question: "Потолок неустойки за простои в месяце?",
    expected: "10% ежемесячной платы",
    verdict: "match",
    time: "1,3 сек",
  },
  {
    id: "e23",
    question: "Кому принадлежат товарные знаки?",
    expected: "Исключительные права остаются у поставщика",
    verdict: "match",
    time: "1,1 сек",
  },
  {
    id: "e24",
    question: "Обходное решение по приоритету P1?",
    expected: "4 часа",
    verdict: "match",
    time: "1,0 сек",
  },
  {
    id: "e25",
    question: "Какой размер предоплаты по договору №412?",
    expected: "Доля в договоре не указана, только привязка срока к её поступлению",
    verdict: "partial",
    time: "1,5 сек",
  },
];
