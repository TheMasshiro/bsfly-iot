import { createContext, FC, ReactNode, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useUser, useAuth } from "@/auth";
import { offlineService } from "@/services/offline/OfflineService";
import { actuatorService } from "@/services/socket/socket";
import { api, withToken } from "@/utils/api";
import { Device } from "@/types/device";

export type { Device };

const CACHE_KEY_DEVICES = "devices";

interface DeviceContextProps {
    devices: Device[];
    currentDevice: Device | null;
    setCurrentDevice: (device: Device | null) => void;
    refreshDevices: () => Promise<void>;
    loading: boolean;
    failed: boolean;
    getToken: () => Promise<string | null>;
}

const DeviceContext = createContext<DeviceContextProps | null>(null);

const updateDeviceCollection = (
    devices: Device[],
    deviceId: string,
    updates: Partial<Device>
) => devices.map((device) => (
    device._id === deviceId
        ? { ...device, ...updates }
        : device
));

const patchCurrentDevice = (
    currentDevice: Device | null,
    deviceId: string,
    updates: Partial<Device>
) => {
    if (!currentDevice || currentDevice._id !== deviceId) {
        return currentDevice;
    }

    return {
        ...currentDevice,
        ...updates,
    };
};

const selectCurrentDevice = (currentDevice: Device | null, devices: Device[]) => {
    if (devices.length === 0) {
        return null;
    }

    const matchedDevice = devices.find((device) => device._id === currentDevice?._id);
    return matchedDevice || devices[0];
};

export const DeviceProvider: FC<{ children: ReactNode }> = ({ children }) => {
    const { user } = useUser();
    const userId = user?.id;
    const { getToken, isLoaded: authLoaded } = useAuth();
    const [devices, setDevices] = useState<Device[]>([]);
    const [currentDevice, setCurrentDevice] = useState<Device | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const fetchedRef = useRef(false);
    const userIdRef = useRef<string | null>(null);

    useEffect(() => {
        actuatorService.setTokenGetter(getToken);
    }, [getToken]);

    useEffect(() => {
        const applyLiveDeviceUpdate = (deviceId: string, updates: Partial<Device>) => {
            setDevices((prev) => updateDeviceCollection(prev, deviceId, updates));
            setCurrentDevice((prev) => patchCurrentDevice(prev, deviceId, updates));
        };

        const handleDeviceActivity = ({ deviceId, lastSeen }: { deviceId: string; lastSeen: string }) => {
            applyLiveDeviceUpdate(deviceId, { status: "online", lastSeen });
        };

        const handleModeUpdate = ({ deviceId, mode }: { deviceId: string; mode: "auto" | "manual" }) => {
            applyLiveDeviceUpdate(deviceId, { controlMode: mode });
        };

        const handleStatus = ({ deviceId, status }: { deviceId: string; status: "online" | "offline" }) => {
            applyLiveDeviceUpdate(deviceId, { status });
        };

        actuatorService.onDeviceActivity(handleDeviceActivity);
        actuatorService.onMode(handleModeUpdate);
        actuatorService.onStatus(handleStatus);

        return () => {
            actuatorService.offDeviceActivity(handleDeviceActivity);
            actuatorService.offMode(handleModeUpdate);
            actuatorService.offStatus(handleStatus);
        };
    }, []);

    const refreshDevices = useCallback(async () => {
        if (!authLoaded || !userId) {
            setDevices([]);
            setLoading(false);
            return;
        }

        if (!offlineService.getOnlineStatus()) {
            const cached = offlineService.get<Device[]>(`${CACHE_KEY_DEVICES}_${userId}`);
            if (cached) {
                setDevices(cached);
                setCurrentDevice((prev) => selectCurrentDevice(prev, cached));
            }
            setLoading(false);
            return;
        }

        try {
            const token = await getToken();
            const { data } = await api.get("/api/devices/user/me", withToken(token));
            const deviceList = Array.isArray(data) ? data : [];
            setDevices(deviceList);
            offlineService.set(`${CACHE_KEY_DEVICES}_${userId}`, deviceList);

            setCurrentDevice((prev) => selectCurrentDevice(prev, deviceList));
            setFailed(false);
        } catch {
            setFailed(true);
            const cached = offlineService.get<Device[]>(`${CACHE_KEY_DEVICES}_${userId}`);
            if (cached) {
                setDevices(cached);
            } else {
                setDevices([]);
            }
        } finally {
            setLoading(false);
        }
    }, [userId, getToken, authLoaded]);

    useEffect(() => {
        if (!authLoaded) return;
        
        if (user?.id && user.id !== userIdRef.current) {
            userIdRef.current = user.id;
            fetchedRef.current = false;
        }

        if (!fetchedRef.current && user?.id) {
            fetchedRef.current = true;
            refreshDevices();
        }
    }, [user?.id, refreshDevices, authLoaded]);

    return (
        <DeviceContext.Provider
            value={{
                devices,
                currentDevice,
                setCurrentDevice,
                refreshDevices,
                loading,
                failed,
                getToken
            }}
        >
            {children}
        </DeviceContext.Provider>
    );
};

export const useDevice = () => {
    const context = useContext(DeviceContext);
    if (!context) throw new Error("useDevice must be used inside DeviceProvider");
    return context;
};