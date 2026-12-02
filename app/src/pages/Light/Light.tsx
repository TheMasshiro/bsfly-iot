import { IonIcon, useIonToast, useIonViewWillEnter } from '@ionic/react';
import { powerOutline, sunnyOutline } from 'ionicons/icons';
import { FC, useCallback, useEffect, useMemo, useState } from 'react';
import Countdown from 'react-countdown';
import { timers } from '../../assets/assets';
import Page from '../../components/ui/Page';
import { useDevice } from '../../context/DeviceContext';
import { actuatorService } from '../../services/socket/socket';
import './Light.css';

const renderer = ({ days, hours, minutes, completed }: any) => {
    if (completed) return '0:00';
    const totalHours = days * 24 + hours;
    return `${totalHours}:${String(minutes).padStart(2, '0')}`;
};

const normalizeLightState = (state: unknown) => {
    if (typeof state === 'object' && state !== null && 'time' in state) {
        const typedState = state as { time?: number; startTime?: number };
        return {
            time: typedState.time || 0,
            startTime: typedState.startTime || Date.now(),
        };
    }

    if (typeof state === 'number') {
        return {
            time: Math.max(0, Math.min(10 * 3600, Math.round(state))),
            startTime: Date.now(),
        };
    }

    if (typeof state === 'boolean') {
        return {
            time: state ? 36000 : 0,
            startTime: Date.now(),
        };
    }

    return null;
};

const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return hours > 0 ? `${hours} h` : `${minutes} min`;
};

