import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Package,
  Radio,
  Square,
} from 'lucide-react';
import { db } from '../lib/firebase';
import {
  ensureConversation,
  fetchTaskById,
  fetchTasks,
  updateDeliveryDropoff,
  updateDeliveryLocation,
  updateDeliveryStatus,
  upsertDeliveryTrackingInit,
} from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import { formatShortDate, isInsideSeuCampus } from '../lib/constants';
import type { DeliveryStatus, DeliveryTracking, TaskItem } from '../types/domain';
import { LiveDeliveryMap } from '../components/LiveDeliveryMap';
import { Button, EmptyState, Input, StatusText, Toast } from '../components/ui';

const DELIVERY_STEPS: { key: DeliveryStatus; label: string }[] = [
  { key: 'preparing', label: 'Preparing' },
  { key: 'picked_up', label: 'Picked up' },
  { key: 'on_the_way', label: 'On the way' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'delivered', label: 'Delivered' },
];

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function DeliveryTrackingPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { firebaseUser, isGuest, profile, isAdmin, authReady, openSignInModal, signInGoogle } = useAuth();
  const { t } = usePreferences();

  const [activeList, setActiveList] = useState<TaskItem[]>([]);
  const [task, setTask] = useState<TaskItem | null>(null);
  const [tracking, setTracking] = useState<DeliveryTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [isWatching, setIsWatching] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [geoError, setGeoError] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  const watchIdRef = useRef<number | null>(null);
  const lastPushRef = useRef<{ time: number; lat: number; lng: number }>({ time: 0, lat: 0, lng: 0 });

  // Clean up GPS watcher on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Load list of user's assigned/active tasks when no taskId is selected
  useEffect(() => {
    if (taskId) return;
    if (!authReady) return;
    if (!firebaseUser?.uid) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadList = async () => {
      setLoading(true);
      try {
        const all = await fetchTasks(100);
        const mine = all.filter(
          (item) =>
            item.assignedWorkerId &&
            (item.customerId === firebaseUser.uid || item.assignedWorkerId === firebaseUser.uid) &&
            ['assigned', 'in_progress', 'submitted', 'completed'].includes(item.status),
        );
        // Put delivery & shopping tasks first
        mine.sort((a, b) => {
          const aDel = a.categoryId === 'delivery' || a.categoryId === 'shopping' ? 1 : 0;
          const bDel = b.categoryId === 'delivery' || b.categoryId === 'shopping' ? 1 : 0;
          return bDel - aDel;
        });
        if (active) setActiveList(mine);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadList();
    return () => {
      active = false;
    };
  }, [taskId, authReady, firebaseUser?.uid]);

  // Load specific task when taskId is provided
  useEffect(() => {
    if (!taskId || !authReady) return;
    if (!firebaseUser?.uid) {
      setLoading(false);
      setTask(null);
      return;
    }
    let active = true;
    const loadTask = async () => {
      setLoading(true);
      try {
        const tData = await fetchTaskById(taskId);
        if (active) setTask(tData);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadTask();
    return () => {
      active = false;
    };
  }, [taskId, authReady, firebaseUser?.uid]);

  const isParticipant = Boolean(
    firebaseUser?.uid &&
      task &&
      task.assignedWorkerId &&
      (task.customerId === firebaseUser.uid || task.assignedWorkerId === firebaseUser.uid || isAdmin),
  );
  const isSolver = Boolean(firebaseUser?.uid && task && task.assignedWorkerId === firebaseUser.uid);
  const isRequester = Boolean(firebaseUser?.uid && task && task.customerId === firebaseUser.uid);

  // Real-time Firestore listener for live coordinates
  useEffect(() => {
    if (!taskId || !authReady || !isParticipant || !task) return;
    const unsub = onSnapshot(
      doc(db, 'delivery_tracking', taskId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as DeliveryTracking;
          setTracking(data);
        } else {
          setTracking(null);
        }
      },
      (err) => {
        console.warn('Delivery tracking listener notice:', err.message);
      },
    );
    return unsub;
  }, [taskId, authReady, isParticipant, task]);

  const pushCoords = useCallback(
    async (lat: number, lng: number, accuracy: number, sharing: boolean, force = false) => {
      if (!task) return;
      const now = Date.now();
      const prev = lastPushRef.current;
      const distMoved = prev.time > 0 ? haversineMeters({ lat: prev.lat, lng: prev.lng }, { lat, lng }) : Infinity;
      if (!force && now - prev.time < 4000 && distMoved < 5) return;

      lastPushRef.current = { time: now, lat, lng };
      if (!tracking) {
        await upsertDeliveryTrackingInit(task, { lat, lng, accuracy });
      }
      await updateDeliveryLocation(task.id, {
        lat,
        lng,
        accuracy,
        isSharing: sharing,
      });
    },
    [task, tracking],
  );

  const handleStartSharing = async () => {
    if (!task) return;
    if (!('geolocation' in navigator)) {
      setGeoError('GPS location is not supported on this browser.');
      return;
    }
    setGeoError('');
    try {
      await upsertDeliveryTrackingInit(task);
    } catch {
      // handled in helper
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        void pushCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, true);
      },
      (err) => {
        setGeoError(err.message || 'Allow location permission to share live GPS.');
        setIsWatching(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
    );
    watchIdRef.current = id;
    setIsWatching(true);
    setToast({ message: 'Live location sharing started.', type: 'success' });
  };

  const handleStopSharing = async () => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsWatching(false);
    if (task && tracking) {
      await updateDeliveryLocation(task.id, {
        lat: tracking.lat,
        lng: tracking.lng,
        accuracy: tracking.accuracy,
        isSharing: false,
      });
    }
    setToast({ message: 'Live location sharing stopped.', type: 'success' });
  };

  const handleSendOnce = () => {
    if (!task || !('geolocation' in navigator)) {
      setGeoError('GPS location is not supported on this browser.');
      return;
    }
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await pushCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, false, true);
        setToast({ message: 'Current location pin updated.', type: 'success' });
      },
      (err) => setGeoError(err.message || 'Could not read current GPS location.'),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const handleStatusChange = async (next: DeliveryStatus) => {
    if (!task) return;
    if (!tracking) {
      await upsertDeliveryTrackingInit(task);
    }
    await updateDeliveryStatus(task.id, next, noteInput || undefined);
    setToast({ message: `Status updated to ${next.replace(/_/g, ' ')}.`, type: 'success' });
  };

  const handlePickDropoff = async (lat: number, lng: number) => {
    if (!task || !isRequester) return;
    if (!isInsideSeuCampus(lat, lng)) {
      setToast({
        message: 'Delivery drop-off must be inside Southeast University Campus.',
        type: 'error',
      });
      return;
    }
    if (!tracking) {
      await upsertDeliveryTrackingInit(task);
    }
    await updateDeliveryDropoff(task.id, lat, lng, task.location || 'SEU Campus');
    setToast({ message: 'Drop-off pin updated inside SEU Campus.', type: 'success' });
  };

  const handleOutsideCampusTap = () => {
    setToast({
      message: 'Deliveries are only available inside Southeast University Campus.',
      type: 'error',
    });
  };

  const handleUseMyLocationDropoff = () => {
    if (!task || !isRequester || !('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (!isInsideSeuCampus(pos.coords.latitude, pos.coords.longitude)) {
          setGeoError('Your current location is outside Southeast University Campus. Tap inside the green campus zone on the map instead.');
          setToast({
            message: 'Delivery drop-off must be inside Southeast University Campus.',
            type: 'error',
          });
          return;
        }
        setGeoError('');
        await handlePickDropoff(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => setGeoError(err.message || 'Allow location access to pin drop-off.'),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const handleOpenChat = async () => {
    if (!task || !firebaseUser || !profile) return;
    const convId = await ensureConversation({
      taskId: task.id,
      taskTitle: task.title,
      customerId: task.customerId,
      customerName: task.customerName,
      workerId: task.assignedWorkerId,
      workerName: task.assignedWorkerName,
    });
    navigate(`/messages?conv=${convId}`);
  };

  const distanceInfo = useMemo(() => {
    if (
      !tracking ||
      tracking.dropoffLat === undefined ||
      tracking.dropoffLng === undefined
    ) {
      return null;
    }
    const meters = haversineMeters(
      { lat: tracking.lat, lng: tracking.lng },
      { lat: tracking.dropoffLat, lng: tracking.dropoffLng },
    );
    const walkMins = Math.max(1, Math.round(meters / 80));
    return { meters, label: formatDistance(meters), etaMins: walkMins };
  }, [tracking]);

  // Signed-out non-guest state
  if (!firebaseUser && !isGuest && !loading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-xl bg-[#D1FAE5]/70 dark:bg-[#1C2C26]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
          <Navigation className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.liveDelivery}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Private live GPS tracking between seeker and provider. Sign in to continue.
        </p>
        <Button onClick={() => void signInGoogle()}>{t.signIn}</Button>
      </div>
    );
  }

  // Guest read-only interactive map preview (no private user tracking records accessed)
  if (!firebaseUser && isGuest) {
    const previewCourier = { lat: 23.7686, lng: 90.4044 };
    const previewDropoff = { lat: 23.7698, lng: 90.4056 };
    const previewMeters = haversineMeters(previewCourier, previewDropoff);
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.liveDelivery}</h1>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
              Southeast University Campus only — live GPS sharing is private to the assigned seeker and solver.
            </p>
          </div>
          <Button size="sm" onClick={() => openSignInModal('/delivery')}>
            Sign in for live tracking
          </Button>
        </div>

        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-5 gap-2">
            {DELIVERY_STEPS.map((s, idx) => (
              <div key={s.key} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full ${
                    idx <= 2 ? 'bg-[#087F5B] dark:bg-[#10B981]' : 'bg-[#E2E8E5] dark:bg-[#087F5B]'
                  }`}
                />
                <p className="text-[11px] font-medium text-[#475569] dark:text-[#A7B9B0] truncate">
                  {s.label}
                </p>
              </div>
            ))}
          </div>

          <div className="h-[380px] rounded-xl overflow-hidden border border-[#E2E8E5] dark:border-[#344A40]">
            <LiveDeliveryMap
              courier={previewCourier}
              dropoff={previewDropoff}
              accuracy={20}
              isSharing
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
            <span>Sample route · {formatDistance(previewMeters)} away</span>
            <Link to="/explore?category=delivery-errands" className="text-[#087F5B] dark:text-[#34D399] font-medium hover:underline">
              Browse delivery &amp; errand requests
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Hub view (/delivery without taskId)
  if (!taskId) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.liveDelivery}</h1>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
              Share or track live GPS location for assigned delivery and on-site services.
            </p>
          </div>
          <Link to="/explore?category=delivery-errands">
            <Button variant="secondary" size="sm">
              <Package className="w-4 h-4" />
              <span>Browse delivery requests</span>
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="h-44 rounded-xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] animate-pulse" />
        ) : activeList.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-5 h-5" />}
            title="No active deliveries yet"
            description="Once a solver is assigned to a task, live location sharing unlocks automatically here."
            action={
              <Button onClick={() => navigate('/explore?category=delivery')}>
                Explore delivery tasks
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeList.map((item) => {
              const roleLabel = item.assignedWorkerId === firebaseUser?.uid ? t.roleSolver : t.roleRequester;
              return (
                <Link
                  key={item.id}
                  to={`/delivery/${item.id}`}
                  className="group bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] hover:border-[#087F5B] dark:hover:border-[#34D399] rounded-xl p-5 space-y-3 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                        {item.categoryName} · {roleLabel}
                      </div>
                      <h3 className="text-base font-semibold text-[#064E3B] dark:text-[#ECFDF5] group-hover:text-[#087F5B] dark:group-hover:text-[#34D399] truncate">
                        {item.title}
                      </h3>
                    </div>
                    <StatusText status={item.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#A7B9B0] pt-2 border-t border-[#E2E8E5] dark:border-[#344A40]">
                    <span className="truncate max-w-[65%]">{item.location || 'SEU Campus'}</span>
                    <span className="font-semibold text-[#087F5B] dark:text-[#34D399] inline-flex items-center gap-1 shrink-0">
                      <Navigation className="w-3.5 h-3.5" />
                      Track live
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-[440px] rounded-xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] animate-pulse" />
      </div>
    );
  }

  if (!task || !isParticipant) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <EmptyState
          icon={<MapPin className="w-5 h-5" />}
          title="Live tracking unavailable"
          description="Only the requester and assigned solver can view this delivery's live location."
          action={<Button onClick={() => navigate('/delivery')}>Back to {t.liveDelivery}</Button>}
        />
      </div>
    );
  }

  const currentStepIdx = DELIVERY_STEPS.findIndex((s) => s.key === (tracking?.status || 'preparing'));
  const courierPoint = tracking ? { lat: tracking.lat, lng: tracking.lng } : null;
  const dropoffPoint =
    tracking?.dropoffLat !== undefined && tracking?.dropoffLng !== undefined
      ? { lat: tracking.dropoffLat, lng: tracking.dropoffLng }
      : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/tasks/${task.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-[#64748B] hover:text-[#064E3B] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to task</span>
        </Link>
        <Button variant="secondary" size="sm" onClick={() => void handleOpenChat()}>
          <MessageSquare className="w-4 h-4" />
          <span>Private chat</span>
        </Button>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#087F5B] dark:text-[#34D399]">
            {t.liveDelivery} · {isSolver ? 'Sharing as Solver' : 'Tracking as Requester'}
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
            {task.title}
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
            Drop-off: {tracking?.dropoffLabel || task.location || 'Tap map to set pin'}
          </p>
        </div>
        {tracking?.isSharing && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#087F5B] dark:text-[#34D399]">
            <Radio className="w-4 h-4" />
            <span>Live GPS active</span>
          </div>
        )}
      </div>

      {/* Live Map + Side Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          <LiveDeliveryMap
            courier={courierPoint}
            accuracy={tracking?.accuracy ?? 0}
            isSharing={Boolean(tracking?.isSharing)}
            dropoff={dropoffPoint}
            allowDropoffPick={isRequester}
            onPickDropoff={(lat, lng) => void handlePickDropoff(lat, lng)}
            onPickOutsideCampus={handleOutsideCampusTap}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
            <span>
              {isRequester
                ? 'Tap inside the green Southeast University Campus zone to pin your drop-off.'
                : 'Deliveries are only available inside Southeast University Campus.'}
            </span>
            {tracking?.updatedAt ? (
              <span className="tabular-nums">Updated {formatShortDate(tracking.updatedAt)}</span>
            ) : null}
          </div>
          {geoError && (
            <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">{geoError}</p>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          {/* Distance & ETA card */}
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Distance</div>
                <div className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5] mt-0.5">
                  {distanceInfo ? distanceInfo.label : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Est. walk</div>
                <div className="text-xl font-bold text-[#087F5B] dark:text-[#34D399] mt-0.5">
                  {distanceInfo ? `~${distanceInfo.etaMins} min` : '—'}
                </div>
              </div>
            </div>

            {tracking && (
              <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] border-t border-[#E2E8E5] dark:border-[#344A40] pt-3 space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span>Accuracy</span>
                  <span className="text-[#064E3B] dark:text-[#ECFDF5]">±{tracking.accuracy ?? 0} m</span>
                </div>
                <div className="flex justify-between">
                  <span>Solver</span>
                  <span className="text-[#064E3B] dark:text-[#ECFDF5]">{task.assignedWorkerName}</span>
                </div>
                {tracking.note && (
                  <p className="pt-1.5 text-sm text-[#064E3B] dark:text-[#ECFDF5]">
                    “{tracking.note}”
                  </p>
                )}
              </div>
            )}

            {/* Role-specific GPS actions */}
            {isSolver ? (
              <div className="space-y-2.5 pt-2 border-t border-[#E2E8E5] dark:border-[#344A40]">
                {isWatching ? (
                  <Button variant="danger" className="w-full" onClick={() => void handleStopSharing()}>
                    <Square className="w-4 h-4" />
                    <span>{t.stopSharing}</span>
                  </Button>
                ) : (
                  <Button className="w-full" onClick={() => void handleStartSharing()}>
                    <Navigation className="w-4 h-4" />
                    <span>{t.startSharing}</span>
                  </Button>
                )}
                <Button variant="secondary" size="sm" className="w-full" onClick={handleSendOnce}>
                  <LocateFixed className="w-4 h-4" />
                  <span>Send current pin once</span>
                </Button>
              </div>
            ) : isRequester ? (
              <div className="pt-2 border-t border-[#E2E8E5] dark:border-[#344A40]">
                <Button variant="secondary" size="sm" className="w-full" onClick={handleUseMyLocationDropoff}>
                  <MapPin className="w-4 h-4" />
                  <span>Use my location as drop-off</span>
                </Button>
              </div>
            ) : null}
          </div>

          {/* Delivery Status Stepper */}
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">Delivery progress</h2>
            <div className="space-y-2">
              {DELIVERY_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <button
                    key={step.key}
                    type="button"
                    disabled={!isSolver}
                    onClick={() => void handleStatusChange(step.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm border transition-colors ${
                      done
                        ? 'border-[#087F5B]/40 bg-[#D1FAE5]/45 dark:bg-[#1C2C26]/45 text-[#064E3B] dark:text-[#ECFDF5] font-medium'
                        : 'border-[#E2E8E5] dark:border-[#344A40] text-[#64748B] dark:text-[#A7B9B0]'
                    } ${isSolver ? 'cursor-pointer hover:border-[#087F5B]' : 'cursor-default'}`}
                  >
                    <span>{step.label}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-[#087F5B] dark:text-[#34D399]" />}
                  </button>
                );
              })}
            </div>

            {isSolver && (
              <div className="pt-2 flex gap-2">
                <Input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Short note (e.g. At main gate)"
                  maxLength={240}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleStatusChange(tracking?.status || 'on_the_way')}
                >
                  Save
                </Button>
              </div>
            )}
          </div>
        </aside>
      </div>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
