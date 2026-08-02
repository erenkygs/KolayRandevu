<script setup lang="ts">
import { computed } from "vue";
import type { Appointment, AppointmentStatus, Staff } from "@/types";
import { parseLocalDate, todayLocalDateString } from "@/lib/date";
import Icon from "@/components/ui/Icon.vue";

const props = defineProps<{
  date: string;
  staffColumns: Staff[];
  appointments: Appointment[];
  startHour: number;
  endHour: number;
}>();

const emit = defineEmits<{
  "create-slot": [payload: { staffId: string; time: string }];
  "select-appointment": [appointment: Appointment];
}>();

const SLOT_MINUTES = 30;
const ROW_HEIGHT = 48;

const blockStyles: Record<AppointmentStatus, string> = {
  PENDING: "bg-amber-50 border-amber-300 text-amber-800",
  CONFIRMED: "bg-sky-50 border-sky-300 text-sky-800",
  CANCELLED: "bg-gray-50 border-gray-300 text-gray-400 line-through",
  COMPLETED: "bg-emerald-50 border-emerald-300 text-emerald-800",
  NO_SHOW: "bg-rose-50 border-rose-300 text-rose-800",
};

const slots = computed(() => {
  const list: { hour: number; minute: number; isHour: boolean }[] = [];
  for (let m = props.startHour * 60; m < props.endHour * 60; m += SLOT_MINUTES) {
    list.push({ hour: Math.floor(m / 60), minute: m % 60, isHour: m % 60 === 0 });
  }
  return list;
});

const gridTemplateRows = computed(() => `repeat(${slots.value.length}, ${ROW_HEIGHT}px)`);

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function minutesFromDayStart(iso: string) {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes() - props.startHour * 60;
}

function appointmentPosition(appointment: Appointment) {
  const durationMinutes = (new Date(appointment.endTime).getTime() - new Date(appointment.startTime).getTime()) / 60_000;
  const startOffset = minutesFromDayStart(appointment.startTime);
  const rowStart = Math.round(startOffset / SLOT_MINUTES) + 1;
  const rowSpan = Math.max(1, Math.round(durationMinutes / SLOT_MINUTES));
  const columnIndex = props.staffColumns.findIndex((s) => s.id === appointment.staffId);
  return { rowStart, rowSpan, columnIndex };
}

const positionedAppointments = computed(() =>
  props.appointments
    .map((appointment) => ({ appointment, ...appointmentPosition(appointment) }))
    .filter((p) => p.columnIndex !== -1 && p.rowStart >= 1 && p.rowStart <= slots.value.length),
);

const nowLine = computed(() => {
  if (props.date !== todayLocalDateString()) return null;
  const now = new Date();
  const offset = now.getHours() * 60 + now.getMinutes() - props.startHour * 60;
  const totalMinutes = (props.endHour - props.startHour) * 60;
  if (offset < 0 || offset > totalMinutes) return null;
  return (offset / SLOT_MINUTES) * ROW_HEIGHT;
});

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function handleSlotClick(staffId: string, slot: { hour: number; minute: number }) {
  const d = parseLocalDate(props.date);
  d.setHours(slot.hour, slot.minute, 0, 0);
  emit("create-slot", { staffId, time: `${props.date}T${pad(slot.hour)}:${pad(slot.minute)}` });
}
</script>

<template>
  <div class="bg-white border border-gray-200 rounded-2xl shadow-soft overflow-hidden">
    <div v-if="staffColumns.length === 0" class="p-10 text-center text-sm text-gray-500">
      Takvimi görüntülemek için önce en az bir personel ekleyin.
    </div>
    <div v-else class="flex">
      <!-- Time label column -->
      <div class="w-14 shrink-0 border-r border-gray-100">
        <div class="h-11 border-b border-gray-100 sticky top-0 bg-white z-10" />
        <div class="grid" :style="{ gridTemplateRows }">
          <div
            v-for="(slot, i) in slots"
            :key="i"
            class="relative"
            :style="{ gridRow: `${i + 1} / span 1` }"
          >
            <span v-if="slot.isHour" class="absolute top-0.5 right-2 text-[11px] font-medium text-gray-400">
              {{ pad(slot.hour) }}:00
            </span>
          </div>
        </div>
      </div>

      <!-- Scrollable staff grid -->
      <div class="flex-1 overflow-x-auto">
        <div class="min-w-max">
          <div class="grid h-11 border-b border-gray-100 sticky top-0 bg-white z-10" :style="{ gridTemplateColumns: `repeat(${staffColumns.length}, minmax(150px, 1fr))` }">
            <div
              v-for="staff in staffColumns"
              :key="staff.id"
              class="flex items-center gap-2 px-3 border-l border-gray-100 first:border-l-0"
            >
              <span class="w-5 h-5 rounded-full bg-gold-50 text-gold-700 ring-1 ring-gold-200 flex items-center justify-center text-[10px] font-bold shrink-0">
                {{ staff.name.charAt(0).toUpperCase() }}
              </span>
              <span class="text-xs font-semibold text-gray-700 truncate">{{ staff.name }}</span>
            </div>
          </div>

          <div class="relative grid" :style="{ gridTemplateColumns: `repeat(${staffColumns.length}, minmax(150px, 1fr))`, gridTemplateRows }">
            <template v-for="(staff, colIndex) in staffColumns" :key="staff.id">
              <button
                v-for="(slot, rowIndex) in slots"
                :key="`${staff.id}-${rowIndex}`"
                type="button"
                class="border-l border-b border-gray-50 first:border-l-0 hover:bg-gold-50/50 transition-colors"
                :class="{ 'border-t border-gray-200': slot.isHour }"
                :style="{ gridRow: `${rowIndex + 1} / span 1`, gridColumn: colIndex + 1 }"
                @click="handleSlotClick(staff.id, slot)"
              />
            </template>

            <div
              v-for="{ appointment, rowStart, rowSpan, columnIndex } in positionedAppointments"
              :key="appointment.id"
              class="relative m-0.5 rounded-lg border px-2 py-1 text-left overflow-hidden cursor-pointer hover:shadow-soft hover:z-20 transition-shadow"
              :class="blockStyles[appointment.status]"
              :style="{ gridRow: `${rowStart} / span ${rowSpan}`, gridColumn: columnIndex + 1 }"
              @click="emit('select-appointment', appointment)"
            >
              <p class="text-[11px] font-semibold leading-tight truncate">{{ formatTime(appointment.startTime) }} · {{ appointment.service?.name }}</p>
              <p class="text-[11px] leading-tight truncate opacity-80">{{ appointment.customer?.name }}</p>
              <Icon v-if="appointment.customerPackageId" name="award" :size="10" class="absolute top-1 right-1 opacity-70" />
            </div>

            <div
              v-if="nowLine !== null"
              class="absolute left-0 right-0 flex items-center pointer-events-none z-10"
              :style="{ top: `${nowLine}px` }"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-rose-500 -ml-0.5" />
              <span class="flex-1 h-px bg-rose-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
