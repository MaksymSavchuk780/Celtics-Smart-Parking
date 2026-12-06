import { useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  Clock,
  Cloud,
  Cpu,
  LayoutDashboard,
  MapPinOff,
  QrCode,
  RadioTower,
  Signpost,
  Smartphone,
  TrafficCone,
  UserX,
  type LucideIcon,
} from "lucide-react";
import "./home.css";
import { metrics, usePark } from "./parking";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type View = "map" | "led" | "dashboard";
type Go = (v: View) => void;

const IMG = {
  hero: "https://images.unsplash.com/photo-1767884161753-8127126a27af?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1920",
  mall: "https://images.unsplash.com/photo-1621465558419-1deb2e51b530?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1200",
  airport:
    "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1200",
  hospital:
    "https://images.unsplash.com/photo-1769147555720-71fc71bfc216?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1200",
  office:
    "https://images.unsplash.com/photo-1776659959825-59d28b50dd65?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1200",
  garage:
    "https://images.unsplash.com/photo-1771931108157-bc9b020ac035?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1400",
};

const problems: { icon: LucideIcon; t: string; d: string }[] = [
  {
    icon: Clock,
    t: "10–15 хв сліпого пошуку",
    d: "Водії кружляють між колонами багаторівневих і підземних паркінгів, не знаючи, де є вільне місце.",
  },
  {
    icon: MapPinOff,
    t: "Вільні місця «невидимі»",
    d: "Слоти в дальніх секторах і на інших поверхах лишаються порожніми, бо водій їх просто не бачить.",
  },
  {
    icon: TrafficCone,
    t: "Черги й затори на в’їзді",
    d: "Марні заїзди на заповнені поверхи блокують рампи та створюють затор уже біля шлагбаума.",
  },
  {
    icon: UserX,
    t: "Клієнти їдуть до конкурентів",
    d: "Паркінг втрачає відвідувачів і дохід навіть тоді, коли фізично місця ще є.",
  },
];

const solutions: { icon: LucideIcon; t: string; d: string; tag: string }[] = [
  {
    icon: Cpu,
    tag: "HARDWARE",
    t: "Апаратний моніторинг",
    d: "Контролери ESP32 з ультразвуковими датчиками та RGB-індикаторами щосекунди фіксують стан кожного місця і працюють автономно навіть без Wi-Fi.",
  },
  {
    icon: Signpost,
    tag: "В’ЇЗД",
    t: "Розподіл потоку на в’їзді",
    d: "LED-табло спрямовує авто до вільних поверхів і секторів та автоматично блокує марні заїзди в режимі FULL.",
  },
  {
    icon: QrCode,
    tag: "ZERO-APP + B2B",
    t: "Zero-App навігація та аналітика",
    d: "QR-код на в’їзді відкриває 2D-карту в браузері без застосунку й веде водія до вільного місця за секунди, а B2B-дашборд оцифровує заповненість і оборотність у реальному часі.",
  },
];

const modules: { icon: LucideIcon; t: string; d: string; tag: string; go?: View }[] = [
  {
    icon: RadioTower,
    t: "Smart-сенсори місць",
    d: "Ультразвукові та бездротові IoT-датчики з точністю 99,6% визначають стан кожного місця за 1 секунду.",
    tag: "HARDWARE",
  },
  {
    icon: Camera,
    t: "LPR-камери",
    d: "Розпізнавання номерів на в’їзді для інтеграції зі шлагбаумами.",
    tag: "HARDWARE",
  },
  {
    icon: Signpost,
    t: "LED-табло та вказівники",
    d: "Поверхові й зональні табло з лічильниками та стрілками ведуть водія до вільного місця без зайвих кіл.",
    tag: "WAYFINDING",
    go: "led",
  },
  {
    icon: Smartphone,
    t: "Zero-App карта",
    d: "QR-код на вході відкриває 2D-карту паркінгу в браузері з вільними й зайнятими місцями на кожному поверсі.",
    tag: "DRIVER",
    go: "map",
  },
  {
    icon: Cloud,
    t: "ParkFlow Cloud",
    d: "Єдина хмарна платформа: аналітика заповненості, прибутку та API для інтеграцій.",
    tag: "SOFTWARE",
    go: "dashboard",
  },
];

