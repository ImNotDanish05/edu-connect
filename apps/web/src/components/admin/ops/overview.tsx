"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button, Input, toast } from "@open-lms/ui";
import type { AdminStats } from "@open-lms/types";
import { api } from "@/lib/api";
import { presetRange, rangeDays } from "@/lib/admin";
import { saveBlob } from "@/lib/download";
import { errorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { qk } from "@/lib/query-keys";
import { ErrorState } from "@/components/common/states";
import { UnderlineTabs } from "@/components/common/underline-tabs";
import { AdminPage, AdminSection, Chart, DataTable, StatLine, useAdminSession, useUrlState, type Column, type StatItem } from "../shell";

type Preset = "7" | "30" | "90" | "custom";
type Metric = "enrollments" | "signups" | "completions" | "orders";
const METRICS: { value: Metric; label: string }[] = [
  { value: "enrollments", label: "Pendaftaran Modul" },
  { value: "signups", label: "Pendaftaran Akun" },
  { value: "completions", label: "Modul Selesai" },
  { value: "orders", label: "Transaksi Lunas" },
];

/** The range the URL asks for; a broken custom range falls back to the last 30 days. */
export function resolveRange(preset: string, from: string, to: string, now = new Date()): { preset: Preset; from: string; to: string; error: string | null } {
  if (preset === "custom") {
    const days = rangeDays(from, to);
    if (!days) return { preset: "custom", ...presetRange(30, now), error: "Pilih tanggal mulai sebelum atau sama dengan tanggal akhir." };
    if (days > 366) return { preset: "custom", ...presetRange(30, now), error: "Rentang maksimal 366 hari." };
    return { preset: "custom", from, to, error: null };
  }
  const p: Preset = preset === "7" || preset === "90" ? preset : "30";
  return { preset: p, ...presetRange(Number(p), now), error: null };
}

const n = (v: number) => new Intl.NumberFormat("id-ID").format(v);

export function AdminOverview() {
  const session = useAdminSession();
  const url = useUrlState();
  const range = resolveRange(url.get("range") || "30", url.get("from"), url.get("to"));
  const [metric, setMetric] = useState<Metric>("enrollments");
  const [exporting, setExporting] = useState(false);
  const q = useQuery({ queryKey: qk.admin.list("stats", { from: range.from, to: range.to }), queryFn: () => api().admin.stats({ from: range.from, to: range.to }), placeholderData: (p) => p });
  const s = q.data;

  const exportCsv = async () => {
    setExporting(true);
    try {
      saveBlob(await api().admin.statsCsv({ from: range.from, to: range.to }), `stats-${range.from}-to-${range.to}.csv`);
    } catch (e) {
      toast.error({ title: errorMessage(e) });
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminPage
      title="Ringkasan (Overview)"
      description={session.isInstructor ? "Statistik performa modul yang kamu kelola." : s ? `Statistik live database · Zona waktu ${s.range.timezone}.` : "Ringkasan operasional EduConnect."}
      actions={
        <Button variant="outline" onClick={() => void exportCsv()} loading={exporting} data-testid="overview-export">
          <Download /> Ekspor CSV
        </Button>
      }
      filters={<RangePicker preset={range.preset} from={range.from} to={range.to} error={range.error} onChange={(p) => url.set(p)} />}
      testId="admin-overview"
    >
      {q.isError && !s ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <div className="space-y-10">
          <StatLine loading={!s} size="lg" items={totalsItems(s)} testId="overview-totals" />
          <EduConnectOverviewSection stats={s} />
          <Revenue stats={s} />
          <AdminSection title="Aktivitas Harian" id="activity">
            <UnderlineTabs tabs={METRICS} value={metric} onChange={setMetric} label="Metrik" size="sm" className="mb-4" />
            {s ? (
              <Chart data={s.daily} series={[{ key: metric, label: METRICS.find((m) => m.value === metric)!.label }]} type={s.daily.length > 45 ? "line" : "bar"} title={`${METRICS.find((m) => m.value === metric)!.label} per hari`} testId="overview-chart" />
            ) : (
              <div className="h-[240px] animate-shimmer rounded-md bg-muted" aria-hidden />
            )}
          </AdminSection>
          <TopCourses stats={s} loading={!s} />
        </div>
      )}
    </AdminPage>
  );
}

function totalsItems(s: AdminStats | undefined): StatItem[] {
  const t = s?.totals;
  return [
    { label: "Siswa", value: t ? n(t.learners) : "", hint: t ? `${n(t.newLearners)} baru` : undefined, testId: "stat-learners" },
    { label: "Siswa Aktif", value: t ? n(t.activeLearners) : "" },
    { label: "Modul Tayang", value: t ? n(t.publishedCourses) : "", href: "/admin/courses" },
    { label: "Pendaftaran Modul", value: t ? n(t.newEnrollments) : "", hint: t ? `${n(t.enrollments)} total aktif` : undefined },
    { label: "Modul Selesai", value: t ? n(t.completions) : "" },
    { label: "Sertifikat", value: t ? n(t.certificates) : "" },
    { label: "Menunggu Penilaian", value: t ? n(t.pendingGrading) : "", href: "/admin/grading" },
    ...(t && t.openReports > 0 ? [{ label: "Laporan Terbuka", value: n(t.openReports), href: "/admin/moderation" }] : []),
  ];
}

function EduConnectOverviewSection({ stats }: { stats: AdminStats | undefined }) {
  const e = stats?.educonnect;
  if (!e) return null;
  return (
    <AdminSection title="Ekosistem EduConnect" description="Data live langsung dari database PostgreSQL saat ini." id="educonnect-live">
      <StatLine
        testId="overview-educonnect"
        items={[
          {
            label: "Siswa Terprofil",
            value: n(e.profiledLearners),
            hint: `dari ${n(stats.totals.learners)} siswa (SD–SMA/SMK)`,
            href: "/admin/learners",
          },
          {
            label: "Mentor Aktif",
            value: n(e.mentorsActive),
            hint: `${n(e.mentorsUndip)} Mitra UNDIP · ${n(e.mentorsVerified)} terverifikasi`,
            href: "/admin/mentors",
          },
          {
            label: "Sesi Mentoring",
            value: n(e.sessionsTotal),
            hint: `${n(e.sessionsPending)} menunggu · ${n(e.sessionsConfirmed)} terkonfirmasi · ${n(e.sessionsCompleted)} selesai`,
            href: "/admin/mentors",
          },
          {
            label: "Peluang Aktif",
            value: n(e.opportunitiesActive),
            hint: `dari ${n(e.opportunitiesTotal)} total · ${n(e.opportunityBookmarks)} bookmark`,
            href: "/admin/opportunities",
          },
        ]}
      />
    </AdminSection>
  );
}

function Revenue({ stats }: { stats: AdminStats | undefined }) {
  if (!stats) return null;
  const idrRevenue = stats.revenue.filter((r) => r.currency === "IDR");
  const idrMrr = stats.mrr.filter((m) => m.currency === "IDR");
  if (!idrRevenue.length && !idrMrr.length) return null;
  return (
    <AdminSection title="Pendapatan & Langganan (IDR)" description="Menampilkan transaksi lunas dan langganan aktif dalam mata uang Rupiah (IDR)." id="revenue">
      {idrRevenue.length ? (
        <StatLine
          testId="overview-revenue"
          items={idrRevenue.map((r) => ({
            label: "Pendapatan Bersih (IDR)",
            value: formatMoney({ amountMinor: r.net, currency: r.currency }),
            hint: `${formatMoney({ amountMinor: r.gross, currency: r.currency })} kotor${r.refunded ? `, ${formatMoney({ amountMinor: r.refunded, currency: r.currency })} refund` : ""} · ${n(r.orders)} transaksi`,
          }))}
        />
      ) : (
        <p className="text-[14px] text-muted-foreground">Belum ada transaksi IDR lunas pada rentang ini.</p>
      )}
      {idrMrr.length ? (
        <StatLine
          className="mt-6"
          testId="overview-mrr"
          items={idrMrr.map((m) => ({
            label: "Langganan Bulanan Aktif (MRR)",
            value: formatMoney({ amountMinor: m.amountMinor, currency: m.currency }),
            hint: `${n(m.subscribers)} pelanggan aktif`,
          }))}
        />
      ) : null}
      {stats.totals.refunds ? <p className="mt-4 text-[13px] text-muted-foreground">{n(stats.totals.refunds)} refund pada rentang ini.</p> : null}
    </AdminSection>
  );
}

type TopRow = AdminStats["topCourses"][number];

function TopCourses({ stats, loading }: { stats: AdminStats | undefined; loading: boolean }) {
  const columns = useMemo<Column<TopRow>[]>(
    () => [
      {
        key: "title",
        header: "Modul",
        cell: (r) => (
          <Link href={`/admin/courses/${r.id}`} className="font-medium text-foreground hover:text-link hover:underline">
            {r.title}
          </Link>
        ),
        sortValue: (r) => r.title,
      },
      { key: "enrollments", header: "Pendaftar", align: "right", cell: (r) => n(r.enrollments), sortValue: (r) => r.enrollments },
      { key: "completions", header: "Selesai", align: "right", cell: (r) => n(r.completions), sortValue: (r) => r.completions, hideBelow: "sm" },
      { key: "rate", header: "Tingkat Selesai", align: "right", cell: (r) => (r.enrollments ? `${Math.round((r.completions / r.enrollments) * 100)}%` : "n/a"), sortValue: (r) => (r.enrollments ? r.completions / r.enrollments : null), hideBelow: "md" },
      { key: "rating", header: "Rating", align: "right", cell: (r) => (r.rating === null ? "n/a" : r.rating.toFixed(1)), sortValue: (r) => r.rating, hideBelow: "sm" },
    ],
    [],
  );
  return (
    <AdminSection title="Modul Terpopuler" description="Berdasarkan jumlah pendaftaran modul pada rentang ini." id="top-courses">
      <DataTable
        caption="Modul terpopuler"
        rows={stats?.topCourses ?? []}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        skeletonRows={5}
        empty={{ title: "Belum ada pendaftaran pada rentang ini" }}
        testId="overview-top-courses"
      />
    </AdminSection>
  );
}

function RangePicker({ preset, from, to, error, onChange }: { preset: Preset; from: string; to: string; error: string | null; onChange: (p: Record<string, string | null>) => void }) {
  const [draft, setDraft] = useState({ from, to });
  const tabs: { value: Preset; label: string }[] = [
    { value: "7", label: "7 Hari Terakhir" },
    { value: "30", label: "30 Hari Terakhir" },
    { value: "90", label: "90 Hari Terakhir" },
    { value: "custom", label: "Kustom" },
  ];
  return (
    <div className="border-b border-border">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <UnderlineTabs
          tabs={tabs}
          value={preset}
          label="Rentang tanggal"
          className="border-b-0"
          onChange={(v) => {
            if (v === "custom") {
              setDraft({ from, to });
              onChange({ range: "custom", from, to });
            } else onChange({ range: v === "30" ? null : v, from: null, to: null });
          }}
        />
        {preset === "custom" ? (
          <form
            className="flex flex-wrap items-center gap-2 pb-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              onChange({ range: "custom", from: draft.from, to: draft.to });
            }}
          >
            <label className="sr-only" htmlFor="range-from">Dari</label>
            <Input id="range-from" type="date" value={draft.from} max={draft.to} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} className="h-9 w-[150px]" data-testid="range-from" />
            <span className="text-[13px] text-muted-foreground">s/d</span>
            <label className="sr-only" htmlFor="range-to">Sampai</label>
            <Input id="range-to" type="date" value={draft.to} min={draft.from} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} className="h-9 w-[150px]" data-testid="range-to" />
            <Button type="submit" size="sm" variant="outline" data-testid="range-apply">
              Terapkan
            </Button>
          </form>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="pb-2 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
