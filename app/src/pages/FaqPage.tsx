import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileText,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { LegalDoc } from '@/features/storefront/constants';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
} from '@/lib/constants';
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
              <Phone className="size-4" aria-hidden />
              {CONTACT_PHONE_DISPLAY}
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
            >
              <Mail className="size-4" aria-hidden />
              Написать на e-mail
            </a>
          </>
        }
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <Reveal>
            <Card className="overflow-hidden p-0">
              <div className="border-b border-line px-5 py-5 sm:px-6">
                <h2 className="text-lg font-extrabold tracking-tight text-ink">Частые вопросы</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {FAQ_ITEMS.length} вопросов о номерах, eSIM, салонах и возврате.
                </p>
              </div>
              <Accordion
                type="single"
                collapsible
                defaultValue={FAQ_ITEMS[0]?.id}
                className="px-5 sm:px-6"
              >
                {FAQ_ITEMS.map((item, index) => (
                  <AccordionItem key={item.id} value={item.id}>
                    <AccordionTrigger className="gap-3 py-4 text-left text-ink">
                      <span className="flex items-start gap-3">
                        <span className="mt-0.5 text-xs font-bold text-brand-600 tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span>{item.question}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pl-8">{item.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/40 px-5 py-4 sm:px-6">
                <p className="text-sm text-ink-soft">Не нашли ответ на свой вопрос?</p>
                <a href={`tel:${CONTACT_PHONE_TEL}`} className={cn(buttonVariants({ size: 'sm' }))}>
                  <Phone className="size-4" aria-hidden />
                  Позвонить
                </a>
              </div>
            </Card>
          </Reveal>

          <div className="flex flex-col gap-4">
            <Reveal delay={0.05}>
              <Card className="p-5">
                <h2 className="text-base font-bold text-ink">Связаться с поддержкой</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  Поможем выбрать номер, разберёмся с eSIM и подскажем адрес салона МегаФона.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={`tel:${CONTACT_PHONE_TEL}`}
                    className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
                  >
                    <Phone className="size-4" aria-hidden />
                    {CONTACT_PHONE_DISPLAY}
                  </a>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
                  >
                    <Mail className="size-4" aria-hidden />
                    {CONTACT_EMAIL}
                  </a>
                </div>
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
                  <Clock className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                  Ежедневно 8:00–22:00, бесплатно по России. Ответ на письмо — в течение рабочего дня.
                </p>
              </Card>
            </Reveal>

            <Reveal delay={0.1}>
              <Card className="p-5">
                <h2 className="text-base font-bold text-ink">Документы</h2>
                <div className="mt-3 flex flex-col gap-1.5">
                  {LEGAL_DOCS.map((doc) => {
                    const Icon = DOC_ICONS[doc.id];
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setDocId(doc.id)}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-2.5 text-left text-sm font-semibold text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        {doc.title}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </Reveal>

            <Reveal delay={0.15}>
              <Card className="p-5">
                <h2 className="text-base font-bold text-ink">Мы гарантируем</h2>
                <ul className="mt-3 flex flex-col gap-2.5 text-sm text-ink-soft">
                  {[
                    'Возврат денег за номер за 14 дней',
                    'Данные — только для активации',
                    'Поддержка до 22:00 без выходных',
                    'Оформление напрямую у МегаФона',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                        <ShieldCheck className="size-3" aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>
          </div>
        </div>
      </Section>

      <Section className="pt-4">
        <CtaBanner
          title="Ответы есть — осталось выбрать номер"
          description="Красивые номера МегаФона с фильтрами по цифрам, категории и цене. Тариф подключается уже к выбранному номеру."
          primary={{ to: '/numbers', label: 'Выбрать номер' }}
          secondary={{ to: '/tariffs', label: 'Подобрать тариф' }}
        />
        <Reveal delay={0.1}>
          <p className="mt-4 text-center text-xs text-ink-muted">
            Хотите сначала узнать, как всё устроено?{' '}
            <Link to="/how" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
              Как это работает
              <ArrowRight className="size-3.5" aria-hidden />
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
                  <p key={paragraph.slice(0, 32)} className="text-sm leading-relaxed text-ink-soft">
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
