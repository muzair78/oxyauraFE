"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getUser } from "@/lib/auth";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Activity, Clock, Droplets, Flame, FlaskConical, HeartPulse, Pencil, Plus, Scale, Thermometer, Wind, X } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

interface HealthReading {
  id: string;
  userId: string;
  weight_kg: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  blood_sugar_mgdl: number | null;
  sugar_context: string | null;
  oxygen_spo2: number | null;
  heart_rate_bpm: number | null;
  body_temperature_c: number | null;
  notes: string | null;
  logged_at: string;
  created_at: string | null;
}

function toReadingNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatLoggedAt(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function noDataStatus() {
  return {
    label: "No data",
    badgeClass: "bg-slate-100 text-slate-500",
    textClass: "text-slate-400",
  };
}

function getBpStatus(systolic: number | null, diastolic: number | null) {
  if (systolic == null || diastolic == null) return noDataStatus();
  if (systolic < 90 || diastolic < 60) {
    return { label: "Low", badgeClass: "bg-amber-50 text-amber-600", textClass: "text-amber-500" };
  }
  if (systolic >= 130 || diastolic >= 80) {
    return { label: "High", badgeClass: "bg-rose-50 text-rose-600", textClass: "text-rose-500" };
  }
  return { label: "Normal", badgeClass: "bg-emerald-50 text-emerald-600", textClass: "text-emerald-500" };
}

function getHrStatus(bpm: number | null) {
  if (bpm == null) return noDataStatus();
  if (bpm < 60) return { label: "Low", badgeClass: "bg-amber-50 text-amber-600", textClass: "text-amber-500" };
  if (bpm > 100) return { label: "High", badgeClass: "bg-rose-50 text-rose-600", textClass: "text-rose-500" };
  return { label: "Normal", badgeClass: "bg-emerald-50 text-emerald-600", textClass: "text-emerald-500" };
}

function getSugarStatus(level: number | null) {
  if (level == null) return noDataStatus();
  if (level < 70) return { label: "Low", badgeClass: "bg-amber-50 text-amber-600", textClass: "text-amber-500" };
  if (level > 140) return { label: "High", badgeClass: "bg-rose-50 text-rose-600", textClass: "text-rose-500" };
  return { label: "Normal", badgeClass: "bg-emerald-50 text-emerald-600", textClass: "text-emerald-500" };
}

function getSpo2Status(spo2: number | null) {
  if (spo2 == null) return noDataStatus();
  if (spo2 < 95) return { label: "Low", badgeClass: "bg-amber-50 text-amber-600", textClass: "text-amber-500" };
  return { label: "Normal", badgeClass: "bg-emerald-50 text-emerald-600", textClass: "text-emerald-500" };
}

function getTempStatus(celsius: number | null) {
  if (celsius == null) return noDataStatus();
  if (celsius < 36.1) return { label: "Low", badgeClass: "bg-amber-50 text-amber-600", textClass: "text-amber-500" };
  if (celsius >= 38) return { label: "High", badgeClass: "bg-rose-50 text-rose-600", textClass: "text-rose-500" };
  return { label: "Normal", badgeClass: "bg-emerald-50 text-emerald-600", textClass: "text-emerald-500" };
}

function formatTemperature(celsius: number | null) {
  if (celsius == null) return "—";
  return String(Number(celsius.toFixed(1)));
}

function sugarContextLabel(context: string | null | undefined) {
  if (context === "fasting") return "Fasting";
  if (context === "after_meal") return "Post-meal";
  if (context === "before_meal") return "Random";
  return "";
}

function formValuesForMetric(id: string, reading: HealthReading | null): Record<string, string> {
  if (!reading) return {};
  if (id === "blood_pressure") {
    return {
      systolic: reading.bp_systolic != null ? String(reading.bp_systolic) : "",
      diastolic: reading.bp_diastolic != null ? String(reading.bp_diastolic) : "",
    };
  }
  if (id === "blood_sugar") {
    return {
      level: reading.blood_sugar_mgdl != null ? String(reading.blood_sugar_mgdl) : "",
      reading_type: sugarContextLabel(reading.sugar_context),
    };
  }
  if (id === "heart_rate") {
    return { bpm: reading.heart_rate_bpm != null ? String(reading.heart_rate_bpm) : "" };
  }
  if (id === "spo2") {
    return { spo2: reading.oxygen_spo2 != null ? String(reading.oxygen_spo2) : "" };
  }
  if (id === "weight") {
    return { kg: reading.weight_kg != null ? String(reading.weight_kg) : "" };
  }
  if (id === "body_temperature") {
    const temp = toReadingNumber(reading.body_temperature_c);
    return { celsius: temp == null ? "" : formatTemperature(temp) };
  }
  return {};
}

function EditReadingButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Update ${label}`}
      title={`Update ${label}`}
      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
    >
      <Pencil className="size-3.5" />
    </button>
  );
}

function bpChartDomain(systolic: number | null, diastolic: number | null): [number, number] {
  if (systolic == null && diastolic == null) return [40, 180];
  const sys = systolic ?? 120;
  const dia = diastolic ?? 80;
  const low = Math.min(sys, dia);
  const high = Math.max(sys, dia);
  return [Math.max(0, low - 25), high + 25];
}

/** Arterial-style pulse scaled to the latest systolic / diastolic reading. */
function buildBpPulseSeries(systolic: number, diastolic: number, offset = 0, points = 48) {
  const range = Math.max(systolic - diastolic, 8);
  const cycle = 16;
  return Array.from({ length: points }, (_, i) => {
    const x = ((i + offset) % cycle) / cycle;
    let shape: number;
    if (x < 0.12) shape = x / 0.12;
    else if (x < 0.22) shape = 1 - ((x - 0.12) / 0.1) * 0.42;
    else if (x < 0.34) shape = 0.58 + ((x - 0.22) / 0.12) * 0.16;
    else shape = 0.74 * Math.exp(-(x - 0.34) * 6);
    return {
      t: i,
      systolic: Math.round(diastolic + range * shape),
      diastolic,
    };
  });
}

function getBpPulseData(systolic: number | null, diastolic: number | null) {
  if (systolic == null || diastolic == null) return [];
  return buildBpPulseSeries(systolic, diastolic);
}

/** Static ECG-style wave scaled to the latest heart rate. */
function buildHrPulseSeries(bpm: number, points = 48) {
  const cycle = 16;
  const base = Math.max(bpm - 18, 40);
  const peak = bpm + 12;
  return Array.from({ length: points }, (_, i) => {
    const x = (i % cycle) / cycle;
    let shape = 0.18;
    if (x < 0.08) shape = 0.18 + (x / 0.08) * 0.08;
    else if (x < 0.14) shape = 1;
    else if (x < 0.2) shape = 0.08;
    else if (x < 0.42) shape = 0.18 + Math.sin(((x - 0.2) / 0.22) * Math.PI) * 0.22;
    return { t: i, bpm: Math.round(base + (peak - base) * shape) };
  });
}

function parseLatestReading(payload: unknown): HealthReading | null {
  if (!payload || typeof payload !== "object") return null;
  const data = payload as Record<string, unknown>;
  if (Array.isArray(payload)) return (payload[payload.length - 1] ?? null) as HealthReading | null;
  if (data.id || data.bp_systolic != null || data.heart_rate_bpm != null || data.body_temperature_c != null) {
    return payload as HealthReading;
  }
  if (data.data) return parseLatestReading(data.data);
  return null;
}

function EmptyReading() {
  return (
    <div className="flex h-full min-h-[130px] items-center justify-center rounded-xl bg-slate-50 text-xs font-medium text-slate-400">
      No reading set yet
    </div>
  );
}

function MetricShell({
  icon,
  iconBg,
  iconColor,
  title,
  value,
  unit,
  status,
  statusColor,
  lastUpdated,
  borderClass = "border-slate-100",
  onEdit,
  children,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  value: string;
  unit: string;
  status: string;
  statusColor: string;
  lastUpdated: string;
  borderClass?: string;
  onEdit?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-md border ${borderClass} bg-white p-5 shadow-sm flex flex-col gap-4`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`flex size-10 items-center justify-center rounded-xl ${iconBg}`}>
            <span className={iconColor}>{icon}</span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{title}</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-extrabold tracking-tight text-slate-900">{value}</span>
              <span className="text-xs font-medium text-slate-400">{unit}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColor}`}>{status}</span>
          {onEdit && <EditReadingButton onClick={onEdit} label={title} />}
        </div>
      </div>
      <div className="h-[130px] w-full min-h-[130px]">{children}</div>
      <div className="flex items-center gap-1.5 -mt-2">
        <Clock className="size-3 shrink-0 text-slate-400" />
        <p className="text-[11px] text-slate-400 font-medium">Last updated: {lastUpdated}</p>
      </div>
    </div>
  );
}

function LiveBPCard({ reading, onEdit }: { reading: HealthReading | null; onEdit: () => void }) {
  const systolic = toReadingNumber(reading?.bp_systolic);
  const diastolic = toReadingNumber(reading?.bp_diastolic);
  const data = getBpPulseData(systolic, diastolic);
  const status = getBpStatus(systolic, diastolic);
  const [yMin, yMax] = bpChartDomain(systolic, diastolic);
  const hasReading = systolic != null && diastolic != null;

  return (
    <div className="rounded-md border border-rose-100 bg-white p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-10 items-center justify-center rounded-xl bg-rose-50 relative">
            <Activity className="size-5 text-rose-500" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Blood Pressure</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                {hasReading ? `${systolic}/${diastolic}` : "—"}
              </span>
              <span className="text-xs font-medium text-slate-400">mmHg</span>
            </div>
            {hasReading && (
              <p className={`text-[11px] font-semibold mt-0.5 ${status.textClass}`}>
                {status.label === "Low" && "Lower than normal range"}
                {status.label === "Normal" && "Normal"}
                {status.label === "High" && "Higher than normal range"}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${status.badgeClass}`}>{status.label}</span>
          <EditReadingButton onClick={onEdit} label="Blood Pressure" />
        </div>
      </div>

      <div className="h-[130px] w-full min-h-[130px]">
        {!hasReading ? (
          <EmptyReading />
        ) : (
          <ResponsiveContainer width="100%" height={130}>
            <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="liveBpSys" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="t" hide />
              <YAxis domain={[yMin, yMax]} hide allowDataOverflow />
              <Area
                isAnimationActive={false}
                type="linear"
                dataKey="systolic"
                stroke="#f43f5e"
                strokeWidth={2}
                fill="url(#liveBpSys)"
                fillOpacity={1}
                baseValue={yMin}
                dot={false}
              />
              <Line
                isAnimationActive={false}
                type="linear"
                dataKey="diastolic"
                stroke="#fb923c"
                strokeWidth={2}
                strokeDasharray="4 3"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex items-center gap-1.5 -mt-2">
        <Clock className="size-3 shrink-0 text-slate-400" />
        <p className="text-[11px] text-slate-400 font-medium">
          Last updated: {hasReading ? formatLoggedAt(reading?.logged_at) : "—"}
        </p>
      </div>
    </div>
  );
}

