'use client';
import { useParams, notFound } from 'next/navigation';
import { useApp } from '@/lib/ctx';
import { MODULES } from '@/lib/score';
import * as A from '@/components/pages1';
import * as B from '@/components/pages2';
import * as C from '@/components/pages3';

const MAP = {
  namaz: A.Namaz, quran: A.Quran, tawasee: A.Tawasee, youth: () => <A.Program mod="youth" what="Youth program" />,
  ica: () => <A.Program mod="ica" what="ICA program" />, dawah: () => <A.Program mod="dawah" what="Dawah program" />,
  health: A.Health, timewaste: A.TimeWaste, sleep: A.Sleep,
  tawbah: B.Tawbah, forgive: B.Forgive, mutalla: B.Mutalla, career: B.Career,
  reflection: C.Reflection, missed: C.Missed, goals: C.Goals, calendar: C.Calendar, reports: C.Reports,
  reminders: C.Reminders, leaderboard: C.Leaderboard, admin: C.Admin, more: C.More,
};

export default function ModulePage() {
  const { slug } = useParams();
  const { readOnly } = useApp();
  const Page = MAP[slug];
  if (!Page) notFound();
  const meta = MODULES.find((m) => m.slug === slug);
  const title = meta ? `${meta.icon} ${meta.title}` : slug === 'admin' ? 'Users' : slug === 'more' ? 'Everything' : '';
  return (
    <>
      <h1 className="h1">{title}</h1>
      <fieldset className="fs" disabled={readOnly && slug !== 'admin'}><Page /></fieldset>
    </>
  );
}