const formatClock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const Light: FC = () => {
    const [time, setTime] = useState<number>(timers[0].seconds);
    const [startTime, setStartTime] = useState<number>(Date.now());
    const [present] = useIonToast();
    const { currentDevice, refreshDevices } = useDevice();
    const deviceId = currentDevice?._id;

    const countdownDate = useMemo(() => startTime + (time * 1000), [startTime, time]);
    const isLightOn = time > 0;

    const lightActuatorId = deviceId ? `${deviceId}:light` : 'light';

    const handleCountdownComplete = useCallback(async () => {
        if (!deviceId) return;
        try {
            const offTime = Date.now();
            await actuatorService.emit(lightActuatorId, { time: 0, startTime: offTime });
            setTime(0);
            setStartTime(offTime);
            present({
                message: 'Light timer completed - Light Off',
                duration: 2000,
                position: 'top',
            });
        } catch {
            present({
                message: 'Failed to finalize light timer',
                duration: 2000,
                position: 'top',
                color: 'danger',
            });
            await fetchInitialLightState();
        }
    }, [deviceId, lightActuatorId, present]);

    const fetchInitialLightState = useCallback(async () => {
        if (!deviceId) return;
        try {
            const state = await actuatorService.getState(lightActuatorId);
            const normalizedState = normalizeLightState(state);
            if (normalizedState) {
                setTime(normalizedState.time);
                setStartTime(normalizedState.startTime);
            }
        } catch (error) {
            console.error('Failed to fetch initial light state:', error);
        }
    }, [deviceId, lightActuatorId]);

    useEffect(() => {
        if (!deviceId) return;

        fetchInitialLightState();

        const onLightResponse = (state: any) => {
            const normalizedState = normalizeLightState(state);
            if (normalizedState) {
                setTime(normalizedState.time);
                setStartTime(normalizedState.startTime);
            }
        };

        actuatorService.on(lightActuatorId, onLightResponse);

        return () => {
            actuatorService.off(lightActuatorId, onLightResponse);
        };
    }, [deviceId, lightActuatorId, fetchInitialLightState]);

    useIonViewWillEnter(() => {
        fetchInitialLightState();
    });

    const handleRefresh = async () => {
        await refreshDevices();
        await fetchInitialLightState();
    };

    const handleTimeChange = useCallback(async (newTime: number) => {
        if (!deviceId) {
            present({
                message: 'No device selected. Go to Devices to add a device.',
                duration: 2000,
                position: 'top',
                color: 'warning',
            });
            return;
        }

        if (currentDevice?.status === 'offline') {
            present({
                message: 'Device is offline',
                duration: 2000,
                position: 'top',
                color: 'danger',
            });
            return;
        }

        if ((newTime > 0) === isLightOn) {
            return;
        }

        const newStartTime = Date.now();
        try {
            await actuatorService.emit(lightActuatorId, { time: newTime, startTime: newStartTime });
            setTime(newTime);
            setStartTime(newStartTime);

            const timerName = timers.find(t => t.seconds === newTime)?.name || 'Off';
            present({
                message: `Light set to ${timerName}`,
                duration: 1500,
                position: 'top',
            });
        } catch {
            present({
                message: 'Failed to update light state',
                duration: 1800,
                position: 'top',
                color: 'danger',
            });
            await fetchInitialLightState();
        }
    }, [present, deviceId, currentDevice, lightActuatorId, fetchInitialLightState, isLightOn]);

    const offline = currentDevice?.status === 'offline';
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        setNow(Date.now());
        if (!isLightOn) return;
        const tick = window.setInterval(() => setNow(Date.now()), 30000);
        return () => window.clearInterval(tick);
    }, [isLightOn, startTime]);

    const maxSeconds = 10 * 3600;
    const elapsed = isLightOn ? Math.min(time, Math.max(0, (now - startTime) / 1000)) : 0;
    const startPct = 0;
    const nowPct = (elapsed / maxSeconds) * 100;
    const endPct = isLightOn ? (time / maxSeconds) * 100 : 0;

    return (
        <Page title="Light" subtitle="The rack light, for adult flies to mate. It turns itself off when the time is up." onRefresh={handleRefresh}>
            <div className="light-layout">
                <section className="light-state" data-on={isLightOn ? 'true' : undefined} aria-label="Light timer">
                    <p className="light-word">{isLightOn ? 'On' : 'Off'}</p>
                    <div className="light-time num" aria-live="polite">
                        {time ? <Countdown key={startTime} date={countdownDate} renderer={renderer} onComplete={handleCountdownComplete} /> : '0:00'}
                    </div>
                    <p className="light-time-label">{isLightOn ? `Hours and minutes left · off at ${formatClock(countdownDate)}` : 'Nothing is scheduled.'}</p>

                    <div className="light-ruler" aria-hidden="true">
                        <div className="ruler-track">
                            {isLightOn && <span className="ruler-done" style={{ left: `${startPct}%`, width: `${nowPct}%` }} />}
                            {isLightOn && <span className="ruler-left" style={{ left: `${nowPct}%`, width: `${Math.max(0, endPct - nowPct)}%` }} />}
                            {isLightOn && <span className="ruler-now" style={{ left: `${nowPct}%` }} />}
                        </div>
                        <div className="ruler-ticks">
                            {Array.from({ length: 11 }, (_, h) => (
                                <span key={h} style={{ left: `${h * 10}%` }} data-major={h % 2 === 0 ? 'true' : undefined}>
                                    {h % 2 === 0 ? `${h} h` : ''}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="light-actions" role="group" aria-label="Light timer">
                        {timers.map((timer) => {
                            const isActive = (timer.seconds > 0) === isLightOn;
                            return (
                                <button
                                    key={timer.id}
                                    type="button"
                                    className="light-preset"
                                    aria-pressed={isActive}
                                    disabled={isActive}
                                    onClick={() => void handleTimeChange(timer.seconds)}
                                >
                                    <IonIcon icon={timer.seconds > 0 ? sunnyOutline : powerOutline} aria-hidden="true" />
                                    <strong>{timer.seconds > 0 ? `On for ${formatDuration(timer.seconds)}` : 'Off now'}</strong>
                                </button>
                            );
                        })}
                    </div>
                    {offline && <p className="light-note">The device is offline. Changes won't reach the light until it's back.</p>}
                    {!deviceId && <p className="light-note">No device selected. Add one in Devices.</p>}
                </section>

                <aside className="light-side">
                    <section className="bs-card">
                        <div className="bs-card-head"><h2 className="bs-card-title">Schedule</h2></div>
                        <div className="bs-card-body">
                            <dl className="bs-kv">
                                <dt>State</dt>
                                <dd>{isLightOn ? 'On' : 'Off'}</dd>
                                <dt>Started</dt>
                                <dd>{isLightOn ? formatClock(startTime) : '—'}</dd>
                                <dt>Turns off</dt>
                                <dd>{isLightOn ? formatClock(countdownDate) : '—'}</dd>
                                <dt>Device</dt>
                                <dd>{currentDevice?.name ?? '—'}</dd>
                            </dl>
                        </div>
                    </section>
                    <section className="bs-card">
                        <div className="bs-card-head"><h2 className="bs-card-title">Why a timer</h2></div>
                        <div className="bs-card-body">
                            <p className="light-about">Adult flies need light to mate. The timer runs up to 10 hours and switches the light off on its own, so you don't have to come back for it.</p>
                        </div>
                    </section>
                </aside>
            </div>
        </Page>
    );
};

export default Light;