function LiveHRCard({ reading, onEdit }: { reading: HealthReading | null; onEdit: () => void }) {
  const bpm = toReadingNumber(reading?.heart_rate_bpm);
  const status = getHrStatus(bpm);
  const data = bpm == null ? [] : buildHrPulseSeries(bpm);
  const yMin = bpm == null ? 40 : Math.max(bpm - 30, 30);
  const yMax = bpm == null ? 120 : bpm + 30;

  return (
    <MetricShell
      icon={<HeartPulse className="size-5" />}
      iconBg="bg-teal-50"
      iconColor="text-teal-600"
      title="Heart Rate"
      value={bpm == null ? "—" : String(bpm)}
      unit="bpm"
      status={status.label}
      statusColor={status.badgeClass}
      lastUpdated={bpm == null ? "—" : formatLoggedAt(reading?.logged_at)}
      borderClass="border-teal-100"
      onEdit={onEdit}
    >
      {bpm == null ? (
        <EmptyReading />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="liveHrGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#008B8B" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#008B8B" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="t" hide />
            <YAxis domain={[yMin, yMax]} hide />
            <Area
              isAnimationActive={false}
              type="monotoneX"
              dataKey="bpm"
              stroke="#008B8B"
              strokeWidth={2.5}
              fill="url(#liveHrGrad)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </MetricShell>
  );
}

function ValueReadingCard({
  icon,
  iconBg,
  iconColor,
  title,
  value,
  unit,
  status,
  statusColor,
  lastUpdated,
  hasReading,
  highlightClass,
  highlightTextClass,
  onEdit,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  value: string;
  unit: string;
  status: string;
  statusColor: string;
  lastUpdated: string;
  hasReading: boolean;
  highlightClass: string;
  highlightTextClass: string;
  onEdit?: () => void;
}) {
  return (
    <MetricShell
      icon={icon}
      iconBg={iconBg}
      iconColor={iconColor}
      title={title}
      value={hasReading ? value : "—"}
      unit={unit}
      status={status}
      statusColor={statusColor}
      lastUpdated={hasReading ? lastUpdated : "—"}
      onEdit={onEdit}
    >
      {hasReading ? (
        <div className={`flex h-full items-center justify-center rounded-xl ${highlightClass}`}>
          <p className={`text-3xl font-black tracking-tight ${highlightTextClass}`}>
            {value}
            <span className="ml-1 text-sm font-semibold text-slate-400">{unit}</span>
          </p>
        </div>
      ) : (
        <EmptyReading />
      )}
    </MetricShell>
  );
}

export default function DailyHealth() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reading, setReading] = useState<HealthReading | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [editFromCard, setEditFromCard] = useState(false);
  const user = getUser();

  useEffect(() => {
    if (!user?.id) return;
    api
      .get(`/health-readings/user/${user.id}`)
      .then((res) => setReading(parseLatestReading(res.data)))
      .catch((err) => {
        if (err?.response?.status === 404) setReading(null);
        else console.error("Failed to fetch health reading:", err);
      });
  }, [user?.id, reloadToken]);

  const sugar = toReadingNumber(reading?.blood_sugar_mgdl);
  const spo2 = toReadingNumber(reading?.oxygen_spo2);
  const weight = toReadingNumber(reading?.weight_kg);
  const temperature = toReadingNumber(reading?.body_temperature_c);
  const sugarStatus = getSugarStatus(sugar);
  const spo2Status = getSpo2Status(spo2);
  const tempStatus = getTempStatus(temperature);

  const metrics = [
    { id: "blood_pressure", label: "Blood Pressure", icon: <Activity className="size-4" />, color: "bg-rose-50 border-rose-200 text-rose-600" },
    { id: "blood_sugar", label: "Blood Sugar", icon: <Droplets className="size-4" />, color: "bg-amber-50 border-amber-200 text-amber-600" },
    { id: "heart_rate", label: "Heart Rate", icon: <HeartPulse className="size-4" />, color: "bg-teal-50 border-teal-200 text-teal-600" },
    { id: "spo2", label: "SpO₂", icon: <Wind className="size-4" />, color: "bg-sky-50 border-sky-200 text-sky-600" },
    { id: "weight", label: "Weight", icon: <Scale className="size-4" />, color: "bg-violet-50 border-violet-200 text-violet-600" },
    { id: "body_temperature", label: "Temperature", icon: <Thermometer className="size-4" />, color: "bg-orange-50 border-orange-200 text-orange-600" },
  ];

  const fieldMap: Record<string, { name: string; placeholder: string; unit: string; type?: string }[]> = {
    blood_pressure: [
      { name: "systolic", placeholder: "e.g. 120", unit: "mmHg (Systolic)" },
      { name: "diastolic", placeholder: "e.g. 80", unit: "mmHg (Diastolic)" },
    ],
    blood_sugar: [
      { name: "level", placeholder: "e.g. 97", unit: "mg/dL" },
      { name: "reading_type", placeholder: "Fasting / Post-meal / Random", unit: "Reading Type" },
    ],
    heart_rate: [
      { name: "bpm", placeholder: "e.g. 72", unit: "bpm" },
    ],
    spo2: [
      { name: "spo2", placeholder: "e.g. 98", unit: "%" },
    ],
    weight: [
      { name: "kg", placeholder: "e.g. 74.2", unit: "kg" },
    ],
    body_temperature: [
      { name: "celsius", placeholder: "e.g. 36.6", unit: "°C" },
    ],
  };

  const handleMetricSelect = (id: string) => {
    setSelectedMetric(id);
    setFormValues(editFromCard ? formValuesForMetric(id, reading) : {});
  };

  const openEdit = (id: string) => {
    setEditFromCard(true);
    setSelectedMetric(id);
    setFormValues(formValuesForMetric(id, reading));
    setModalOpen(true);
  };

  const openLogModal = () => {
    setEditFromCard(false);
    setSelectedMetric(null);
    setFormValues({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMetric || !user) return;

    const payload: Record<string, unknown> = {
      userId: user.id,
      logged_at: new Date().toISOString(),
    };

    if (selectedMetric === "blood_pressure") {
      payload.bp_systolic = Number(formValues.systolic);
      payload.bp_diastolic = Number(formValues.diastolic);
    } else if (selectedMetric === "blood_sugar") {
      payload.blood_sugar_mgdl = Number(formValues.level);
      const ctx = formValues.reading_type?.toLowerCase();
      if (ctx === "fasting") payload.sugar_context = "fasting";
      else if (ctx === "post-meal" || ctx === "post_meal") payload.sugar_context = "after_meal";
      else payload.sugar_context = "before_meal";
    } else if (selectedMetric === "heart_rate") {
      payload.heart_rate_bpm = Number(formValues.bpm);
    } else if (selectedMetric === "spo2") {
      payload.oxygen_spo2 = Number(formValues.spo2);
    } else if (selectedMetric === "weight") {
      payload.weight_kg = Number(formValues.kg);
    } else if (selectedMetric === "body_temperature") {
      payload.body_temperature_c = Number(formValues.celsius);
    }

    try {
      setIsSubmitting(true);
      const res = await api.post("/health-readings/", payload);
      console.log(res.data , "res.data");
      setReading(parseLatestReading(res.data) ?? reading);
      setReloadToken((n) => n + 1);
    } catch (err) {
      console.error("Failed to save health reading:", err);
    } finally {
      setIsSubmitting(false);
      setModalOpen(false);
      setSelectedMetric(null);
      setFormValues({});
      setEditFromCard(false);
    }
  };

  const handleClose = () => {
    setModalOpen(false);
    setSelectedMetric(null);
    setFormValues({});
    setEditFromCard(false);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 bg-background/95 backdrop-blur-md sticky top-0 z-20">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <h1 className="text-sm font-semibold">Daily Health Insights</h1>
          <div className="ml-auto">
            <button
              onClick={openLogModal}
              className="inline-flex items-center gap-2 bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-primary/90 transition-all"
            >
              <Plus className="size-3.5" />
              Log Health Reading
            </button>
          </div>
        </header>

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={handleClose}
            />
            <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {editFromCard
                      ? `Update ${metrics.find((m) => m.id === selectedMetric)?.label ?? "Reading"}`
                      : "Log Health Reading"}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {editFromCard
                      ? "Change the value and save to update this reading"
                      : "Select a metric then fill in your values"}
                  </p>
                </div>
                <button
                  onClick={handleClose}
                  className="flex size-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-5">
                {metrics.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMetricSelect(m.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${selectedMetric === m.id
                        ? m.color + " shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                      }`}
                  >
                    <span className={selectedMetric === m.id ? "" : "text-slate-400"}>
                      {m.icon}
                    </span>
                    <span className="text-center leading-tight">{m.label}</span>
                  </button>
                ))}
              </div>

              {selectedMetric && (
                <form onSubmit={handleSubmit} className="space-y-4 border-t border-slate-100 pt-4">
                  {fieldMap[selectedMetric].map((field) => (
                    <div key={field.name}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {field.unit}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={field.placeholder}
                        value={formValues[field.name] ?? ""}
                        onChange={(e) =>
                          setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-800 focus:bg-white focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 transition-all placeholder:text-slate-400"
                      />
                    </div>
                  ))}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm active:scale-95 cursor-pointer transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? "Saving..." : editFromCard ? "Update Reading" : "Save Reading"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6 bg-slate-50/50 dark:bg-neutral-950">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <LiveBPCard reading={reading} onEdit={() => openEdit("blood_pressure")} />

            <ValueReadingCard
              icon={<Droplets className="size-5" />}
              iconBg="bg-amber-50"
              iconColor="text-amber-500"
              title="Blood Sugar"
              value={sugar == null ? "—" : String(sugar)}
              unit="mg/dL"
              status={sugarStatus.label}
              statusColor={sugarStatus.badgeClass}
              lastUpdated={formatLoggedAt(reading?.logged_at)}
              hasReading={sugar != null}
              highlightClass="bg-amber-50/60"
              highlightTextClass="text-amber-500"
              onEdit={() => openEdit("blood_sugar")}
            />

            <LiveHRCard reading={reading} onEdit={() => openEdit("heart_rate")} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <ValueReadingCard
              icon={<Wind className="size-5" />}
              iconBg="bg-sky-50"
              iconColor="text-sky-500"
              title="SpO₂ Oxygen Saturation"
              value={spo2 == null ? "—" : String(spo2)}
              unit="%"
              status={spo2Status.label}
              statusColor={spo2Status.badgeClass}
              lastUpdated={formatLoggedAt(reading?.logged_at)}
              hasReading={spo2 != null}
              highlightClass="bg-sky-50/60"
              highlightTextClass="text-sky-500"
              onEdit={() => openEdit("spo2")}
            />

            <ValueReadingCard
              icon={<Scale className="size-5" />}
              iconBg="bg-violet-50"
              iconColor="text-violet-500"
              title="Weight"
              value={weight == null ? "—" : String(weight)}
              unit="kg"
              status={weight == null ? "No data" : "Logged"}
              statusColor={weight == null ? "bg-slate-100 text-slate-500" : "bg-slate-100 text-slate-600"}
              lastUpdated={formatLoggedAt(reading?.logged_at)}
              hasReading={weight != null}
              highlightClass="bg-violet-50/60"
              highlightTextClass="text-violet-500"
              onEdit={() => openEdit("weight")}
            />

            <ValueReadingCard
              icon={<Thermometer className="size-5" />}
              iconBg="bg-orange-50"
              iconColor="text-orange-500"
              title="Body Temperature"
              value={formatTemperature(temperature)}
              unit="°C"
              status={tempStatus.label}
              statusColor={tempStatus.badgeClass}
              lastUpdated={formatLoggedAt(reading?.logged_at)}
              hasReading={temperature != null}
              highlightClass="bg-orange-50/60"
              highlightTextClass="text-orange-500"
              onEdit={() => openEdit("body_temperature")}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <MetricShell
              icon={<FlaskConical className="size-5" />}
              iconBg="bg-cyan-50"
              iconColor="text-cyan-500"
              title="Water Intake"
              value="—"
              unit="glasses"
              status="No data"
              statusColor="bg-slate-100 text-slate-500"
              lastUpdated="—"
            >
              <EmptyReading />
            </MetricShell>

            <MetricShell
              icon={<Flame className="size-5" />}
              iconBg="bg-rose-50"
              iconColor="text-rose-500"
              title="Calories / Nutrition"
              value="—"
              unit="kcal"
              status="No data"
              statusColor="bg-slate-100 text-slate-500"
              lastUpdated="—"
            >
              <EmptyReading />
            </MetricShell>

            <MetricShell
              icon={<Scale className="size-5" />}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-500"
              title="BMI"
              value="—"
              unit="kg/m²"
              status="No data"
              statusColor="bg-slate-100 text-slate-500"
              lastUpdated="—"
            >
              <EmptyReading />
            </MetricShell>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
