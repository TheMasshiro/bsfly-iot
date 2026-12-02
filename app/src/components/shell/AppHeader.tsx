import { IonIcon, IonToolbar } from "@ionic/react";
import { menuController } from "@ionic/core/components";
import { chevronDownOutline, cloudOfflineOutline, notificationsOutline } from "ionicons/icons";
import { FC } from "react";
import { useHistory } from "react-router-dom";
import { useDevice } from "../../context/DeviceContext";
import { useNotification } from "../../context/NotificationContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { formatRelativeTime } from "../../utils/time";

const AppHeader: FC = () => {
  const { currentDevice, devices, failed } = useDevice();
  const { unreadCount } = useNotification();
  const online = useOnlineStatus();
  const history = useHistory();
  const openDevices = () => (devices.length > 1 ? menuController.open("device-menu") : history.push("/devices"));
  const deviceOnline = currentDevice?.status === "online";

  const state = !currentDevice
    ? failed
      ? ""
      : "Add a device"
    : deviceOnline
      ? "Online"
      : `Offline${currentDevice.lastSeen ? " · " + formatRelativeTime(currentDevice.lastSeen) : ""}`;

  return (
    <>
      <IonToolbar>
        <div className="bs-header">
          <button
            type="button"
            className="bs-device"
            data-state={!currentDevice ? "none" : deviceOnline ? "online" : "offline"}
            onClick={() => void openDevices()}
            aria-label={currentDevice ? `Device ${currentDevice.name}, ${state}. ${devices.length > 1 ? "Change device" : "Open devices"}` : failed ? "Server unreachable. Open devices" : "No device. Add a device"}
          >
            <span className="bs-dot" aria-hidden="true" />
            <span className="name">{currentDevice?.name ?? (failed ? "Server unreachable" : "No device")}</span>
            {state && <span className="state">{state}</span>}
            {devices.length > 1 && <IonIcon icon={chevronDownOutline} aria-hidden="true" />}
          </button>
          <span className="spacer" />
          <button
            type="button"
            className="bs-alerts"
            data-unread={unreadCount > 0 ? "true" : undefined}
            onClick={() => menuController.open("open-notifications")}
            aria-label={`Alerts, ${unreadCount} unread`}
          >
            <IonIcon icon={notificationsOutline} aria-hidden="true" />
            {unreadCount > 0 && <span className="count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
          </button>
        </div>
      </IonToolbar>
      {!online && (
        <div className="bs-offline-banner" role="status">
          <IonIcon icon={cloudOfflineOutline} aria-hidden="true" />
          No internet. Showing the last saved readings.
        </div>
      )}
    </>
  );
};

export default AppHeader;
