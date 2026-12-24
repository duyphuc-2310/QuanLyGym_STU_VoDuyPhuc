// Real-time Cross-Device Sync Utility (Phone <-> Laptop <-> Tablet)
// Uses ntfy.sh HTTPS JSON poll + SSE pub/sub + BroadcastChannel for reliable mobile & desktop sync

const SYNC_TOPIC = 'citygym-stu-vdp-2026-rt-v1';
const NTFY_BASE = 'https://ntfy.sh';

const getDeviceId = (): string => {
  try {
    let id = sessionStorage.getItem('citygym_device_id');
    if (!id) {
      id = 'dev-' + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('citygym_device_id', id);
    }
    return id;
  } catch (e) {
    return 'dev-' + Math.random().toString(36).slice(2, 10);
  }
};

export const DEVICE_ID = getDeviceId();

export type SyncEventType =
  | 'CHECKIN_ADD'
  | 'LEAD_UPSERT'
  | 'LEAD_STATUS'
  | 'LEAD_CONVERT'
  | 'MEMBERSHIP_UPSERT'
  | 'ACCOUNT_UPSERT'
  | 'ACCOUNT_TOGGLE'
  | 'BOOKING_ADD'
  | 'BOOKING_CONFIRM'
  | 'BOOKING_CANCEL'
  | 'BOOKING_COMPLETE'
  | 'COACH_NOTE_ADD'
  | 'RENEWAL_NOTICE_ADD'
  | 'PACKAGE_UPSERT'
  | 'FOOD_UPSERT'
  | 'NUTRITION_LOG_UPSERT'
  | 'NUTRITION_LOG_DELETE'
  | 'NUTRITION_PT_FEEDBACK'
  | 'EXERCISE_UPSERT'
  | 'WORKOUT_PLAN_UPSERT'
  | 'WORKOUT_ITEM_TOGGLE'
  | 'PT_PROFILE_UPSERT'
  | 'PT_SCHEDULE_UPSERT'
  | 'PT_REVIEW_ADD'
  | 'PT_PAYROLL_UPSERT';

export interface SyncMessage {
  senderId: string;
  type: SyncEventType;
  payload: any;
  ts: number;
}

export const publishSyncEvent = (type: SyncEventType, payload: any) => {
  const msg: SyncMessage = {
    senderId: DEVICE_ID,
    type,
    payload,
    ts: Date.now(),
  };

  // 1. Same-browser multi-tab instant sync
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('citygym_realtime');
      bc.postMessage(msg);
      bc.close();
    }
  } catch (e) {}

  // 2. Cross-device internet real-time sync (Phone <-> Laptop)
  try {
    fetch(`${NTFY_BASE}/${SYNC_TOPIC}`, {
      method: 'POST',
      body: JSON.stringify(msg),
      keepalive: true,
    }).catch(() => {});
  } catch (e) {}
};

// Fast HTTPS JSON Poll — reliable on iOS Safari, Android Chrome, Brave Mobile & Zalo in-app browser
export const fetchLatestSyncEvents = async (since = 'all'): Promise<SyncMessage[]> => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(`${NTFY_BASE}/${SYNC_TOPIC}/json?poll=1&since=${since}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const text = await res.text();
    const messages: SyncMessage[] = [];
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const envelope = JSON.parse(trimmed);
        if (envelope.event !== 'message' || !envelope.message) continue;
        const parsed = JSON.parse(envelope.message) as SyncMessage;
        if (parsed && parsed.type) {
          messages.push(parsed);
        }
      } catch (e) {}
    }
    return messages;
  } catch (e) {
    return [];
  }
};

export const subscribeSyncEvents = (
  onEvent: (msg: SyncMessage) => void,
  onStatusChange?: (connected: boolean) => void
): (() => void) => {
  let es: EventSource | null = null;
  let bc: BroadcastChannel | null = null;
  const seenKeys = new Set<string>();

  const handleIncoming = (msg: SyncMessage) => {
    if (!msg || !msg.type || msg.senderId === DEVICE_ID) return;
    const dedupKey = `${msg.senderId}-${msg.type}-${msg.ts}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);
    if (seenKeys.size > 800) {
      const first = seenKeys.values().next().value;
      if (first) seenKeys.delete(first);
    }
    onEvent(msg);
  };

  // 1. BroadcastChannel listener
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('citygym_realtime');
      bc.onmessage = (ev) => {
        if (ev.data) handleIncoming(ev.data as SyncMessage);
      };
    }
  } catch (e) {}

  // 2. Immediate HTTP poll on mount (guarantees mobile gets latest accounts/memberships even if SSE lags)
  fetchLatestSyncEvents('all').then((msgs) => {
    msgs.forEach((m) => handleIncoming(m));
  });

  // 3. Re-poll when mobile user returns from Zalo / background app
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      fetchLatestSyncEvents('24h').then((msgs) => {
        msgs.forEach((m) => handleIncoming(m));
      });
    }
  };
  try {
    document.addEventListener('visibilitychange', handleVisibility);
  } catch (e) {}

  // 4. SSE Cross-Device listener
  try {
    es = new EventSource(`${NTFY_BASE}/${SYNC_TOPIC}/sse?since=all`);
    es.onopen = () => {
      if (onStatusChange) onStatusChange(true);
    };
    es.onerror = () => {
      if (onStatusChange) onStatusChange(false);
    };
    es.onmessage = (ev) => {
      try {
        const envelope = JSON.parse(ev.data);
        if (envelope.event !== 'message' || !envelope.message) return;
        const parsed = JSON.parse(envelope.message) as SyncMessage;
        handleIncoming(parsed);
      } catch (e) {}
    };
  } catch (e) {
    if (onStatusChange) onStatusChange(false);
  }

  return () => {
    if (es) es.close();
    if (bc) bc.close();
    try {
      document.removeEventListener('visibilitychange', handleVisibility);
    } catch (e) {}
  };
};
