import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, FileText, Mail, Phone, RotateCcw, ShieldCheck } from 'lucide-react';
import type { LegalDoc } from '@/features/storefront/constants';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PageHero, Section } from '@/components/site/Section';
import { CtaBanner } from '@/components/site/CtaBanner';
import { Reveal } from '@/components/site/motion';
import { FAQ_ITEMS, LEGAL_DOCS } from '@/features/storefront/constants';
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL } from '@/lib/constants';
import { cn } from '@/lib/utils';

const DOC_ICONS = {
  privacy: ShieldCheck,
  offer: FileText,
  returns: RotateCcw,
} as const;

export default function FaqPage() {
  const [docId, setDocId] = useState<LegalDoc['id'] | null>(null);
  const activeDoc = LEGAL_DOCS.find((doc) => doc.id === docId) ?? null;

  return (
    <div>
      <PageHero
        eyebrow="Помощь"
        title="Отвечаем простыми словами"
        description="Собрали вопросы про номера, тарифы, eSIM, салоны и возврат. Не нашли ответ — позвоните, ответит живой человек."
        badges={['Ежедневно 8:00–22:00', 'Бесплатно по России', 'Отвечаем в течение дня']}
        actions={
          <>
            <a href={`tel:${CONTACT_PHONE_TEL}`} className={cn(buttonVariants({ size: 'lg' }))}>
              <Phone className="size-[18px]" aria-hidden />
              {CONTACT_PHONE_DISPLAY}
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }))}
            >
              <Mail className="size-[18px]" aria-hidden />
              Написать на e-mail
            </a>
          </>
        }
      />

      <Section>
        <div className="grid items-start gap-[clamp(20px,3vw,36px)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          {/* Слева — «контактная» карточка и документы, справа — FAQ-аккордеон. */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-[100px]">
            <Reveal>
              <div className="grid gap-3 rounded-xl border-[1.5px] border-line bg-surface p-[22px] shadow-soft">
                <h2 className="text-[24px] leading-tight text-ink">Связаться с поддержкой</h2>
                <p className="text-[15.5px] leading-relaxed text-ink-soft">
                  Поможем выбрать номер, разберёмся с eSIM и подскажем адрес салона МегаФона.
                </p>
                <a
                  href={`tel:${CONTACT_PHONE_TEL}`}
                  className="inline-flex min-h-11 items-center gap-2.5 font-bold text-ink-soft transition-colors hover:text-accent-dark"
                >
                  <Phone className="size-[18px] shrink-0 text-accent-dark" aria-hidden />
                  {CONTACT_PHONE_DISPLAY}
                </a>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex min-h-11 items-center gap-2.5 font-bold text-ink-soft transition-colors hover:text-accent-dark"
                >
                  <Mail className="size-[18px] shrink-0 text-accent-dark" aria-hidden />
                  {CONTACT_EMAIL}
                </a>
                <div className="grid gap-2.5">
                  <a href={`tel:${CONTACT_PHONE_TEL}`} className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
                    <Phone className="size-[18px]" aria-hidden />
                    Позвонить
                  </a>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className={cn(buttonVariants({ variant: 'ghost' }), 'w-full')}
                  >
                    <Mail className="size-[18px]" aria-hidden />
                    Написать
                  </a>
                </div>
                <p className="flex items-start gap-2 text-[13.5px] font-semibold leading-snug text-ink-muted">
                  <Clock className="mt-0.5 size-4 shrink-0 text-accent-dark" aria-hidden />
                  Ежедневно 8:00–22:00, бесплатно по России. Ответ на письмо — в течение рабочего дня.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.05}>
              <div className="grid gap-2.5 rounded-xl border-[1.5px] border-line bg-canvas-alt p-[22px]">
                <h2 className="text-[20px] text-ink">Документы</h2>
                <div className="grid gap-1">
                  {LEGAL_DOCS.map((doc) => {
                    const Icon = DOC_ICONS[doc.id];
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setDocId(doc.id)}
                        className="flex min-h-11 items-center gap-2.5 rounded-sm px-0.5 py-1 text-left text-[15.5px] font-bold text-accent-deeper transition-colors hover:underline hover:underline-offset-4"
                      >
                        <Icon className="size-4 shrink-0 text-ink-muted" aria-hidden />
                        {doc.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="grid gap-2.5 rounded-xl border-[1.5px] border-line bg-surface p-[22px] shadow-soft">
                <h2 className="text-[20px] text-ink">Мы гарантируем</h2>
                <ul className="grid gap-2.5">
                  {[
                    'Возврат денег за номер за 14 дней',
                    'Данные — только для активации',
                    'Поддержка до 22:00 без выходных',
                    'Оформление напрямую у МегаФона',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-[15px] font-semibold text-ink-soft">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-[9px] bg-good-tint text-good">
                        <ShieldCheck className="size-3.5" aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <div>
            <Reveal>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[clamp(26px,3vw,34px)] leading-tight text-ink">Частые вопросы</h2>
                <p className="text-[14.5px] font-semibold text-ink-muted">
                  {FAQ_ITEMS.length} вопросов о номерах, eSIM, салонах и возврате
                </p>
              </div>
              <Accordion
                type="single"
                collapsible
                defaultValue={FAQ_ITEMS[0]?.id}
                className="grid gap-3"
              >
                {FAQ_ITEMS.map((item) => (
                  <AccordionItem key={item.id} value={item.id}>
                    <AccordionTrigger>{item.question}</AccordionTrigger>
                    <AccordionContent>{item.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border-[1.5px] border-line bg-surface px-5 py-4">
                <p className="text-[15.5px] font-semibold text-ink-soft">
                  Не нашли ответ на свой вопрос?
                </p>
                <a href={`tel:${CONTACT_PHONE_TEL}`} className={cn(buttonVariants({ size: 'sm' }))}>
                  <Phone className="size-4" aria-hidden />
                  Позвонить
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </Section>

      <Section className="pt-0">
        <CtaBanner
          title="Ответы есть — осталось выбрать номер"
          description="Красивые номера МегаФона с фильтрами по цифрам, категории и цене. Тариф подключается уже к выбранному номеру."
          primary={{ to: '/numbers', label: 'Выбрать номер' }}
          secondary={{ to: '/tariffs', label: 'Подобрать тариф' }}
        />
        <Reveal delay={0.05}>
          <p className="mt-4 text-center text-[14px] font-semibold text-ink-muted">
            Хотите сначала узнать, как всё устроено?{' '}
            <Link to="/how" className="prose-link inline-link-target inline-flex items-center gap-1">
              Как это работает
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </p>
        </Reveal>
      </Section>

      <Dialog open={docId !== null} onOpenChange={(open) => (open ? undefined : setDocId(null))}>
        <DialogContent className="max-w-xl">
          {activeDoc ? (
            <>
              <DialogHeader>
                <DialogTitle>{activeDoc.title}</DialogTitle>
                <DialogDescription>{activeDoc.intro}</DialogDescription>
              </DialogHeader>
              <div className="flex max-h-[52vh] flex-col gap-3 overflow-y-auto pr-1">
                {activeDoc.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)} className="text-[15.5px] leading-relaxed text-ink-soft">
                    {paragraph}
                  </p>
                ))}
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button>Понятно</Button>
                </DialogClose>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