const sectors = [
  {
    id: "retail",
    n: "ТРЦ та ритейл",
    img: IMG.mall,
    alt: "Торговий центр з багаторівневим паркінгом",
    kpi: ["+18%", "відвідувачів у пікові години"],
    d: "Швидкий пошук місця підвищує лояльність покупців, а аналітика допомагає використовувати паркінг ефективніше.",
  },
  {
    id: "airport",
    n: "Аеропорти",
    img: IMG.airport,
    alt: "Паркінг аеропорту",
    kpi: ["−42%", "часу на пошук місця"],
    d: "LPR-в’їзд і навігація для великих багаторівневих паркінгів із тисячами місць.",
  },
  {
    id: "health",
    n: "Медицина",
    img: IMG.hospital,
    alt: "Паркінг біля лікарні",
    kpi: ["3 хв", "середній час паркування"],
    d: "Пацієнти та персонал без стресу: пріоритетні зони, контроль місць для МГН та швидкий виїзд.",
  },
  {
    id: "office",
    n: "Бізнес-центри",
    img: IMG.office,
    alt: "Паркінг бізнес-центру",
    kpi: ["+27%", "ефективність використання"],
    d: "Гнучкий розподіл місць між орендарями та прозорі звіти для керуючої компанії.",
  },
];

const faqs = [
  [
    "Чи потрібно водію встановлювати застосунок?",
    "Ні. Zero-App карта відкривається у браузері після сканування QR-коду на в’їзді чи біля ліфтів.",
  ],
  [
    "Скільки триває впровадження?",
    "Пілот на одному поверсі — від 2 тижнів. Повний паркінг ТРЦ на 500–1500 місць — 6–10 тижнів залежно від обладнання.",
  ],
  [
    "Чи можна інтегруватися з наявними шлагбаумами та касами?",
    "Так. ParkFlow Cloud має відкритий REST API та готові конектори до популярних систем контролю доступу й оплати.",
  ],
  [
    "Як рахується окупність?",
    "Зазвичай 12–18 місяців залежно від оборотності місць і завантаженості паркінгу.",
  ],
];

const SPACES = ["до 500", "500–1500", "1500+"] as const;
const EMPTY_FORM = { name: "", email: "", company: "", spaces: "500–1500" };

const WRAP = "mx-auto w-full max-w-[1280px] px-[18px] sm:px-10";
const SECTION = "scroll-mt-24 py-16 sm:py-24";

/** Заголовок секції: номер, h2 і короткий опис. */
function SectionHead({
  num,
  title,
  children,
  light,
  id,
}: {
  num: string;
  title: string;
  children?: ReactNode;
  light?: boolean;
  id?: string;
}) {
  return (
    <div className="mb-10 grid gap-6 lg:mb-12 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16">
      <div>
        <div className={cn("text-[15px] font-bold", light ? "text-[#4cc3f5]" : "text-primary")}>
          {num}
        </div>
        <h2
          id={id}
          className={cn(
            "mt-2.5 text-[clamp(30px,3.6vw,52px)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance",
            light ? "text-white" : "text-foreground",
          )}
        >
          {title}
        </h2>
      </div>
      {children && (
        <p
          className={cn(
            "text-base leading-relaxed text-pretty sm:text-[17px]",
            light ? "text-[#9fb0c2]" : "text-muted-foreground",
          )}
        >
          {children}
        </p>
      )}
    </div>
  );
}

function floorColor(free: number) {
  return free === 0 ? "var(--red)" : free < 20 ? "var(--amber)" : "var(--green)";
}

export default function Home({ go }: { go: Go }) {
  const park = usePark();
  const m = metrics(park);
  const free = m.free;
  const [sector, setSector] = useState(sectors[0].id);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const formId = useId();

  /** Посилання на інші екрани: справжній href (?view=…) + SPA-перехід на звичайний клік. */
  const viewLink = (v: View) => ({
    href: `?view=${v}`,
    onClick: (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      e.preventDefault();
      go(v);
    },
  });

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = "Вкажіть ім’я — щонайменше 2 літери.";
    if (!/\S+@\S+\.\S+/.test(form.email))
      next.email = "Вкажіть робочий email у форматі name@company.ua.";
    setErrors(next);
    if (next.name) return nameRef.current?.focus();
    if (next.email) return emailRef.current?.focus();
    setSent(true);
  };

  return (
    <main className="home bg-background text-foreground">
      {/* HERO */}
      <section
        aria-labelledby="hero-title"
        className="relative flex flex-col justify-end overflow-hidden bg-ink text-white sm:min-h-[calc(100svh-78px)]"
      >
        <img
          src={IMG.hero}
          alt=""
          width={1920}
          height={1280}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="h-hero-shade absolute inset-0" aria-hidden="true" />
        <div
          className={cn(
            WRAP,
            "relative grid items-center gap-8 pt-12 pb-12 lg:grid-cols-[1.4fr_0.8fr] lg:gap-16 lg:pt-24 lg:pb-16",
          )}
        >
          <div>
            <p className="inline-flex items-center gap-2.5 text-[13px] font-semibold tracking-[0.12em] text-kicker uppercase">
              <span className="h-dot" aria-hidden="true" />
              <span translate="no">Smart Parking Guidance System</span>
            </p>
            <h1
              id="hero-title"
              className="mt-5 mb-6 text-[clamp(32px,5.6vw,80px)] leading-[1.02] font-semibold tracking-[-0.03em] text-balance"
            >
              Інтелектуальний паркінг.
              <br />
              <span className="text-[#4cc3f5]">На кожному рівні.</span>
            </h1>
            <p className="max-w-[600px] text-base leading-relaxed text-pretty text-[#c6d2de] sm:text-lg">
              <span translate="no">ParkFlow</span> поєднує сенсори, LED-навігацію, Zero-App карту
              та хмарну аналітику в одну систему, що веде водія до місця за секунди і збільшує дохід
              паркінгу.
            </p>
            <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="h-13 px-6 text-[15px] font-bold">
                <a href="#contact">
                  Замовити демо <ArrowRight aria-hidden="true" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-13 border-white/50 bg-white/5 px-6 text-[15px] font-bold text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/60"
              >
                <a href="#demo">Live-демо системи</a>
              </Button>
            </div>
          </div>

          <Card
            aria-label="Стан демо-паркінгу в реальному часі"
            className="gap-0 rounded-2xl border-white/12 bg-[rgba(14,20,30,0.78)] px-6 py-6 font-mono text-white shadow-none backdrop-blur-md"
          >
            <div className="flex items-center justify-between text-[11px] tracking-[0.18em] text-[#8aa0b6]">
              <span translate="no">PARKFLOW LIVE · ДЕМО · {m.per.length} РІВНІ</span>
              <span className="h-dot motion-safe:animate-pulse" aria-hidden="true" />
            </div>
            <div className="mt-4 text-[56px] leading-none font-bold text-[#6effa0] tabular-nums sm:text-[72px]">
              {free}
            </div>
            <div className="mb-4 text-xs text-[#8aa0b6]">вільних місць зараз</div>
            <ul>
              {[...m.per].reverse().map((p) => (
                <li
                  key={p.floor}
                  className="grid grid-cols-[38px_1fr_84px] items-center gap-2.5 border-t border-white/10 py-2.5 text-xs"
                >
                  <b translate="no">{p.floor}</b>
                  <div
                    className="h-1.5 overflow-hidden rounded bg-white/10"
                    role="meter"
                    aria-label={`Заповненість ${p.floor}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(p.load)}
                  >
                    <i
                      className="block h-full"
                      style={{ width: `${p.load}%`, background: floorColor(p.free) }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-right tabular-nums",
                      p.free === 0 ? "text-[#ff6b6b]" : "text-[#a8f5c2]",
                    )}
                  >
                    {p.free === 0 ? "FULL" : `${p.free} вільно`}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <dl
          className={cn(
            WRAP,
            "relative grid grid-cols-2 gap-y-5 border-t border-white/15 pt-6 pb-8 lg:grid-cols-4",
          )}
        >
          {[
            ["99,6%", "точність детекції"],
            ["−40%", "часу на пошук місця"],
            ["×1,4", "оборотність місця"],
            ["24/7", "моніторинг стану"],
          ].map(([a, b]) => (
            <div key={a} className="flex flex-col-reverse gap-1">
              <dt className="text-[13px] text-[#9fb0c2]">{b}</dt>
              <dd className="text-[26px] font-semibold tracking-tight tabular-nums sm:text-[34px]">
                {a}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* PROBLEM → SOLUTION */}
      <section id="problem" aria-labelledby="problem-title" className={cn(WRAP, SECTION)}>
        <SectionHead num="01." title="Яку проблему ми вирішуємо і яким способом" id="problem-title">
          Паркінг втрачає клієнтів не через брак місць, а через те, що водій не бачить, де вони є.
          <span translate="no"> ParkFlow</span> робить кожне вільне місце видимим — від в’їзду до
          конкретного слота.
        </SectionHead>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
          <Card className="gap-5 rounded-2xl border-destructive/25 bg-[#fef6f6] px-6 py-7 shadow-none sm:px-8">
            <div>
              <Badge variant="outline" className="border-destructive/30 bg-white text-[#b91c1c]">
                ПРОБЛЕМА
              </Badge>
              <h3 className="mt-4 text-[22px] leading-snug font-semibold tracking-tight text-balance">
                Сліпий пошук місця на багаторівневих і підземних паркінгах
              </h3>
            </div>
            <ul className="grid gap-5">
              {problems.map(({ icon: Icon, t, d }) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-destructive ring-1 ring-destructive/20">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <b className="block font-semibold">{t}</b>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Badge className="bg-accent text-accent-foreground">РІШЕННЯ</Badge>
              <span className="text-sm text-muted-foreground">
                Три рівні системи на спільних live-даних
              </span>
            </div>
            <ol className="grid gap-4">
              {solutions.map(({ icon: Icon, t, d, tag }, i) => (
                <li key={t}>
                  <Card className="h-full flex-row gap-5 rounded-2xl px-6 py-6 shadow-none">
                    <div className="flex flex-col items-center gap-2">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                    </div>
                    <div className="min-w-0">
                      <small className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground">
                        {tag}
                      </small>
                      <h3 className="mt-1 text-lg font-semibold tracking-tight">{t}</h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                        {d}
                      </p>
                    </div>
                  </Card>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <dl className="mt-8 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-3">
          {[
            ["−40%", "часу на пошук місця"],
            ["×1,4", "оборотність місць"],
            ["1 с", "оновлення стану кожного місця"],
          ].map(([a, b]) => (
            <div key={b} className="flex flex-col-reverse gap-1 bg-secondary px-6 py-5">
              <dt className="text-sm text-muted-foreground">{b}</dt>
              <dd className="text-3xl font-semibold tracking-tight text-primary tabular-nums">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* MODULES */}
      <section
        id="solutions"
        aria-labelledby="solutions-title"
        className={cn(WRAP, SECTION, "pt-4 sm:pt-8")}
      >
        <SectionHead num="02." title="Повністю інтегрована, модульна система" id="solutions-title">
          Почніть з одного модуля чи одного поверху та масштабуйтесь до повного комплексу. Кожен
          компонент працює автономно і разом з іншими.
        </SectionHead>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(({ icon: Icon, t, d, tag, go: target }) => (
            <li key={t}>
              <Card className="h-full gap-0 rounded-2xl px-7 py-7 shadow-none transition-[border-color,box-shadow] hover:border-[#b8e4f7] hover:shadow-[0_14px_30px_rgba(28,38,55,0.08)]">
                <div className="mb-6 flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-xl bg-accent text-primary">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <Badge variant="outline" className="tracking-[0.1em] text-muted-foreground">
                    {tag}
                  </Badge>
                </div>
                <CardHeader className="gap-2.5 px-0">
                  <CardTitle className="text-[21px] tracking-tight">
                    <h3>{t}</h3>
                  </CardTitle>
                  <CardDescription className="text-[15px] leading-relaxed">{d}</CardDescription>
                </CardHeader>
                {target && (
                  <CardContent className="mt-auto px-0 pt-5">
                    <Button asChild variant="link" className="h-auto p-0 text-sm font-bold">
                      <a {...viewLink(target)}>
                        Відкрити демо <span className="sr-only">«{t}»</span>
                        <ArrowRight aria-hidden="true" />
                      </a>
                    </Button>
                  </CardContent>
                )}
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/* HOW IT WORKS */}
      <section aria-labelledby="how-title" className="bg-ink py-16 text-white sm:py-24">
        <div className={WRAP}>
          <SectionHead num="03." title="Від в’їзду до виїзду — без пошуку" light id="how-title">
            Система супроводжує водія на кожному кроці, а оператор бачить усе в реальному часі.
          </SectionHead>
          <ol className="grid gap-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {[
              [
                "В’їзд",
                "LED-табло перед шлагбаумом показує вільні місця по поверхах, а в режимі FULL зупиняє марний заїзд.",
              ],
              [
                "Навігація",
                "QR-код відкриває Zero-App карту, а зелені індикатори над місцями ведуть до вільного сектора.",
              ],
              ["Паркування", "Сенсор фіксує зайняте місце, дані миттєво йдуть у хмару й на дашборд."],
            ].map(([t, d], i) => (
              <li key={t} className="border-t-2 border-primary pt-6">
                <span className="font-mono text-[13px] text-[#4cc3f5]">0{i + 1}</span>
                <h3 className="mt-3.5 mb-2.5 text-[22px] font-semibold">{t}</h3>
                <p className="text-[15px] leading-relaxed text-[#a7b6c6]">{d}</p>
              </li>
            ))}
          </ol>
          <ul className="mt-14 grid gap-4 sm:grid-cols-3" aria-label="Кольори індикаторів">
            {[
              ["var(--green)", "Вільно", "#22C55E"],
              ["var(--red)", "Зайнято", "#EF4444"],
              ["var(--amber)", "Майже заповнено", "#F59E0B"],
            ].map(([c, label, hex]) => (
              <li
                key={label}
                className="flex items-center gap-3.5 rounded-xl border border-[#314259] bg-[#233047] px-5 py-4"
              >
                <i className="size-7 shrink-0 rounded-lg" style={{ background: c }} aria-hidden="true" />
                <b className="flex-1 font-semibold">{label}</b>
                <span className="font-mono text-[13px] text-[#8aa0b6]" translate="no">
                  {hex}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* DEMO */}
      <section id="demo" aria-labelledby="demo-title" className={cn(WRAP, SECTION)}>
        <SectionHead num="04." title="Спробуйте систему наживо" id="demo-title">
          Три інтерфейси на спільних live-даних: перевірте карту, табло та дашборд.
        </SectionHead>
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr] md:grid-rows-[minmax(230px,auto)_minmax(230px,auto)]">
          <a
            {...viewLink("map")}
            className="h-demo-card flex flex-col rounded-2xl border bg-[#eaf2f0] p-7 md:row-span-2"
          >
            <small className="text-[11px] font-bold tracking-[0.12em] text-primary">ДЛЯ ВОДІЯ</small>
            <h3 className="mt-2 text-[22px] font-semibold tracking-tight">Zero-App 2D-карта</h3>
            <div className="h-mini-map my-8 grid grid-cols-4 gap-2 sm:grid-cols-8" aria-hidden="true">
              {park.statuses.P1.slice(0, 16).map((st, i) => (
                <i key={i} className={st === "free" ? "f" : "o"} />
              ))}
            </div>
            <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              Відкрити карту <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </a>
          <a
            {...viewLink("led")}
            className="h-demo-card flex flex-col rounded-2xl border border-[#1f2a23] bg-[#0b0f0d] p-7 text-[#baffcf]"
          >
            <small className="text-[11px] font-bold tracking-[0.12em] text-[#6effa0]">В’ЇЗД</small>
            <h3 className="mt-2 text-[22px] font-semibold tracking-tight text-white">
              LED-табло перед шлагбаумом
            </h3>
            <div className="mt-4 flex flex-wrap gap-4 font-mono text-[13px]">
              {m.per.map((p) => (
                <div key={p.floor}>
                  <span translate="no">{p.floor}</span>{" "}
                  <b
                    className={cn(
                      "ml-1 text-xl tabular-nums",
                      p.free === 0 ? "text-[#ff5b5b]" : "text-[#6effa0]",
                    )}
                  >
                    {p.free === 0 ? "FULL" : p.free}
                  </b>
                </div>
              ))}
            </div>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-[#6effa0]">
              Відкрити табло <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </a>
          <a {...viewLink("dashboard")} className="h-demo-card flex flex-col rounded-2xl border bg-secondary p-7">
            <small className="text-[11px] font-bold tracking-[0.12em] text-primary">
              ДЛЯ ОПЕРАТОРА
            </small>
            <h3 className="mt-2 flex items-center gap-2 text-[22px] font-semibold tracking-tight">
              B2B-дашборд
              <LayoutDashboard className="size-5 text-primary" aria-hidden="true" />
            </h3>
            <p className="mt-2 text-[15px] text-muted-foreground">
              Заповненість, оборотність і стан датчиків у реальному часі.
            </p>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-primary">
              Відкрити дашборд <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </a>
        </div>
      </section>

      {/* SECTORS */}
      <section id="sectors" aria-labelledby="sectors-title" className={cn(WRAP, SECTION, "pt-4 sm:pt-8")}>
        <SectionHead num="05." title="Рішення для вашої галузі" id="sectors-title">
          Типові сценарії використання системи.
        </SectionHead>
        <Tabs value={sector} onValueChange={setSector} className="gap-5">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0 sm:w-fit">
            {sectors.map((s) => (
              <TabsTrigger
                key={s.id}
                value={s.id}
                className="h-11 flex-none rounded-full border-[#d5dde5] bg-background px-5 font-semibold text-[#4c5b6d] data-[state=active]:border-ink data-[state=active]:bg-ink data-[state=active]:text-white data-[state=active]:shadow-none"
              >
                {s.n}
              </TabsTrigger>
            ))}
          </TabsList>
          {sectors.map((s) => (
            <TabsContent key={s.id} value={s.id} className="relative overflow-hidden rounded-2xl sm:h-[520px]">
              <img
                src={s.img}
                alt={s.alt}
                width={1200}
                height={800}
                loading="lazy"
                className="h-[260px] w-full object-cover motion-safe:animate-in motion-safe:fade-in sm:h-full"
              />
              <Card className="gap-0 rounded-t-none rounded-b-2xl border-t-0 px-6 py-6 shadow-none sm:absolute sm:bottom-8 sm:left-8 sm:w-[400px] sm:rounded-2xl sm:border-0 sm:px-8 sm:py-8 sm:shadow-[0_20px_50px_rgba(0,0,0,0.2)]">
                <small className="text-[11px] font-bold tracking-[0.12em] text-primary uppercase">
                  {s.n}
                </small>
                <b className="mt-2.5 block text-[54px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
                  {s.kpi[0]}
                </b>
                <span className="text-sm text-muted-foreground">{s.kpi[1]}</span>
                <p className="mt-4 mb-5 text-[15px] leading-relaxed text-[#45546a]">{s.d}</p>
                <Button asChild size="lg" className="h-12 w-full font-bold sm:w-fit">
                  <a href="#contact">
                    Обговорити проєкт <ArrowRight aria-hidden="true" />
                  </a>
                </Button>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </section>

      {/* ROI */}
      <section aria-labelledby="roi-title" className="relative overflow-hidden bg-ink text-white">
        <img
          src={IMG.garage}
          alt=""
          width={1400}
          height={933}
          loading="lazy"
          className="absolute inset-0 size-full object-cover opacity-25"
        />
        <div className={cn(WRAP, "relative grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:gap-16")}>
          <div>
            <div className="text-[15px] font-bold text-[#4cc3f5]">06.</div>
            <h2
              id="roi-title"
              className="mt-2.5 text-[clamp(30px,3.6vw,52px)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance"
            >
              Кожен квадратний метр — актив, що приносить дохід
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#b7c5d3]">
              Оптимізуйте використання місць, зменшіть затори на в’їзді та збільшіть прибутковість
              без розширення площі.
            </p>
          </div>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-2">
            {[
              ["12–18 міс", "окупність інвестицій"],
              ["×1,4", "оборотність місця"],
              ["−35%", "CO₂ від пошуку місця"],
              ["−60%", "часу на патрулювання"],
            ].map(([a, b]) => (
              <div key={b} className="flex flex-col-reverse bg-[rgba(20,28,42,0.88)] p-7">
                <dt className="text-sm text-[#a7b6c6]">{b}</dt>
                <dd className="text-[38px] font-semibold tracking-tight text-[#4cc3f5] tabular-nums">
                  {a}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* FAQ + CONTACT */}
      <section
        id="contact"
        aria-label="Часті запитання та заявка на демо"
        className={cn(WRAP, SECTION, "grid items-start gap-10 lg:grid-cols-2 lg:gap-16")}
      >
        <div>
          <div className="text-[15px] font-bold text-primary">07.</div>
          <h2 className="mt-2.5 text-[clamp(30px,3.6vw,52px)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance">
            Часті запитання
          </h2>
          <Accordion type="single" collapsible defaultValue="faq-0" className="mt-8 border-t">
            {faqs.map(([q, a], i) => (
              <AccordionItem key={q} value={`faq-${i}`}>
                <AccordionTrigger className="py-5 text-[17px] font-semibold hover:no-underline hover:text-primary [&>svg]:size-5 [&>svg]:text-primary">
                  {q}
                </AccordionTrigger>
                <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">
                  {a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <Card className="gap-0 rounded-[20px] bg-secondary px-6 py-6 shadow-none sm:px-9 sm:py-9">
          <div aria-live="polite">
            {sent ? (
              <div className="flex flex-col items-center gap-3.5 px-2.5 py-10 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-[#dcfce7] text-[#16a34a]">
                  <Check className="size-7" aria-hidden="true" />
                </span>
                <h3 className="text-2xl font-semibold">Дякуємо, {form.name}!</h3>
                <p className="max-w-[340px] leading-relaxed text-muted-foreground">
                  Ми зв’яжемося з вами протягом одного робочого дня, щоб узгодити демо.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-12 font-bold"
                  onClick={() => {
                    setSent(false);
                    setForm(EMPTY_FORM);
                  }}
                >
                  Нова заявка
                </Button>
              </div>
            ) : (
              <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-labelledby={`${formId}-t`}>
                <div>
                  <h3 id={`${formId}-t`} className="text-[28px] font-semibold tracking-tight">
                    Замовити демо
                  </h3>
                  <p className="mt-1 text-[15px] text-muted-foreground">
                    Розкажіть про ваш паркінг — підготуємо розрахунок і план пілоту.
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${formId}-name`}>Ім’я*</Label>
                  <Input
                    ref={nameRef}
                    id={`${formId}-name`}
                    name="name"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Олена Коваль…"
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? `${formId}-name-err` : undefined}
                    className="h-12 bg-background text-[15px]"
                  />
                  {errors.name && (
                    <p id={`${formId}-name-err`} className="text-sm text-destructive">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${formId}-email`}>Робочий email*</Label>
                  <Input
                    ref={emailRef}
                    id={`${formId}-email`}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="olena@company.ua…"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? `${formId}-email-err` : undefined}
                    className="h-12 bg-background text-[15px]"
                  />
                  {errors.email && (
                    <p id={`${formId}-email-err`} className="text-sm text-destructive">
                      {errors.email}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`${formId}-company`}>Компанія / об’єкт</Label>
                  <Input
                    id={`${formId}-company`}
                    name="company"
                    autoComplete="organization"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="Назва ТРЦ чи бізнес-центру…"
                    className="h-12 bg-background text-[15px]"
                  />
                </div>
                <div className="grid gap-2">
                  <Label id={`${formId}-spaces`}>Кількість місць</Label>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={2}
                    value={form.spaces}
                    onValueChange={(v) => v && setForm({ ...form, spaces: v })}
                    aria-labelledby={`${formId}-spaces`}
                    className="w-full"
                  >
                    {SPACES.map((s) => (
                      <ToggleGroupItem
                        key={s}
                        value={s}
                        className="h-12 flex-1 bg-background font-semibold text-[#45546a] data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
                      >
                        {s}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
                <Button type="submit" size="lg" className="h-13 w-full text-[15px] font-bold">
                  Надіслати заявку <ArrowRight aria-hidden="true" />
                </Button>
              </form>
            )}
          </div>
        </Card>
      </section>

      <footer className="bg-[#141c2a] pt-16 pb-24 text-[#a7b6c6] sm:pb-8">
        <div className={cn(WRAP, "grid gap-10 sm:grid-cols-[2fr_1fr_1fr]")}>
          <div>
            <b className="text-[22px] text-white" translate="no">
              ParkFlow
            </b>
            <p className="mt-2.5 text-sm">
              Celtics Smart Parking System — IoT-навігація та моніторинг паркінгів. Київ, Україна.
            </p>
          </div>
          <nav aria-label="Демо-екрани">
            <small className="mb-3 block text-[11px] font-bold tracking-[0.12em] text-[#8a9bb0]">
              РІШЕННЯ
            </small>
            <ul className="grid gap-2 text-sm">
              <li>
                <a className="h-foot-link" {...viewLink("map")}>
                  Zero-App карта
                </a>
              </li>
              <li>
                <a className="h-foot-link" {...viewLink("led")}>
                  LED-табло
                </a>
              </li>
              <li>
                <a className="h-foot-link" {...viewLink("dashboard")}>
                  B2B-дашборд
                </a>
              </li>
            </ul>
          </nav>
          <div>
            <small className="mb-3 block text-[11px] font-bold tracking-[0.12em] text-[#8a9bb0]">
              КОНТАКТИ
            </small>
            <ul className="grid gap-2 text-sm">
              <li>
                <a className="h-foot-link" href="mailto:hello@parkflow.ua">
                  hello@parkflow.ua
                </a>
              </li>
              <li>
                <a className="h-foot-link" href="tel:+380441234567">
                  +380&nbsp;44&nbsp;123&nbsp;45&nbsp;67
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className={cn(WRAP, "mt-11")}>
          <p className="border-t border-[#263349] pt-5 text-[13px] text-[#8a9bb0]">
            © {new Date().getFullYear()} <span translate="no">ParkFlow</span>. Усі права захищені.
          </p>
        </div>
      </footer>
    </main>
  );
}
